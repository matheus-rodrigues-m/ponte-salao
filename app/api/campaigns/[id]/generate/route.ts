import { revalidatePath } from "next/cache";
import { generateCampaignInvites, type GenerationEvent } from "@/lib/ai/invites";
import { transitionCampaignStatus } from "@/lib/data/invites";

/*
 * Geração dos convites com progresso (R8, R9). Resposta em NDJSON: um evento por linha.
 * É uma rota, e não uma Server Action, porque as Server Actions de um cliente rodam uma de cada vez
 * e não conseguem informar progresso enquanto trabalham.
 */

// Pior caso: 3 levas de 4 grupos × 2 tentativas de 15 s.
export const maxDuration = 120;

export type GenerateStreamEvent =
  | GenerationEvent
  | { type: "done"; ai: number; fallback: number }
  | { type: "error"; message: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function jsonError(status: number, message: string) {
  return Response.json({ type: "error", message } satisfies GenerateStreamEvent, { status });
}

export async function POST(_req: Request, ctx: RouteContext<"/api/campaigns/[id]/generate">) {
  const { id } = await ctx.params;
  if (!UUID.test(id)) return jsonError(404, "Campanha não encontrada.");

  // "generating" também é aceito: permite retomar uma geração interrompida (página recarregada no meio).
  let claimed: boolean;
  try {
    claimed = await transitionCampaignStatus(id, ["draft", "generating"], "generating");
  } catch (err) {
    console.error("generate (claim):", err);
    return jsonError(500, "Não foi possível começar a geração agora. Tente de novo em instantes.");
  }
  if (!claimed) {
    return jsonError(409, "Os convites desta campanha já foram gerados. Recarregue a página para ver a amostra.");
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let open = true;
      const send = (event: GenerateStreamEvent) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
        } catch {
          open = false; // o navegador fechou a conexão; a geração continua
        }
      };

      try {
        const result = await generateCampaignInvites(id, send);
        await transitionCampaignStatus(id, ["generating"], "ready");
        send({ type: "done", ...result });
      } catch (err) {
        console.error("generate:", err);
        // R9: falha total volta ao rascunho, com a opção de tentar de novo.
        await transitionCampaignStatus(id, ["generating"], "draft").catch(() => {});
        send({ type: "error", message: "Não foi possível gerar os convites agora. Tente de novo em instantes." });
      } finally {
        try {
          revalidatePath("/restaurante", "layout");
        } catch (err) {
          console.error("generate (revalidate):", err);
        }
        if (open) controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}

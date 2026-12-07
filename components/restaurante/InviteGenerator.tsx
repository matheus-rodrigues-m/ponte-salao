"use client";

import { RotateCcw, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { GenerateStreamEvent } from "@/app/api/campaigns/[id]/generate/route";
import { Button } from "@/components/ui/Button";
import { InfoCallout } from "@/components/ui/InfoCallout";
import { InlineError } from "@/components/ui/InlineError";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { generationSummary, plural } from "@/lib/format";

/**
 * "Gerar convites com IA" (R8, R9). Lê o progresso da rota de geração, linha a linha,
 * e recarrega a página quando a amostra fica pronta.
 */

type Phase = "idle" | "running" | "done" | "error";

type InviteGeneratorProps = {
  campaignId: string;
  /** "generating" ao abrir a página = a geração anterior foi interrompida. */
  status: "draft" | "generating";
  testCount: number;
};

const GENERIC_ERROR = "Não foi possível gerar os convites agora. Tente de novo em instantes.";

export function InviteGenerator({ campaignId, status, testCount }: InviteGeneratorProps) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [summary, setSummary] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setPhase("running");
    setError(null);
    setProgress({ done: 0, total: 0 });

    let finished = false;
    const handle = (event: GenerateStreamEvent) => {
      if (event.type === "start") setProgress({ done: 0, total: event.total });
      if (event.type === "group") setProgress({ done: event.done, total: event.total });
      if (event.type === "done") {
        finished = true;
        setSummary(generationSummary(event.ai, event.fallback));
        setPhase("done");
      }
      if (event.type === "error") {
        finished = true;
        setError(event.message);
        setPhase("error");
      }
    };

    try {
      const res = await fetch(`/api/campaigns/${campaignId}/generate`, { method: "POST" });
      if (!res.ok || !res.body) {
        const body = (await res.json().catch(() => null)) as GenerateStreamEvent | null;
        setError(body?.type === "error" ? body.message : GENERIC_ERROR);
        setPhase("error");
        if (res.status === 409) router.refresh();
        return;
      }

      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) if (line.trim()) handle(JSON.parse(line) as GenerateStreamEvent);
      }
      if (buffer.trim()) handle(JSON.parse(buffer) as GenerateStreamEvent);

      if (!finished) {
        setError("A conexão caiu antes do fim. Os grupos prontos ficaram salvos: retome a geração.");
        setPhase("error");
      }
    } catch {
      setError("A conexão caiu antes do fim. Os grupos prontos ficaram salvos: retome a geração.");
      setPhase("error");
    } finally {
      router.refresh();
    }
  }

  const running = phase === "running" || phase === "done";
  const interrupted = status === "generating" && phase === "idle";

  return (
    <section aria-labelledby="generate-title" className="rounded-md bg-white p-5 shadow-sm sm:p-6">
      <h2 id="generate-title" className="text-title text-grey-800">
        Convites
      </h2>
      <p className="mt-2 text-body text-grey-800">
        A IA escreve um convite pra cada grupo de perfil (prato favorito e turno) dos{" "}
        {plural(testCount, "convidado", "convidados")}. Você revisa uma amostra antes de enviar.
      </p>

      {interrupted && (
        <InfoCallout tone="warning" title="A geração foi interrompida" className="mt-4">
          Os grupos que já ficaram prontos estão salvos. Retome pra terminar o resto.
        </InfoCallout>
      )}

      <div className="mt-4" aria-live="polite">
        {running && (
          <>
            <ProgressBar value={progress.done} max={progress.total} label="Progresso da geração dos convites" />
            <p className="mt-2 text-body-sm text-grey-600">
              {phase === "done"
                ? `Convites prontos: ${summary ?? ""} Carregando a amostra…`
                : progress.total === 0
                  ? "Separando os grupos de perfil…"
                  : `Gerando convites: ${progress.done} de ${plural(progress.total, "grupo", "grupos")}`}
            </p>
          </>
        )}
        {phase === "error" && error && <InlineError>{error}</InlineError>}
      </div>

      <Button
        variant="primary"
        icon={phase === "error" || interrupted ? RotateCcw : Sparkles}
        loading={running}
        onClick={generate}
        className="mt-4 w-full"
      >
        {phase === "error" ? "Tentar de novo" : interrupted ? "Retomar geração" : "Gerar convites com IA"}
      </Button>
      <p className="mt-3 text-body-sm text-grey-600">
        Se a IA falhar, o convite usa um modelo padrão e o fluxo continua.
      </p>
    </section>
  );
}

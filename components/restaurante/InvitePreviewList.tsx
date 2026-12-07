import { CircleCheck, FileText, RotateCcw, Sparkles, TriangleAlert } from "lucide-react";
import { RegenerateGroupButton } from "@/components/restaurante/RegenerateGroupButton";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { modelLabel } from "@/lib/ai/models";
import { getInvitePreview, type InvitePreview, type InvitePreviewItem } from "@/lib/data/invites";
import { plural } from "@/lib/format";

/**
 * Amostra dos convites (DESIGN.md §4.3, R10): um exemplo por grupo de perfil, até 6,
 * com a origem ("IA" ou "Modelo") e o resultado das checagens V1–V6.
 */

const SHIFT_LABEL = { almoco: "almoço", jantar: "jantar" } as const;

/** Texto da tela para cada motivo gravado por generateTemplate em validation.reason. */
const FALLBACK_REASON_TEXT: Record<string, string> = {
  "IA indisponível": "IA indisponível: usamos o modelo padrão",
  "Tempo da geração esgotado": "A IA demorou demais: usamos o modelo padrão",
};

type InvitePreviewListProps = {
  campaignId: string;
  benefitLabel: string;
  /** Antes do envio dá pra regenerar; depois, só leitura. */
  editable: boolean;
};

export async function InvitePreviewList({ campaignId, benefitLabel, editable }: InvitePreviewListProps) {
  let preview: InvitePreview;
  try {
    preview = await getInvitePreview(campaignId, benefitLabel);
  } catch (err) {
    console.error("InvitePreviewList:", err);
    return (
      <EmptyState
        tone="error"
        title="Não foi possível carregar a amostra"
        description="Os convites continuam salvos. Recarregue a página pra tentar de novo."
        action={
          <ButtonLink href={`/restaurante/campanhas/${campaignId}`} variant="secondary" icon={RotateCcw}>
            Tentar de novo
          </ButtonLink>
        }
      />
    );
  }

  if (preview.items.length === 0) {
    return (
      <EmptyState
        title="Nenhum convite por aqui ainda"
        description="Quando os convites forem gerados, um exemplo de cada grupo aparece aqui pra você revisar."
      />
    );
  }

  const aiCount = preview.items.filter((i) => i.source === "ai").length;

  return (
    <div>
      <p className="text-body-sm text-grey-600">
        {preview.totalGroups > preview.items.length
          ? `Mostrando ${preview.items.length} de ${preview.totalGroups} grupos, os maiores primeiro. `
          : `${plural(preview.totalGroups, "grupo", "grupos")} de perfil. `}
        {aiCount === preview.items.length
          ? "Todos os exemplos foram escritos pela IA."
          : `${aiCount} escritos pela IA e ${preview.items.length - aiCount} pelo modelo padrão.`}
      </p>
      <ul className="mt-4 grid gap-4 md:grid-cols-2">
        {preview.items.map((item) => (
          <PreviewCard key={item.groupKey} campaignId={campaignId} item={item} editable={editable} />
        ))}
      </ul>
    </div>
  );
}

function PreviewCard({
  campaignId,
  item,
  editable,
}: {
  campaignId: string;
  item: InvitePreviewItem;
  editable: boolean;
}) {
  const groupLabel = `${item.dish}, ${SHIFT_LABEL[item.shift]}`;
  const isAi = item.source === "ai";

  return (
    <li className="flex flex-col gap-3 rounded-md border border-grey-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-title-sm text-grey-800">
            {item.dish} · {SHIFT_LABEL[item.shift]}
          </h3>
          <p className="text-body-sm text-grey-600">{plural(item.customerCount, "cliente", "clientes")}</p>
        </div>
        {isAi ? (
          <Badge tone="info" icon={Sparkles}>
            {/* Modelos antigos (e os do seed) não guardam qual modelo escreveu. */}
            {item.validation.model ? `IA · ${modelLabel(item.validation.model)}` : "IA"}
          </Badge>
        ) : (
          <Badge tone="neutral" icon={FileText}>
            Modelo
          </Badge>
        )}
      </div>

      <p className="flex items-start gap-2 text-body-sm text-grey-800">
        {isAi ? (
          <>
            <CircleCheck size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
            Passou nas 6 checagens do texto
          </>
        ) : (
          <>
            <TriangleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
            {FALLBACK_REASON_TEXT[item.validation.reason ?? ""] ??
              "A IA não respondeu ou não passou nas checagens: usamos o modelo padrão"}
          </>
        )}
      </p>

      <figure className="rounded-sm bg-cream-50 p-4">
        <figcaption className="text-caption text-grey-600">Exemplo para {item.sampleNickname}</figcaption>
        <p className="mt-2 text-body-strong text-grey-800">{item.title}</p>
        <p className="mt-1 text-body text-grey-800">{item.body}</p>
      </figure>

      {editable && <RegenerateGroupButton campaignId={campaignId} groupKey={item.groupKey} groupLabel={groupLabel} />}
    </li>
  );
}

export function InvitePreviewSkeleton() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Carregando a amostra dos convites…</span>
      <Skeleton className="h-5 w-72 max-w-full" />
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="rounded-md border border-grey-200 bg-white p-5">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="mt-2 h-4 w-20" />
            <Skeleton className="mt-4 h-28 w-full" />
            <Skeleton className="mt-4 h-12 w-36" />
          </div>
        ))}
      </div>
    </div>
  );
}

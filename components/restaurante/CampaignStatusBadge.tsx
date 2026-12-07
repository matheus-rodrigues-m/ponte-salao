import { CircleCheck, FlaskConical, Loader2, PencilLine, Send, SquareCheckBig, type LucideIcon } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import type { CampaignStatus } from "@/lib/db/types";

/** Status da campanha como selo com ícone e texto (nunca só cor). */

const STATUS: Record<CampaignStatus, { label: string; tone: BadgeTone; icon: LucideIcon }> = {
  draft: { label: "Rascunho", tone: "warning", icon: PencilLine },
  generating: { label: "Gerando convites", tone: "info", icon: Loader2 },
  ready: { label: "Pronta pra enviar", tone: "info", icon: SquareCheckBig },
  sent: { label: "Enviada", tone: "info", icon: Send },
  closed: { label: "Encerrada", tone: "neutral", icon: CircleCheck },
};

export function CampaignStatusBadge({ status }: { status: CampaignStatus }) {
  const { label, tone, icon } = STATUS[status];
  return (
    <Badge tone={tone} icon={icon}>
      {label}
    </Badge>
  );
}

/** Rótulo da campanha do seed: o resultado dela é simulado (CLAUDE.md, honestidade da demo). */
export function SimulatedBadge() {
  return (
    <Badge tone="neutral" icon={FlaskConical}>
      Resultado simulado
    </Badge>
  );
}

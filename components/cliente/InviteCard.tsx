import { BookmarkCheck } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";
import { BenefitTag } from "@/components/ui/BenefitTag";
import { RestaurantLogo } from "@/components/ui/RestaurantLogo";
import type { ClientInvite } from "@/lib/data/client";
import { formatDayMonth } from "@/lib/format";

/**
 * O convite da Ponte (DESIGN.md §4.2): card branco, borda grey-200, faixa superior fina brand-red,
 * "Convite de {restaurante}", texto do convite, BenefitTag e validade. As ações entram por `children`.
 * O texto vem pronto do banco e já passou pelas validações V2–V6 (nunca cita frequência, dia ou horário).
 */

type InviteCardProps = {
  invite: ClientInvite;
  /** Nível do título, para não pular níveis na página. */
  headingLevel?: "h1" | "h2" | "h3";
  /** compact: só título fixo, selo e ação (PostOrderInvite). */
  compact?: boolean;
  children?: ReactNode;
};

export function InviteCard({ invite, headingLevel = "h3", compact = false, children }: InviteCardProps) {
  const Heading = headingLevel;
  return (
    <article className="overflow-hidden rounded-xl border border-grey-200 bg-white">
      <div aria-hidden="true" className="h-1 bg-brand-red" />
      <div className={`flex flex-col ${compact ? "gap-3 p-4" : "gap-4 p-5"}`}>
        <div className="flex items-center gap-3">
          <RestaurantLogo name={invite.restaurant.name} tone="peach" />
          <div className="min-w-0 flex-1">
            <p className="text-label text-grey-600">Convite de {invite.restaurant.name}</p>
            <Heading className={compact ? "text-title-sm text-grey-800" : "text-title text-grey-800"}>
              {compact ? "Que tal conhecer o salão?" : invite.title}
            </Heading>
          </div>
        </div>

        {!compact && <p className="text-body text-grey-800">{invite.body}</p>}

        <div className="flex flex-wrap items-center gap-2">
          <BenefitTag type={invite.benefitType} label={invite.benefitLabel} />
          {invite.state === "saved" && (
            <Badge tone="info" icon={BookmarkCheck}>
              Benefício salvo
            </Badge>
          )}
        </div>
        {invite.expiresAt && (
          <p className="text-caption text-grey-600">Válido até {formatDayMonth(invite.expiresAt)}, na sua primeira visita</p>
        )}

        {children}
      </div>
    </article>
  );
}

import Link from "next/link";
import { ChevronRight, Megaphone } from "lucide-react";
import { BenefitTag } from "@/components/ui/BenefitTag";
import { EmptyState } from "@/components/ui/EmptyState";
import type { CampaignSummary } from "@/lib/data/campaigns";
import { formatDayMonth, plural } from "@/lib/format";
import { CampaignStatusBadge, SimulatedBadge } from "./CampaignStatusBadge";

/** Lista de campanhas do painel. Cada item leva ao detalhe da campanha. */
export function CampaignList({ campaigns }: { campaigns: CampaignSummary[] }) {
  if (campaigns.length === 0) {
    return (
      <EmptyState
        icon={Megaphone}
        title="Nenhuma campanha ainda"
        description="Crie a primeira em “Nova campanha” e convide quem pede delivery e mora perto pra conhecer o salão."
      />
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {campaigns.map((c) => (
        <li key={c.id}>
          <Link
            href={`/restaurante/campanhas/${c.id}`}
            className="group flex items-center gap-4 rounded-md border border-grey-200 bg-white p-4 shadow-sm transition-colors duration-120 ease-standard hover:border-grey-400 sm:p-5"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <CampaignStatusBadge status={c.status} />
                {c.is_seed && <SimulatedBadge />}
              </div>
              <p className="mt-2 text-title-sm text-grey-800 group-hover:underline">{c.name}</p>
              <p className="mt-1 text-body-sm text-grey-600">
                {plural(c.testCount, "convidado", "convidados")} ·{" "}
                {plural(c.controlCount, "cliente", "clientes")} no grupo de comparação · criada em{" "}
                {formatDayMonth(c.created_at)}
              </p>
              <BenefitTag type={c.benefit_type} label={c.benefit_label} className="mt-3" />
            </div>
            <ChevronRight size={24} aria-hidden="true" className="shrink-0 text-grey-600" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

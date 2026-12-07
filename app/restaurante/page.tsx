import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { Suspense } from "react";
import { OverviewSkeleton } from "@/components/restaurante/OverviewSkeleton";
import { CampaignList } from "@/components/restaurante/CampaignList";
import { DailyWordCard } from "@/components/restaurante/DailyWordCard";
import { ResetDemoButton } from "@/components/restaurante/ResetDemoButton";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { KpiTile } from "@/components/ui/KpiTile";
import { getActiveCustomerIds, listCampaigns } from "@/lib/data/campaigns";
import { computeBaseKpis, listSegmentCandidates, NEAR_KM } from "@/lib/data/customers";
import { getRestaurant } from "@/lib/data/restaurant";
import { formatKm } from "@/lib/format";

export const metadata: Metadata = {
  title: "Visão geral · Portal do Parceiro · Ponte Delivery → Salão",
};

const number = new Intl.NumberFormat("pt-BR");

export default function OverviewPage() {
  return (
    <>
      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-headline text-grey-800">Visão geral</h1>
          <p className="mt-2 max-w-2xl text-body text-grey-600">
            Convide quem pede delivery e mora perto pra primeira visita ao salão. Um grupo de comparação mostra
            quantas visitas o convite trouxe a mais.
          </p>
        </div>
        <ButtonLink href="/restaurante/campanhas/nova" variant="primary" icon={Plus} className="shrink-0">
          Nova campanha
        </ButtonLink>
      </header>

      <Suspense fallback={<OverviewSkeleton />}>
        <OverviewContent />
      </Suspense>
    </>
  );
}

async function OverviewContent() {
  const [restaurant, customers, activeIds, campaigns] = await Promise.all([
    getRestaurant(),
    listSegmentCandidates(),
    getActiveCustomerIds(),
    listCampaigns(),
  ]);

  if (!restaurant || customers.length === 0) {
    return (
      <EmptyState
        title="A demo ainda não tem dados"
        description="Os dados fictícios da demo ainda não foram carregados. Avise quem enviou o link e recarregue a página depois."
      />
    );
  }

  const kpis = computeBaseKpis(customers, activeIds);

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="base-title">
        <h2 id="base-title" className="text-title text-grey-800">
          Seus clientes de delivery
        </h2>
        <p className="mt-1 text-body-sm text-grey-600">
          {restaurant.name} · {restaurant.cuisine} · {restaurant.neighborhood}
        </p>
        <dl className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-4">
          <KpiTile
            label="Clientes de delivery"
            value={number.format(kpis.total)}
            description="Pediram do seu restaurante nos últimos 12 meses."
          />
          <KpiTile
            label="Ainda não conhecem o salão"
            value={number.format(kpis.neverVisited)}
            description="É deles que saem os convites."
          />
          <KpiTile
            label={`Moram a até ${formatKm(NEAR_KM)} e nunca foram`}
            value={number.format(kpis.nearNeverVisited)}
            description="Os mais fáceis de trazer pra uma primeira visita."
          />
          <KpiTile
            label="Em campanha ativa"
            value={number.format(kpis.inActiveCampaign)}
            description="Ficam fora de novas campanhas até essa terminar."
          />
        </dl>
      </section>

      <div className="grid gap-8 lg:grid-cols-12">
        <section aria-labelledby="campaigns-title" className="lg:col-span-8">
          <h2 id="campaigns-title" className="mb-4 text-title text-grey-800">
            Campanhas
          </h2>
          <CampaignList campaigns={campaigns} />
        </section>

        <aside className="flex flex-col gap-4 lg:col-span-4" aria-label="Salão e demo">
          <DailyWordCard word={restaurant.daily_word} />

          <section aria-labelledby="demo-title" className="rounded-md bg-white p-5 shadow-sm">
            <h2 id="demo-title" className="text-title-sm text-grey-800">
              Demo
            </h2>
            <p className="mt-2 mb-4 text-body-sm text-grey-600">
              Quer começar de novo? Reiniciar apaga o que foi criado nesta demo e mantém os dados iniciais.
            </p>
            <ResetDemoButton />
          </section>
        </aside>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { Suspense } from "react";
import { NewCampaignForm } from "@/components/restaurante/NewCampaignForm";
import { NewCampaignSkeleton } from "@/components/restaurante/NewCampaignSkeleton";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { getActiveCustomerIds } from "@/lib/data/campaigns";
import { listSegmentCandidates } from "@/lib/data/customers";
import { getRestaurant } from "@/lib/data/restaurant";

export const metadata: Metadata = {
  title: "Nova campanha · Portal do Parceiro · Ponte Delivery → Salão",
};

export default function NewCampaignPage() {
  return (
    <>
      <ButtonLink href="/restaurante" variant="ghost" icon={ArrowLeft} className="-ml-3 px-3">
        Voltar à visão geral
      </ButtonLink>
      <header className="mt-4 mb-6">
        <h1 className="text-headline text-grey-800">Nova campanha</h1>
        <p className="mt-2 max-w-2xl text-body text-grey-600">
          Escolha quem convidar e o benefício da primeira visita. Depois de criar, a IA escreve os convites e você
          revisa antes de enviar.
        </p>
      </header>

      <Suspense fallback={<NewCampaignSkeleton />}>
        <NewCampaignContent />
      </Suspense>
    </>
  );
}

async function NewCampaignContent() {
  const [restaurant, candidates, activeIds] = await Promise.all([
    getRestaurant(),
    listSegmentCandidates(),
    getActiveCustomerIds(),
  ]);

  if (!restaurant || candidates.length === 0) {
    return (
      <EmptyState
        title="A demo ainda não tem clientes"
        description="Os dados fictícios da demo ainda não foram carregados. Avise quem enviou o link e recarregue a página depois."
      />
    );
  }

  return (
    <NewCampaignForm
      candidates={candidates}
      activeCustomerIds={[...activeIds]}
      menu={restaurant.menu.map((m) => ({ category: m.category, price_cents: m.price_cents }))}
    />
  );
}

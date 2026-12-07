import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CampaignDetailSkeleton } from "@/components/restaurante/CampaignDetailSkeleton";
import { CampaignResults, CampaignResultsSkeleton } from "@/components/restaurante/CampaignResults";
import { CampaignStatusBadge, SimulatedBadge } from "@/components/restaurante/CampaignStatusBadge";
import { ControlSplitBar } from "@/components/restaurante/ControlSplitBar";
import { InviteGenerator } from "@/components/restaurante/InviteGenerator";
import { InvitePreviewList, InvitePreviewSkeleton } from "@/components/restaurante/InvitePreviewList";
import { SendInvitesPanel } from "@/components/restaurante/SendInvitesPanel";
import { BenefitTag } from "@/components/ui/BenefitTag";
import { ButtonLink } from "@/components/ui/Button";
import { getCampaign, type CampaignSummary } from "@/lib/data/campaigns";
import { formatDayMonth, formatReais } from "@/lib/format";
import { describeFilters } from "@/lib/rules/segment";

// Regenerar um grupo (Server Action) pode levar 2 chamadas de 15 s à IA.
export const maxDuration = 60;

export const metadata: Metadata = {
  title: "Campanha · Portal do Parceiro · Ponte Delivery → Salão",
};

export default function CampaignPage({ params }: PageProps<"/restaurante/campanhas/[id]">) {
  return (
    <>
      <ButtonLink href="/restaurante" variant="ghost" icon={ArrowLeft} className="-ml-3 px-3">
        Voltar à visão geral
      </ButtonLink>
      <Suspense fallback={<CampaignDetailSkeleton />}>
        <CampaignDetail params={params} />
      </Suspense>
    </>
  );
}

async function CampaignDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const campaign = await getCampaign(id);
  if (!campaign) notFound();

  return (
    <>
      <header className="mt-4 mb-6">
        <div className="flex flex-wrap items-center gap-2">
          <CampaignStatusBadge status={campaign.status} />
          {campaign.is_seed && <SimulatedBadge />}
        </div>
        <h1 className="mt-3 text-headline text-grey-800">{campaign.name}</h1>
        <p className="mt-1 text-body-sm text-grey-600">Criada em {formatDayMonth(campaign.created_at)}</p>
      </header>

      {(campaign.status === "sent" || campaign.status === "closed") && campaign.sent_at && (
        <Suspense fallback={<CampaignResultsSkeleton />}>
          <CampaignResults campaign={campaign} />
        </Suspense>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <section aria-labelledby="who-title" className="rounded-md bg-white p-5 shadow-sm sm:p-6 lg:col-span-7">
          <h2 id="who-title" className="text-title text-grey-800">
            Quem participa
          </h2>
          <p className="mt-2 text-body text-grey-800">{describeFilters(campaign.filters)}</p>
          <p className="mt-4 text-body text-grey-800">
            <strong className="text-kpi tabular-nums">{campaign.testCount + campaign.controlCount}</strong>{" "}
            clientes no segmento
          </p>
          <ControlSplitBar testCount={campaign.testCount} controlCount={campaign.controlCount} className="mt-4" />
          <p className="mt-4 text-body-sm text-grey-600">
            O sorteio foi feito uma vez só, ao criar a campanha, e ficou gravado. Recarregar a página não muda os
            grupos.
          </p>
        </section>

        <div className="flex flex-col gap-6 lg:col-span-5">
          <section aria-labelledby="benefit-title" className="rounded-md bg-white p-5 shadow-sm sm:p-6">
            <h2 id="benefit-title" className="text-title text-grey-800">
              Benefício
            </h2>
            <BenefitTag type={campaign.benefit_type} label={campaign.benefit_label} className="mt-3" />
            <dl className="mt-4 flex flex-col gap-3 border-t border-grey-200 pt-4 text-body-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-grey-600">Validade</dt>
                <dd className="text-right font-semibold text-grey-800">
                  {campaign.valid_days} dias a partir do envio
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-grey-600">Custo estimado por resgate</dt>
                <dd className="font-semibold tabular-nums text-grey-800">
                  {formatReais(campaign.cost_per_redemption_cents)}
                </dd>
              </div>
            </dl>
          </section>

          <NextStep campaign={campaign} />
        </div>
      </div>

      {(campaign.status === "ready" || campaign.status === "sent") && (
        <section aria-labelledby="preview-title" className="mt-8">
          <h2 id="preview-title" className="text-title text-grey-800">
            {campaign.status === "ready" ? "Revise a amostra dos convites" : "Convites enviados"}
          </h2>
          <p className="mt-1 mb-4 text-body-sm text-grey-600">
            Um exemplo por grupo de perfil. Cada cliente recebe o texto com o próprio apelido.
          </p>
          <Suspense fallback={<InvitePreviewSkeleton />}>
            <InvitePreviewList
              campaignId={campaign.id}
              benefitLabel={campaign.benefit_label}
              editable={campaign.status === "ready"}
            />
          </Suspense>
        </section>
      )}
    </>
  );
}

function NextStep({ campaign }: { campaign: CampaignSummary }) {
  if (campaign.status === "draft" || campaign.status === "generating") {
    return <InviteGenerator campaignId={campaign.id} status={campaign.status} testCount={campaign.testCount} />;
  }
  if (campaign.status === "ready" || campaign.status === "sent") {
    return (
      <SendInvitesPanel
        campaignId={campaign.id}
        inviteCount={campaign.testCount}
        controlCount={campaign.controlCount}
        sentAt={campaign.sent_at}
        validDays={campaign.valid_days}
      />
    );
  }
  // Encerrada: o resultado já aparece no topo da página.
  return null;
}

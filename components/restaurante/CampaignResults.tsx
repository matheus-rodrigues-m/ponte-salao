import { ChevronDown, Clock, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { SimulatedBadge } from "@/components/restaurante/CampaignStatusBadge";
import { InviteFunnel } from "@/components/restaurante/InviteFunnel";
import { ResultsChart } from "@/components/restaurante/ResultsChart";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { InfoCallout } from "@/components/ui/InfoCallout";
import { KpiTile } from "@/components/ui/KpiTile";
import { Skeleton } from "@/components/ui/Skeleton";
import type { CampaignSummary } from "@/lib/data/campaigns";
import { getCampaignResults } from "@/lib/data/results";
import { formatPercent, formatPoints, formatReais, plural } from "@/lib/format";
import type { CampaignResults as Results, SignalLevel } from "@/lib/metrics/campaign";

/**
 * Resultado de uma campanha enviada ou encerrada (SPEC.md §7): visitas a mais em destaque,
 * convidado contra comparação, funil e custo por visita a mais. A campanha do seed é rotulada
 * "Resultado simulado"; a ao vivo avisa que, na vida real, o resultado é lido depois de 30 dias.
 */

type CampaignResultsProps = {
  campaign: Pick<CampaignSummary, "id" | "restaurant_id" | "sent_at" | "cost_per_redemption_cents" | "is_seed">;
};

export async function CampaignResults({ campaign }: CampaignResultsProps) {
  let results: Results;
  try {
    results = await getCampaignResults(campaign);
  } catch (err) {
    console.error("CampaignResults:", err);
    return (
      <ResultsFrame isSeed={campaign.is_seed}>
        <EmptyState
          tone="error"
          title="Não foi possível carregar o resultado"
          description="Os convites e as visitas continuam salvos. Recarregue a página pra tentar de novo."
          action={
            <ButtonLink href={`/restaurante/campanhas/${campaign.id}`} variant="secondary" icon={RotateCcw}>
              Tentar de novo
            </ButtonLink>
          }
        />
      </ResultsFrame>
    );
  }

  return (
    <ResultsFrame isSeed={campaign.is_seed}>
      {!campaign.is_seed && (
        <InfoCallout icon={Clock} title="Na vida real, o resultado é lido depois de 30 dias">
          Aqui contam só os check-ins feitos nesta demo. Entre como cliente convidado, faça check-in e recarregue
          esta página pra ver o número mudar.
        </InfoCallout>
      )}

      <dl className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiTile
          emphasis
          className="col-span-2 lg:col-span-1"
          label="Visitas a mais por causa do convite"
          value={Math.max(0, results.extraVisits)}
          description={extraVisitsSentence(results)}
        />
        <KpiTile
          className="col-span-2 sm:col-span-1"
          label="Diferença entre os grupos"
          value={<WithUnit value={formatPoints(results.diffPoints)} unit="p.p." />}
          description={`${formatPercent(results.testRate)} dos convidados foram ao salão, contra ${formatPercent(
            results.controlRate,
          )} do grupo de comparação. Medida em pontos percentuais (p.p.).`}
        />
        <KpiTile
          className="col-span-2 sm:col-span-1"
          label="Custo por visita a mais"
          value={
            results.costPerExtraVisitCents === null ? (
              "—"
            ) : (
              <WithUnit value={formatReais(results.costPerExtraVisitCents)} unit="R$" />
            )
          }
          description={
            results.costPerExtraVisitCents === null
              ? "Aparece quando houver visitas a mais."
              : `${plural(results.funnel.redeemed, "benefício usado", "benefícios usados")} × ${formatReais(
                  campaign.cost_per_redemption_cents,
                )}, divididos pelas visitas a mais.`
          }
        />
        <KpiTile
          className="col-span-2 lg:col-span-1"
          label="Força do sinal"
          value={<span className="text-title">{SIGNAL_LABEL[results.signal.level]}</span>}
          description={signalSentence(results)}
        />
      </dl>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-12">
        <ResultsChart
          className="lg:col-span-7"
          isSeed={campaign.is_seed}
          testRate={results.testRate}
          controlRate={results.controlRate}
          testVisitors={results.testVisitors}
          nTest={results.nTest}
          controlVisitors={results.controlVisitors}
          nControl={results.nControl}
        />
        <InviteFunnel className="lg:col-span-5" funnel={results.funnel} />
      </div>

      <InfoCallout title="Como ler este resultado" className="mt-6">
        Ao criar a campanha, sorteamos {plural(results.nControl, "cliente", "clientes")} do segmento pra não
        receber nada: é o grupo de comparação. Parte das pessoas viria ao salão de
        qualquer jeito, e esse grupo mostra quantas. O que o grupo convidado visitou além disso são as visitas a mais
        por causa do convite.
      </InfoCallout>

      <TechnicalTerms results={results} />
    </ResultsFrame>
  );
}

function ResultsFrame({ isSeed, children }: { isSeed: boolean; children: ReactNode }) {
  return (
    <section aria-labelledby="results-title" className="mb-8">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="results-title" className="text-title text-grey-800">
          Resultado
        </h2>
        {isSeed && <SimulatedBadge />}
      </div>
      <p className="mt-1 mb-4 text-body-sm text-grey-600">
        {isSeed
          ? "Primeiras visitas ao salão nos 30 dias depois do envio. Visitas simuladas pra demo."
          : "Primeiras visitas ao salão desde o envio, comparando quem recebeu o convite com quem não recebeu."}
      </p>
      {children}
    </section>
  );
}

/**
 * Número com a unidade em tamanho menor ("R$" antes, "p.p." depois), para o valor caber numa linha
 * nos cards de meia largura em 360px. O texto lido continua "R$ 41,56" e "+9,4 p.p.".
 */
function WithUnit({ value, unit }: { value: string; unit: string }) {
  const unitClass = "text-body-strong text-grey-600";
  if (value.startsWith(unit)) {
    return (
      <span className="whitespace-nowrap">
        <span className={`mr-1 ${unitClass}`}>{unit}</span>
        {value.slice(unit.length).trim()}
      </span>
    );
  }
  if (value.endsWith(unit)) {
    return (
      <span className="whitespace-nowrap">
        {value.slice(0, -unit.length).trim()}
        <span className={`ml-1 ${unitClass}`}>{unit}</span>
      </span>
    );
  }
  return <>{value}</>;
}

const SIGNAL_LABEL: Record<SignalLevel, string> = {
  strong: "Sinal forte",
  moderate: "Sinal moderado",
  inconclusive: "Ainda inconclusivo",
};

function extraVisitsSentence(r: Results): string {
  if (r.testVisitors + r.controlVisitors === 0) return "Ainda não há visitas nesta campanha.";
  if (r.extraVisits <= 0) return "Por enquanto, o grupo de comparação visitou tanto quanto ou mais.";
  return "Primeiras visitas além das que aconteceriam sem o convite.";
}

function signalSentence(r: Results): string {
  // Sem vantagem do grupo convidado, o p não diz nada útil a quem lê: explicar em palavras.
  if (r.signal.pValue !== null) {
    const diff = Math.round(r.diffPoints * 10) / 10;
    if (diff === 0) {
      return "Até agora, os dois grupos visitaram na mesma proporção. Ainda não dá pra dizer que o convite trouxe gente nova.";
    }
    if (diff < 0) {
      return "Até agora, o grupo de comparação visitou mais que os convidados. Ainda não dá pra dizer que o convite trouxe gente nova.";
    }
  }
  if (r.signal.level === "strong") return "A diferença dificilmente é acaso.";
  if (r.signal.level === "moderate") return "A diferença provavelmente não é acaso, mas vale acompanhar.";
  if (r.signal.pValue === null) return "Ainda não há visitas suficientes pra comparar os grupos.";
  return `Com ${plural(r.nControl, "cliente", "clientes")} na comparação, a diferença ainda pode ser acaso. Com mais gente, o sinal fica claro.`;
}

/**
 * Termos técnicos (DESIGN.md §7 e §11): a tela usa linguagem simples, e os nomes estatísticos ficam
 * aqui, revelados só pra quem quiser.
 */
function TechnicalTerms({ results }: { results: Results }) {
  const p = results.signal.pValue;
  return (
    <details className="group mt-3 rounded-sm text-body-sm text-grey-600">
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-sm px-1 font-semibold text-grey-800 [&::-webkit-details-marker]:hidden">
        Termos técnicos
        <ChevronDown
          size={16}
          aria-hidden="true"
          className="transition-transform duration-200 ease-standard group-open:rotate-180"
        />
      </summary>
      <ul className="mt-1 flex list-disc flex-col gap-1 pl-6">
        <li>Grupo de comparação é o que a estatística chama de grupo controle.</li>
        <li>
          Visitas a mais por causa do convite é o lift da campanha ({formatPoints(results.diffPoints)} de diferença
          entre as taxas).
        </li>
        <li>
          {p === null
            ? "A força do sinal vem de um teste z de duas proporções, calculado quando há visitas."
            : `A força do sinal vem de um teste z de duas proporções (p = ${p.toFixed(2).replace(".", ",")}).`}
        </li>
      </ul>
    </details>
  );
}

/** Carregamento da seção de resultado. */
export function CampaignResultsSkeleton() {
  return (
    <div role="status" aria-live="polite" className="mb-8">
      <span className="sr-only">Carregando o resultado…</span>
      <Skeleton className="h-7 w-32" />
      <Skeleton className="mt-2 mb-4 h-5 w-96 max-w-full" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={`rounded-md bg-white p-5 shadow-sm ${i === 0 || i === 3 ? "col-span-2 lg:col-span-1" : ""}`}>
            <Skeleton className="h-9 w-20" />
            <Skeleton className="mt-2 h-5 w-full" />
            <Skeleton className="mt-2 h-4 w-3/4" />
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="rounded-md bg-white p-6 shadow-sm lg:col-span-7">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="mt-6 h-56 w-full" />
        </div>
        <div className="rounded-md bg-white p-6 shadow-sm lg:col-span-5">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="mt-6 h-40 w-full" />
        </div>
      </div>
    </div>
  );
}

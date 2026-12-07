"use client";

import { Check } from "lucide-react";
import { startTransition, useActionState, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { createCampaign, type ActionResult, type CreateCampaignInput } from "@/app/restaurante/actions";
import { BenefitTag } from "@/components/ui/BenefitTag";
import { Button } from "@/components/ui/Button";
import { ChipGroup } from "@/components/ui/ChipGroup";
import { InfoCallout } from "@/components/ui/InfoCallout";
import { InlineError } from "@/components/ui/InlineError";
import type { MenuCategory, SegmentFilters } from "@/lib/db/types";
import { formatReais } from "@/lib/format";
import { controlSize } from "@/lib/rules/assignment";
import {
  benefitLabel,
  DEFAULT_BENEFIT,
  DEFAULT_VALID_DAYS,
  suggestCostPerRedemption,
  VALID_DAYS_OPTIONS,
  type BenefitChoice,
} from "@/lib/rules/benefit";
import { DEFAULT_FILTERS, MIN_SEGMENT_SIZE, segmentCustomers, type SegmentCandidate } from "@/lib/rules/segment";
import { BenefitPicker } from "./BenefitPicker";
import { ControlSplitBar } from "./ControlSplitBar";
import { SegmentBuilder } from "./SegmentBuilder";

/**
 * Formulário de /restaurante/campanhas/nova. O contador e o 80/20 são prévias calculadas no
 * navegador com as mesmas funções puras que o servidor usa; quem grava é a Server Action,
 * que recalcula tudo antes.
 */

type NewCampaignFormProps = {
  candidates: SegmentCandidate[];
  activeCustomerIds: string[];
  menu: { category: MenuCategory; price_cents: number }[];
};

const MAX_COST_REAIS = 1000;
const BLOCKED_REASON = `Com menos de ${MIN_SEGMENT_SIZE} clientes, a comparação não é confiável.`;

function validateCost(value: string): string | null {
  if (value === "") return "Informe o custo por resgate, em reais. Pode ser 0.";
  if (Number(value) > MAX_COST_REAIS) return `Use um valor de até ${formatReais(MAX_COST_REAIS * 100)}.`;
  return null;
}

export function NewCampaignForm({ candidates, activeCustomerIds, menu }: NewCampaignFormProps) {
  const [filters, setFilters] = useState<SegmentFilters>(DEFAULT_FILTERS);
  const [benefit, setBenefit] = useState<BenefitChoice>(DEFAULT_BENEFIT);
  const [costReais, setCostReais] = useState(() =>
    String(suggestCostPerRedemption(DEFAULT_BENEFIT, menu).cents / 100),
  );
  const [validDays, setValidDays] = useState(DEFAULT_VALID_DAYS);
  const [state, dispatch, pending] = useActionState<ActionResult | null, CreateCampaignInput>(
    createCampaign,
    null,
  );

  const activeIds = useMemo(() => new Set(activeCustomerIds), [activeCustomerIds]);
  const { eligible, excludedActive } = useMemo(
    () => segmentCustomers(candidates, filters, activeIds),
    [candidates, filters, activeIds],
  );
  const suggestion = useMemo(() => suggestCostPerRedemption(benefit, menu), [benefit, menu]);

  const n = eligible.length;
  const nControl = controlSize(n);
  const blocked = n < MIN_SEGMENT_SIZE;
  const costError = validateCost(costReais);

  function changeBenefit(next: BenefitChoice) {
    setBenefit(next);
    // Trocar o benefício refaz a sugestão de custo.
    setCostReais(String(suggestCostPerRedemption(next, menu).cents / 100));
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (blocked || costError || pending) return;
    startTransition(() =>
      dispatch({
        filters,
        benefit,
        costPerRedemptionCents: Number(costReais) * 100,
        validDays,
      }),
    );
  }

  return (
    <form onSubmit={submit} noValidate className="grid items-start gap-6 lg:grid-cols-12">
      <div className="flex flex-col gap-6 lg:col-span-7 xl:col-span-8">
        <FormSection
          id="segment"
          step={1}
          title="Quem convidar"
          description="Clientes de delivery que moram perto e ainda não conhecem o salão."
        >
          <SegmentBuilder
            filters={filters}
            onChange={setFilters}
            eligibleCount={n}
            excludedCount={excludedActive.length}
          />
        </FormSection>

        <FormSection
          id="benefit"
          step={2}
          title="Benefício da primeira visita"
          description="O que o cliente ganha ao fazer check-in no salão."
        >
          <BenefitPicker
            choice={benefit}
            onChange={changeBenefit}
            costReais={costReais}
            onCostChange={setCostReais}
            costExplanation={suggestion.explanation}
            costError={costError}
          />
        </FormSection>

        <FormSection id="validity" step={3} title="Validade" description="Quanto tempo o convite vale.">
          <ChipGroup
            name="validDays"
            legend="Validade do benefício"
            hint="Contada a partir do envio dos convites."
            options={VALID_DAYS_OPTIONS.map((d) => ({ value: d, label: `${d} dias` }))}
            value={validDays}
            onChange={setValidDays}
          />
        </FormSection>
      </div>

      <aside
        aria-labelledby="summary-title"
        className="flex flex-col gap-5 rounded-md bg-white p-5 shadow-sm sm:p-6 lg:sticky lg:top-20 lg:col-span-5 xl:col-span-4"
      >
        <h2 id="summary-title" className="text-title text-grey-800">
          Resumo
        </h2>

        <div>
          <p className="text-body text-grey-800">
            <strong className="text-kpi tabular-nums">{n}</strong> {n === 1 ? "cliente" : "clientes"} no segmento
          </p>
          <ControlSplitBar testCount={n - nControl} controlCount={nControl} className="mt-4" />
        </div>

        <dl className="flex flex-col gap-3 border-t border-grey-200 pt-4 text-body-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-grey-600">Benefício</dt>
            <dd>
              <BenefitTag type={benefit.type} label={benefitLabel(benefit)} />
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-grey-600">Validade</dt>
            <dd className="font-semibold text-grey-800">{validDays} dias</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-grey-600">Custo estimado por resgate</dt>
            <dd className="font-semibold tabular-nums text-grey-800">
              {costError ? "—" : formatReais(Number(costReais) * 100)}
            </dd>
          </div>
        </dl>

        <InfoCallout title="Por que 20% não recebem convite?">
          Esse grupo de comparação mostra quantos viriam ao salão por conta própria. A diferença entre os dois grupos
          são as visitas a mais por causa do convite. O sorteio é feito uma vez só, ao criar a campanha.
        </InfoCallout>

        {state && !state.ok && <InlineError>{state.error}</InlineError>}

        <div className="flex flex-col gap-2">
          <Button
            type="submit"
            variant="primary"
            icon={Check}
            loading={pending}
            disabled={blocked || costError !== null}
            aria-describedby={blocked ? "blocked-reason" : undefined}
            className="w-full"
          >
            Criar campanha
          </Button>
          {blocked && (
            <p id="blocked-reason" className="text-body-sm text-grey-800">
              {BLOCKED_REASON} Aumente a distância ou diminua os pedidos por mês.
              {excludedActive.length > 0 && " Ou reinicie a demo na visão geral."}
            </p>
          )}
        </div>
      </aside>
    </form>
  );
}

function FormSection({
  id,
  step,
  title,
  description,
  children,
}: {
  id: string;
  step: number;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-title`} className="rounded-md bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-grey-800 text-label font-bold text-white"
        >
          {step}
        </span>
        <div>
          <h2 id={`${id}-title`} className="text-title text-grey-800">
            <span className="sr-only">Passo {step}: </span>
            {title}
          </h2>
          <p className="mt-1 text-body-sm text-grey-600">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

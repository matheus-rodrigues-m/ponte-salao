"use client";

import { Check } from "lucide-react";
import { useId } from "react";
import { BENEFIT_ICONS } from "@/components/ui/BenefitTag";
import { ChipGroup } from "@/components/ui/ChipGroup";
import { InlineError } from "@/components/ui/InlineError";
import type { BenefitType } from "@/lib/db/types";
import { formatReais } from "@/lib/format";
import {
  BENEFIT_NAMES,
  BENEFIT_TYPES,
  CASHBACK_OPTIONS_PERCENT,
  COURTESY_OPTIONS,
  DISCOUNT_OPTIONS_CENTS,
  type BenefitChoice,
  type CourtesyItem,
} from "@/lib/rules/benefit";

/**
 * Escolha do benefício (DESIGN.md §4.3, SPEC.md R6): cards de rádio com os 4 tipos; o detalhe
 * aparece abaixo só para o tipo escolhido (revelação progressiva). Também traz o custo por
 * resgate, preenchido com a sugestão e com a frase que explica de onde ela veio.
 */

const DESCRIPTIONS: Record<BenefitType, string> = {
  leve2pague1: "O cliente pede dois pratos principais e paga um.",
  cortesia: "Uma sobremesa, entrada ou bebida por conta da casa.",
  desconto_local: "Um valor fixo de desconto na conta do salão.",
  cashback: "Parte do valor da conta volta como crédito pro cliente.",
};

const COURTESY_LABEL: Record<CourtesyItem, string> = { sobremesa: "Sobremesa", entrada: "Entrada", bebida: "Bebida" };

/** Detalhe padrão ao trocar de tipo. */
export function defaultChoice(type: BenefitType): BenefitChoice {
  switch (type) {
    case "leve2pague1":
      return { type };
    case "cortesia":
      return { type, courtesy: "sobremesa" };
    case "desconto_local":
      return { type, amountCents: 1500 };
    case "cashback":
      return { type, percent: 10 };
  }
}

type BenefitPickerProps = {
  choice: BenefitChoice;
  onChange: (choice: BenefitChoice) => void;
  costReais: string;
  onCostChange: (value: string) => void;
  costExplanation: string;
  costError: string | null;
};

export function BenefitPicker({
  choice,
  onChange,
  costReais,
  onCostChange,
  costExplanation,
  costError,
}: BenefitPickerProps) {
  const costId = useId();

  return (
    <div className="flex flex-col gap-6">
      <fieldset>
        <legend className="text-label text-grey-800">Tipo de benefício</legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {BENEFIT_TYPES.map((type) => {
            const Icon = BENEFIT_ICONS[type];
            const checked = choice.type === type;
            return (
              <label
                key={type}
                className={`relative flex cursor-pointer gap-3 rounded-sm border bg-white p-4 transition-colors duration-120 ease-standard has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-grey-800 ${
                  checked ? "border-grey-800 ring-1 ring-grey-800" : "border-grey-200 hover:border-grey-400"
                }`}
              >
                <input
                  type="radio"
                  name="benefitType"
                  value={type}
                  checked={checked}
                  onChange={() => onChange(defaultChoice(type))}
                  className="sr-only"
                />
                <Icon size={24} aria-hidden="true" className="mt-0.5 shrink-0 text-brand-red" />
                <span className="min-w-0 flex-1">
                  <span className="block text-body-strong text-grey-800">{BENEFIT_NAMES[type]}</span>
                  <span className="mt-0.5 block text-body-sm text-grey-600">{DESCRIPTIONS[type]}</span>
                </span>
                <span
                  aria-hidden="true"
                  className={`flex size-6 shrink-0 items-center justify-center rounded-full border ${
                    checked ? "border-grey-800 bg-grey-800 text-white" : "border-grey-600"
                  }`}
                >
                  {checked && <Check size={16} />}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {choice.type === "cortesia" && (
        <ChipGroup
          name="courtesy"
          legend="Qual cortesia?"
          options={COURTESY_OPTIONS.map((c) => ({ value: c, label: COURTESY_LABEL[c] }))}
          value={choice.courtesy}
          onChange={(courtesy) => onChange({ type: "cortesia", courtesy })}
        />
      )}
      {choice.type === "desconto_local" && (
        <ChipGroup
          name="discount"
          legend="Valor do desconto"
          options={DISCOUNT_OPTIONS_CENTS.map((c) => ({ value: c, label: formatReais(c) }))}
          value={choice.amountCents}
          onChange={(amountCents) => onChange({ type: "desconto_local", amountCents })}
        />
      )}
      {choice.type === "cashback" && (
        <ChipGroup
          name="cashback"
          legend="Percentual de cashback"
          options={CASHBACK_OPTIONS_PERCENT.map((p) => ({ value: p, label: `${p}%` }))}
          value={choice.percent}
          onChange={(percent) => onChange({ type: "cashback", percent })}
        />
      )}

      <div>
        <label htmlFor={costId} className="text-label text-grey-800">
          Custo por resgate
        </label>
        <div
          className={`mt-2 flex h-12 max-w-48 items-center rounded-sm border bg-white has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-grey-800 ${
            costError ? "border-red-deep" : "border-grey-200"
          }`}
        >
          <span aria-hidden="true" className="pl-4 text-body text-grey-600">
            R$
          </span>
          <input
            id={costId}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={costReais}
            onChange={(e) => onCostChange(e.target.value.replace(/\D/g, "").slice(0, 4))}
            aria-invalid={costError ? true : undefined}
            aria-describedby={`${costId}-hint${costError ? ` ${costId}-error` : ""}`}
            className="h-full w-full min-w-0 rounded-sm bg-transparent px-2 text-body tabular-nums text-grey-800 outline-none"
          />
        </div>
        <p id={`${costId}-hint`} className="mt-2 text-body-sm text-grey-600">
          {costExplanation}
        </p>
        {costError && (
          <InlineError id={`${costId}-error`} className="mt-2">
            {costError}
          </InlineError>
        )}
      </div>
    </div>
  );
}

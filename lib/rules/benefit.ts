/**
 * Benefício da campanha (SPEC.md R6, R7) e sugestão de custo por resgate.
 * Funções puras, usadas no formulário (navegador) e na Server Action.
 *
 * A sugestão de custo é uma regra hipotética do protótipo: o dono digita o custo,
 * e o campo já vem preenchido com esta estimativa, explicada numa frase.
 */

import type { BenefitDetail, BenefitType, MenuCategory } from "@/lib/db/types";
import { formatReais } from "@/lib/format";

export type CourtesyItem = "sobremesa" | "entrada" | "bebida";

export const BENEFIT_TYPES: readonly BenefitType[] = ["leve2pague1", "cortesia", "desconto_local", "cashback"];
export const COURTESY_OPTIONS: readonly CourtesyItem[] = ["sobremesa", "entrada", "bebida"];
export const DISCOUNT_OPTIONS_CENTS: readonly number[] = [1000, 1500, 2000, 2500];
export const CASHBACK_OPTIONS_PERCENT: readonly number[] = [5, 10, 15, 20];

/** R7: validade de 7 a 30 dias, contada a partir do envio. */
export const VALID_DAYS_OPTIONS: readonly number[] = [7, 14, 21, 30];
export const DEFAULT_VALID_DAYS = 30;
export const VALID_DAYS_RANGE = { min: 7, max: 30 } as const;

/** Parte do preço que vira custo de insumos (hipótese do protótipo). */
export const FOOD_COST_RATIO = 0.35;

/** Benefício escolhido: tipo + detalhe, num formato que o TypeScript consegue checar. */
export type BenefitChoice =
  | { type: "leve2pague1" }
  | { type: "cortesia"; courtesy: CourtesyItem }
  | { type: "desconto_local"; amountCents: number }
  | { type: "cashback"; percent: number };

export const DEFAULT_BENEFIT: BenefitChoice = { type: "leve2pague1" };

export const BENEFIT_NAMES: Record<BenefitType, string> = {
  leve2pague1: "Leve 2, pague 1",
  cortesia: "Cortesia",
  desconto_local: "Desconto no local",
  cashback: "Cashback",
};

const COURTESY_PLURAL: Record<CourtesyItem, string> = {
  sobremesa: "das sobremesas",
  entrada: "das entradas",
  bebida: "das bebidas",
};

/** R6: o rótulo que aparece no selo do benefício. */
export function benefitLabel(choice: BenefitChoice): string {
  switch (choice.type) {
    case "leve2pague1":
      return "Leve 2, pague 1";
    case "cortesia":
      return `Ganhe cortesia: ${choice.courtesy}`;
    case "desconto_local":
      return `${formatReais(choice.amountCents)} no local`;
    case "cashback":
      return `${choice.percent}% de cashback`;
  }
}

/** O que vai para campaigns.benefit_detail. */
export function benefitDetail(choice: BenefitChoice): BenefitDetail {
  switch (choice.type) {
    case "leve2pague1":
      return {};
    case "cortesia":
      return { courtesy: choice.courtesy };
    case "desconto_local":
      return { amountCents: choice.amountCents };
    case "cashback":
      return { percent: choice.percent };
  }
}

/** O benefício usa uma das opções oferecidas na tela? */
export function isValidBenefit(choice: BenefitChoice): boolean {
  switch (choice.type) {
    case "leve2pague1":
      return true;
    case "cortesia":
      return COURTESY_OPTIONS.includes(choice.courtesy);
    case "desconto_local":
      return DISCOUNT_OPTIONS_CENTS.includes(choice.amountCents);
    case "cashback":
      return CASHBACK_OPTIONS_PERCENT.includes(choice.percent);
  }
}

export function isValidValidDays(days: number): boolean {
  return Number.isInteger(days) && days >= VALID_DAYS_RANGE.min && days <= VALID_DAYS_RANGE.max;
}

type PricedItem = { category: MenuCategory; price_cents: number };

function averagePrice(menu: readonly PricedItem[], category: MenuCategory): number {
  const prices = menu.filter((m) => m.category === category).map((m) => m.price_cents);
  if (prices.length === 0) return 0;
  return prices.reduce((sum, p) => sum + p, 0) / prices.length;
}

/** Arredonda para reais inteiros: o campo da tela é em R$ sem centavos. */
function roundToReais(cents: number): number {
  return Math.round(cents / 100) * 100;
}

export type CostSuggestion = { cents: number; explanation: string };

const ADJUST = "Ajuste se souber o custo real.";

/** Sugestão de custo por resgate e a frase que explica de onde ela veio. */
export function suggestCostPerRedemption(choice: BenefitChoice, menu: readonly PricedItem[]): CostSuggestion {
  const avgMain = averagePrice(menu, "principal");
  const pct = Math.round(FOOD_COST_RATIO * 100);

  switch (choice.type) {
    case "leve2pague1":
      return {
        cents: roundToReais(avgMain * FOOD_COST_RATIO),
        explanation: `Estimativa: ${pct}% do preço médio dos pratos principais (${formatReais(roundToReais(avgMain))}), o custo de insumos do prato que sai de graça. ${ADJUST}`,
      };
    case "cortesia": {
      const avg = averagePrice(menu, choice.courtesy);
      return {
        cents: roundToReais(avg * FOOD_COST_RATIO),
        explanation: `Estimativa: ${pct}% do preço médio ${COURTESY_PLURAL[choice.courtesy]} do cardápio (${formatReais(roundToReais(avg))}), o custo de insumos da cortesia. ${ADJUST}`,
      };
    }
    case "desconto_local":
      return {
        cents: choice.amountCents,
        explanation: "Estimativa: o valor do desconto, que sai inteiro do seu caixa a cada resgate.",
      };
    case "cashback":
      return {
        cents: roundToReais((avgMain * choice.percent) / 100),
        explanation: `Estimativa: ${choice.percent}% do preço médio dos pratos principais (${formatReais(roundToReais(avgMain))}). ${ADJUST}`,
      };
  }
}

import { describe, expect, it } from "vitest";
import type { MenuCategory } from "@/lib/db/types";
import {
  benefitDetail,
  benefitLabel,
  isValidBenefit,
  isValidValidDays,
  suggestCostPerRedemption,
} from "./benefit";

const menu: { category: MenuCategory; price_cents: number }[] = [
  { category: "principal", price_cents: 6000 },
  { category: "principal", price_cents: 7000 }, // média 65,00
  { category: "sobremesa", price_cents: 2600 },
  { category: "sobremesa", price_cents: 2400 }, // média 25,00
  { category: "entrada", price_cents: 4000 },
  { category: "bebida", price_cents: 1800 },
];

describe("benefitLabel (R6)", () => {
  it("escreve os rótulos dos 4 tipos", () => {
    expect(benefitLabel({ type: "leve2pague1" })).toBe("Leve 2, pague 1");
    expect(benefitLabel({ type: "cortesia", courtesy: "sobremesa" })).toBe("Ganhe cortesia: sobremesa");
    expect(benefitLabel({ type: "cortesia", courtesy: "bebida" })).toBe("Ganhe cortesia: bebida");
    expect(benefitLabel({ type: "desconto_local", amountCents: 1500 })).toBe("R$ 15 no local");
    expect(benefitLabel({ type: "cashback", percent: 10 })).toBe("10% de cashback");
  });
});

describe("benefitDetail", () => {
  it("monta o detalhe gravado em benefit_detail", () => {
    expect(benefitDetail({ type: "leve2pague1" })).toEqual({});
    expect(benefitDetail({ type: "cortesia", courtesy: "entrada" })).toEqual({ courtesy: "entrada" });
    expect(benefitDetail({ type: "desconto_local", amountCents: 2000 })).toEqual({ amountCents: 2000 });
    expect(benefitDetail({ type: "cashback", percent: 5 })).toEqual({ percent: 5 });
  });
});

describe("isValidBenefit e isValidValidDays (R6, R7)", () => {
  it("aceita só as opções da tela", () => {
    expect(isValidBenefit({ type: "desconto_local", amountCents: 1500 })).toBe(true);
    expect(isValidBenefit({ type: "desconto_local", amountCents: 99900 })).toBe(false);
    expect(isValidBenefit({ type: "cashback", percent: 90 })).toBe(false);
    expect(isValidBenefit({ type: "cortesia", courtesy: "principal" as never })).toBe(false);
  });

  it("aceita validade de 7 a 30 dias", () => {
    expect(isValidValidDays(7)).toBe(true);
    expect(isValidValidDays(30)).toBe(true);
    expect(isValidValidDays(6)).toBe(false);
    expect(isValidValidDays(31)).toBe(false);
    expect(isValidValidDays(10.5)).toBe(false);
  });
});

describe("suggestCostPerRedemption", () => {
  it("Leve 2, pague 1: 35% do preço médio dos principais, em reais inteiros", () => {
    const s = suggestCostPerRedemption({ type: "leve2pague1" }, menu);
    expect(s.cents).toBe(2300); // 35% de 65,00 = 22,75 → 23
    expect(s.explanation).toContain("35% do preço médio dos pratos principais (R$ 65)");
    expect(s.explanation).toContain("Ajuste se souber o custo real.");
  });

  it("Cortesia: 35% do preço médio da categoria escolhida", () => {
    const s = suggestCostPerRedemption({ type: "cortesia", courtesy: "sobremesa" }, menu);
    expect(s.cents).toBe(900); // 35% de 25,00 = 8,75 → 9
    expect(s.explanation).toContain("das sobremesas");
  });

  it("Desconto no local: o próprio valor", () => {
    expect(suggestCostPerRedemption({ type: "desconto_local", amountCents: 2000 }, menu).cents).toBe(2000);
  });

  it("Cashback: percentual do preço médio dos principais", () => {
    expect(suggestCostPerRedemption({ type: "cashback", percent: 10 }, menu).cents).toBe(700); // 6,50 → 7
  });

  it("categoria sem itens sugere zero", () => {
    expect(suggestCostPerRedemption({ type: "cortesia", courtesy: "bebida" }, []).cents).toBe(0);
  });
});

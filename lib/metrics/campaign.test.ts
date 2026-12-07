import { describe, expect, it } from "vitest";
import type { InviteStatus } from "@/lib/db/types";
import {
  computeCampaignResults,
  extraVisits,
  inviteFunnel,
  signalStrength,
  twoProportionPValue,
  type CampaignResultsInput,
} from "./campaign";

const SENT_AT = "2026-10-01T13:00:00.000Z";
const DAY = 86_400_000;
const at = (days: number) => new Date(new Date(SENT_AT).getTime() + days * DAY).toISOString();

/** Monta uma campanha com nT convidados, nC na comparação e as primeiras visitas dadas. */
function campaign(
  nT: number,
  nC: number,
  testVisitors: number,
  controlVisitors: number,
  overrides: Partial<CampaignResultsInput> = {},
): CampaignResultsInput {
  const assignments = [
    ...Array.from({ length: nT }, (_, i) => ({ customerId: `t${i}`, group: "test" as const })),
    ...Array.from({ length: nC }, (_, i) => ({ customerId: `c${i}`, group: "control" as const })),
  ];
  const firstVisits = [
    ...Array.from({ length: testVisitors }, (_, i) => ({ customerId: `t${i}`, visitedAt: at(3) })),
    ...Array.from({ length: controlVisitors }, (_, i) => ({ customerId: `c${i}`, visitedAt: at(5) })),
  ];
  const inviteStatuses: InviteStatus[] = Array.from({ length: nT }, (_, i) => (i < testVisitors ? "redeemed" : "sent"));
  return { assignments, firstVisits, inviteStatuses, sentAt: SENT_AT, costPerRedemptionCents: 2200, ...overrides };
}

describe("computeCampaignResults", () => {
  it("reproduz a campanha do seed: 17/96 contra 2/24", () => {
    const r = computeCampaignResults(campaign(96, 24, 17, 2));
    expect(r.nTest).toBe(96);
    expect(r.nControl).toBe(24);
    expect(r.testVisitors).toBe(17);
    expect(r.controlVisitors).toBe(2);
    expect(r.testRate).toBeCloseTo(0.1771, 4);
    expect(r.controlRate).toBeCloseTo(0.0833, 4);
    expect(r.diffPoints).toBeCloseTo(9.375, 3);
    expect(r.extraVisits).toBe(9);
    // 17 resgates × R$ 22 ÷ 9 visitas a mais = R$ 41,56
    expect(r.costPerExtraVisitCents).toBe(4156);
    expect(r.signal.level).toBe("inconclusive");
    expect(r.signal.pValue).toBeCloseTo(0.26, 2);
  });

  it("só conta primeiras visitas dentro dos 30 dias após o envio", () => {
    const input = campaign(10, 10, 0, 0, {
      firstVisits: [
        { customerId: "t0", visitedAt: at(-1) }, // antes do envio
        { customerId: "t1", visitedAt: at(0) }, // no envio
        { customerId: "t2", visitedAt: at(30) }, // último instante da janela
        { customerId: "t3", visitedAt: at(30.01) }, // depois da janela
      ],
    });
    expect(computeCampaignResults(input).testVisitors).toBe(2);
  });

  it("conta cada cliente uma vez só", () => {
    const input = campaign(10, 10, 0, 0, {
      firstVisits: [
        { customerId: "t0", visitedAt: at(1) },
        { customerId: "t0", visitedAt: at(2) },
      ],
    });
    expect(computeCampaignResults(input).testVisitors).toBe(1);
  });

  it("ignora visitas de quem não está na campanha", () => {
    const input = campaign(10, 10, 0, 0, { firstVisits: [{ customerId: "outro", visitedAt: at(1) }] });
    const r = computeCampaignResults(input);
    expect(r.testVisitors + r.controlVisitors).toBe(0);
  });

  it("sem nenhuma visita: tudo zerado e sem custo por visita a mais", () => {
    const r = computeCampaignResults(campaign(80, 20, 0, 0));
    expect(r.testRate).toBe(0);
    expect(r.controlRate).toBe(0);
    expect(r.diffPoints).toBe(0);
    expect(r.extraVisits).toBe(0);
    expect(r.costPerExtraVisitCents).toBeNull();
    expect(r.signal.level).toBe("inconclusive");
    expect(r.signal.pValue).toBeNull();
  });

  it("diferença negativa: visitas a mais negativas e sem custo", () => {
    const r = computeCampaignResults(campaign(80, 20, 1, 5));
    expect(r.diffPoints).toBeLessThan(0);
    expect(r.extraVisits).toBeLessThan(0);
    expect(r.costPerExtraVisitCents).toBeNull();
  });

  it("sem grupo de comparação: taxa da comparação 0 e sinal inconclusivo", () => {
    const r = computeCampaignResults(campaign(10, 0, 2, 0));
    expect(r.controlRate).toBe(0);
    expect(r.extraVisits).toBe(0);
    expect(r.signal.level).toBe("inconclusive");
  });

  it("uma visita ao vivo de um convidado aparece no resultado", () => {
    const r = computeCampaignResults(campaign(60, 15, 1, 0));
    expect(r.testVisitors).toBe(1);
    expect(r.diffPoints).toBeCloseTo(1.667, 3);
    expect(r.extraVisits).toBe(1);
    expect(r.costPerExtraVisitCents).toBe(2200);
  });
});

describe("extraVisits", () => {
  it("usa aritmética inteira e arredonda para baixo", () => {
    expect(extraVisits(17, 96, 2, 24)).toBe(9);
    expect(extraVisits(10, 100, 1, 25)).toBe(6); // (0,10 − 0,04) × 100 = 6
    expect(extraVisits(5, 100, 1, 25)).toBe(1); // (0,05 − 0,04) × 100 = 1
    expect(extraVisits(1, 100, 1, 25)).toBe(-3);
  });

  it("devolve 0 quando algum grupo está vazio", () => {
    expect(extraVisits(3, 10, 0, 0)).toBe(0);
    expect(extraVisits(0, 0, 1, 10)).toBe(0);
  });
});

describe("inviteFunnel", () => {
  it("conta cada etapa pelo ponto mais avançado do convite", () => {
    const statuses: InviteStatus[] = [
      ...Array<InviteStatus>(17).fill("redeemed"),
      ...Array<InviteStatus>(18).fill("saved"),
      ...Array<InviteStatus>(25).fill("opened"),
      ...Array<InviteStatus>(6).fill("declined"),
      ...Array<InviteStatus>(30).fill("sent"),
    ];
    expect(inviteFunnel(statuses)).toEqual({ sent: 96, opened: 66, saved: 35, redeemed: 17 });
  });

  it("convite ainda não enviado não entra; vencido conta só como enviado", () => {
    expect(inviteFunnel(["pending", "pending", "expired", "sent"])).toEqual({
      sent: 2,
      opened: 0,
      saved: 0,
      redeemed: 0,
    });
  });
});

describe("força do sinal", () => {
  it("calcula o p bilateral do teste z de duas proporções", () => {
    expect(twoProportionPValue(17, 96, 2, 24)).toBeCloseTo(0.26, 2);
    expect(twoProportionPValue(10, 100, 10, 100)).toBeCloseTo(1, 5);
  });

  it("devolve null quando não dá para calcular", () => {
    expect(twoProportionPValue(0, 100, 0, 100)).toBeNull();
    expect(twoProportionPValue(1, 10, 0, 0)).toBeNull();
  });

  it("classifica em linguagem simples", () => {
    expect(signalStrength(60, 300, 15, 300).level).toBe("strong");
    expect(signalStrength(17, 96, 2, 24).level).toBe("inconclusive");
    expect(signalStrength(18, 100, 10, 100).level).toBe("moderate");
  });
});

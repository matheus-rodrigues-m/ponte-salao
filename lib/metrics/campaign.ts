import type { AssignmentGroup, InviteStatus } from "@/lib/db/types";

/**
 * Resultado de uma campanha (SPEC.md §7). Funções puras: recebem as linhas já lidas do banco
 * e devolvem os números do painel. Nada aqui decide texto de interface.
 */

const DAY_MS = 86_400_000;

export type CampaignResultsInput = {
  assignments: { customerId: string; group: AssignmentGroup }[];
  /** Primeiras visitas (is_first_visit) ao restaurante da campanha. Pode trazer visitas de fora da campanha. */
  firstVisits: { customerId: string; visitedAt: string }[];
  inviteStatuses: InviteStatus[];
  sentAt: string;
  costPerRedemptionCents: number;
  /** Janela de leitura do resultado, contada a partir do envio. */
  windowDays?: number;
};

export type InviteFunnel = { sent: number; opened: number; saved: number; redeemed: number };

export type SignalLevel = "strong" | "moderate" | "inconclusive";
export type Signal = { level: SignalLevel; pValue: number | null };

export type CampaignResults = {
  nTest: number;
  nControl: number;
  testVisitors: number;
  controlVisitors: number;
  /** Taxa de primeira visita do grupo convidado, de 0 a 1. */
  testRate: number;
  /** Taxa de primeira visita do grupo de comparação, de 0 a 1. */
  controlRate: number;
  /** Diferença em pontos percentuais (ex.: 9,375). */
  diffPoints: number;
  /** Visitas a mais por causa do convite. Pode ser negativo; a tela decide como mostrar. */
  extraVisits: number;
  /** Só existe quando há visitas a mais. */
  costPerExtraVisitCents: number | null;
  funnel: InviteFunnel;
  signal: Signal;
};

export function computeCampaignResults(input: CampaignResultsInput): CampaignResults {
  const windowDays = input.windowDays ?? 30;
  const start = new Date(input.sentAt).getTime();
  const end = start + windowDays * DAY_MS;

  const groupOf = new Map(input.assignments.map((a) => [a.customerId, a.group]));
  const nTest = input.assignments.filter((a) => a.group === "test").length;
  const nControl = input.assignments.length - nTest;

  const visitors = { test: new Set<string>(), control: new Set<string>() };
  for (const v of input.firstVisits) {
    const group = groupOf.get(v.customerId);
    const t = new Date(v.visitedAt).getTime();
    if (group && t >= start && t <= end) visitors[group].add(v.customerId);
  }
  const testVisitors = visitors.test.size;
  const controlVisitors = visitors.control.size;

  const testRate = rate(testVisitors, nTest);
  const controlRate = rate(controlVisitors, nControl);
  const extra = extraVisits(testVisitors, nTest, controlVisitors, nControl);
  const funnel = inviteFunnel(input.inviteStatuses);

  return {
    nTest,
    nControl,
    testVisitors,
    controlVisitors,
    testRate,
    controlRate,
    diffPoints: nTest > 0 && nControl > 0 ? (testRate - controlRate) * 100 : 0,
    extraVisits: extra,
    costPerExtraVisitCents: costPerExtraVisit(funnel.redeemed, input.costPerRedemptionCents, extra),
    funnel,
    signal: signalStrength(testVisitors, nTest, controlVisitors, nControl),
  };
}

function rate(visitors: number, n: number): number {
  return n === 0 ? 0 : visitors / n;
}

/**
 * Visitas a mais = (taxa convidado − taxa comparação) × convidados, arredondado para baixo.
 * Em aritmética inteira: (xT/nT − xC/nC) × nT = (xT·nC − xC·nT) / nC. Evita que 9 vire 8,999… e caia para 8.
 */
export function extraVisits(xT: number, nT: number, xC: number, nC: number): number {
  if (nT === 0 || nC === 0) return 0;
  return Math.floor((xT * nC - xC * nT) / nC);
}

/** (convites usados × custo por resgate) ÷ visitas a mais, em centavos. Só com visitas a mais > 0. */
export function costPerExtraVisit(redeemed: number, costPerRedemptionCents: number, extra: number): number | null {
  if (extra <= 0) return null;
  return Math.round((redeemed * costPerRedemptionCents) / extra);
}

/** O status do convite é o ponto mais avançado a que ele chegou; cada etapa inclui as seguintes. */
export function inviteFunnel(statuses: InviteStatus[]): InviteFunnel {
  const funnel: InviteFunnel = { sent: 0, opened: 0, saved: 0, redeemed: 0 };
  for (const s of statuses) {
    if (s === "pending") continue;
    funnel.sent++;
    if (s === "opened" || s === "declined" || s === "saved" || s === "redeemed") funnel.opened++;
    if (s === "saved" || s === "redeemed") funnel.saved++;
    if (s === "redeemed") funnel.redeemed++;
  }
  return funnel;
}

/** p bilateral do teste z de duas proporções (com proporção combinada). null quando não dá para calcular. */
export function twoProportionPValue(xT: number, nT: number, xC: number, nC: number): number | null {
  if (nT === 0 || nC === 0) return null;
  const pooled = (xT + xC) / (nT + nC);
  const variance = pooled * (1 - pooled) * (1 / nT + 1 / nC);
  if (variance === 0) return null;
  const z = (xT / nT - xC / nC) / Math.sqrt(variance);
  return Math.min(1, erfc(Math.abs(z) / Math.SQRT2));
}

/** SPEC §7: "sinal forte" (p < 0,05), "sinal moderado" (p < 0,2), senão "ainda inconclusivo". */
export function signalStrength(xT: number, nT: number, xC: number, nC: number): Signal {
  const pValue = twoProportionPValue(xT, nT, xC, nC);
  if (pValue === null) return { level: "inconclusive", pValue };
  if (pValue < 0.05) return { level: "strong", pValue };
  if (pValue < 0.2) return { level: "moderate", pValue };
  return { level: "inconclusive", pValue };
}

/** Função erro complementar para x ≥ 0 (Abramowitz e Stegun 7.1.26; erro < 1,5e-7). */
function erfc(x: number): number {
  const t = 1 / (1 + 0.3275911 * x);
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  return poly * Math.exp(-x * x);
}

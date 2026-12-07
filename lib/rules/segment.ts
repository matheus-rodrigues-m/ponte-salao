/**
 * Segmento da campanha (SPEC.md R1–R4). Função pura: roda igual no navegador
 * (contador ao vivo) e no servidor (que recalcula antes de gravar).
 */

import type { SegmentFilters, Shift } from "@/lib/db/types";

/** Só os campos de cliente que o segmento usa. */
export type SegmentCandidate = {
  id: string;
  distance_km: number;
  orders_12m: number;
  usual_shift: Shift;
  has_visited_salon: boolean;
};

export const SEGMENT_LIMITS = {
  distanceKm: { min: 0.5, max: 5, step: 0.5 },
  ordersPerMonth: { min: 1, max: 8, step: 1 },
} as const;

export const DEFAULT_FILTERS: SegmentFilters = {
  maxDistanceKm: 3,
  minOrdersPerMonth: 1,
  shift: "any",
};

/** R3 (hipotética): abaixo disso a comparação não é confiável. */
export const MIN_SEGMENT_SIZE = 50;

export type SegmentResult<T extends SegmentCandidate> = {
  /** Passam nos filtros e não estão em nenhuma campanha ativa. */
  eligible: T[];
  /** Passam nos filtros, mas já estão numa campanha não encerrada (R4). */
  excludedActive: T[];
};

/** R1: o cliente passa nos filtros do segmento? `has_visited_salon = false` sempre se aplica. */
export function matchesFilters(customer: SegmentCandidate, filters: SegmentFilters): boolean {
  if (customer.has_visited_salon) return false;
  if (customer.distance_km > filters.maxDistanceKm) return false;
  if (customer.orders_12m / 12 < filters.minOrdersPerMonth) return false;
  if (filters.shift !== "any" && customer.usual_shift !== filters.shift) return false;
  return true;
}

/** R1 + R4: separa elegíveis e excluídos por já estarem em campanha ativa. */
export function segmentCustomers<T extends SegmentCandidate>(
  customers: readonly T[],
  filters: SegmentFilters,
  activeCustomerIds: ReadonlySet<string>,
): SegmentResult<T> {
  const eligible: T[] = [];
  const excludedActive: T[] = [];
  for (const c of customers) {
    if (!matchesFilters(c, filters)) continue;
    if (activeCustomerIds.has(c.id)) excludedActive.push(c);
    else eligible.push(c);
  }
  return { eligible, excludedActive };
}

/** Os filtros estão dentro dos limites do R1? */
export function isValidFilters(filters: SegmentFilters): boolean {
  const { distanceKm, ordersPerMonth } = SEGMENT_LIMITS;
  return (
    filters.maxDistanceKm >= distanceKm.min &&
    filters.maxDistanceKm <= distanceKm.max &&
    filters.minOrdersPerMonth >= ordersPerMonth.min &&
    filters.minOrdersPerMonth <= ordersPerMonth.max &&
    ["any", "almoco", "jantar"].includes(filters.shift)
  );
}

const SHIFT_PHRASE = { any: "em qualquer turno", almoco: "no almoço", jantar: "no jantar" } as const;

/** Os filtros em uma frase, para o resumo da campanha. */
export function describeFilters(filters: SegmentFilters): string {
  const km = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(filters.maxDistanceKm);
  const orders = filters.minOrdersPerMonth === 1 ? "1 pedido" : `${filters.minOrdersPerMonth} pedidos`;
  return (
    `Clientes a até ${km} km, com ${orders} por mês ou mais, que costumam pedir ${SHIFT_PHRASE[filters.shift]} ` +
    "e ainda não conhecem o salão."
  );
}

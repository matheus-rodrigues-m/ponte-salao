import { describe, expect, it } from "vitest";
import type { SegmentFilters } from "@/lib/db/types";
import { describeFilters, isValidFilters, matchesFilters, segmentCustomers, type SegmentCandidate } from "./segment";

function customer(overrides: Partial<SegmentCandidate> & { id: string }): SegmentCandidate {
  return { distance_km: 1, orders_12m: 24, usual_shift: "jantar", has_visited_salon: false, ...overrides };
}

const ANY: SegmentFilters = { maxDistanceKm: 3, minOrdersPerMonth: 1, shift: "any" };
const NONE = new Set<string>();

describe("matchesFilters (R1)", () => {
  it("aceita quem está dentro de todos os filtros", () => {
    expect(matchesFilters(customer({ id: "a" }), ANY)).toBe(true);
  });

  it("filtra pela distância máxima, com o limite incluído", () => {
    expect(matchesFilters(customer({ id: "a", distance_km: 3 }), ANY)).toBe(true);
    expect(matchesFilters(customer({ id: "a", distance_km: 3.1 }), ANY)).toBe(false);
  });

  it("filtra por pedidos por mês (orders_12m / 12), com o limite incluído", () => {
    const filters = { ...ANY, minOrdersPerMonth: 2 };
    expect(matchesFilters(customer({ id: "a", orders_12m: 24 }), filters)).toBe(true);
    expect(matchesFilters(customer({ id: "a", orders_12m: 23 }), filters)).toBe(false);
  });

  it("filtra pelo turno, e 'any' aceita os dois", () => {
    const lunch = customer({ id: "a", usual_shift: "almoco" });
    expect(matchesFilters(lunch, { ...ANY, shift: "almoco" })).toBe(true);
    expect(matchesFilters(lunch, { ...ANY, shift: "jantar" })).toBe(false);
    expect(matchesFilters(lunch, ANY)).toBe(true);
  });

  it("sempre tira quem já visitou o salão", () => {
    const loose: SegmentFilters = { maxDistanceKm: 5, minOrdersPerMonth: 1, shift: "any" };
    expect(matchesFilters(customer({ id: "a", has_visited_salon: true }), loose)).toBe(false);
  });
});

describe("segmentCustomers (R1, R4)", () => {
  const base = [
    customer({ id: "perto" }),
    customer({ id: "ativo" }),
    customer({ id: "longe", distance_km: 4 }),
    customer({ id: "visitou", has_visited_salon: true }),
  ];

  it("separa elegíveis e excluídos por campanha ativa", () => {
    const { eligible, excludedActive } = segmentCustomers(base, ANY, new Set(["ativo"]));
    expect(eligible.map((c) => c.id)).toEqual(["perto"]);
    expect(excludedActive.map((c) => c.id)).toEqual(["ativo"]);
  });

  it("só conta como excluído quem passaria nos filtros", () => {
    const { excludedActive } = segmentCustomers(base, ANY, new Set(["longe", "visitou"]));
    expect(excludedActive).toEqual([]);
  });

  it("sem campanhas ativas, ninguém é excluído", () => {
    const { eligible, excludedActive } = segmentCustomers(base, ANY, NONE);
    expect(eligible.map((c) => c.id)).toEqual(["perto", "ativo"]);
    expect(excludedActive).toEqual([]);
  });

  it("lista vazia devolve segmento vazio", () => {
    expect(segmentCustomers([], ANY, NONE)).toEqual({ eligible: [], excludedActive: [] });
  });

  it("não altera a lista recebida", () => {
    const copy = structuredClone(base);
    segmentCustomers(base, ANY, new Set(["ativo"]));
    expect(base).toEqual(copy);
  });
});

describe("isValidFilters", () => {
  it("aceita os limites do R1", () => {
    expect(isValidFilters({ maxDistanceKm: 0.5, minOrdersPerMonth: 1, shift: "almoco" })).toBe(true);
    expect(isValidFilters({ maxDistanceKm: 5, minOrdersPerMonth: 8, shift: "jantar" })).toBe(true);
  });

  it("recusa valores fora dos limites", () => {
    expect(isValidFilters({ maxDistanceKm: 0.4, minOrdersPerMonth: 1, shift: "any" })).toBe(false);
    expect(isValidFilters({ maxDistanceKm: 5.5, minOrdersPerMonth: 1, shift: "any" })).toBe(false);
    expect(isValidFilters({ maxDistanceKm: 3, minOrdersPerMonth: 0, shift: "any" })).toBe(false);
    expect(isValidFilters({ maxDistanceKm: 3, minOrdersPerMonth: 9, shift: "any" })).toBe(false);
  });
});

describe("describeFilters", () => {
  it("escreve os filtros numa frase", () => {
    expect(describeFilters({ maxDistanceKm: 2.5, minOrdersPerMonth: 1, shift: "any" })).toBe(
      "Clientes a até 2,5 km, com 1 pedido por mês ou mais, que costumam pedir em qualquer turno e ainda não conhecem o salão.",
    );
    expect(describeFilters({ maxDistanceKm: 3, minOrdersPerMonth: 2, shift: "jantar" })).toContain(
      "com 2 pedidos por mês ou mais, que costumam pedir no jantar",
    );
  });
});

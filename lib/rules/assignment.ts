/**
 * Sorteio do grupo de comparação (SPEC.md R5). Função pura e determinística:
 * a mesma semente e os mesmos clientes dão sempre os mesmos grupos.
 * O servidor sorteia uma única vez, ao criar a campanha, e grava o resultado.
 */

import { mulberry32, shuffle } from "@/lib/random";

export const CONTROL_RATIO = 0.2;

export type GroupAssignment = { test: string[]; control: string[] };

/** Quantos vão para o grupo de comparação num segmento de `n` clientes. */
export function controlSize(n: number, controlRatio = CONTROL_RATIO): number {
  return Math.round(n * controlRatio);
}

export function assignGroups(
  customerIds: readonly string[],
  seed: number,
  controlRatio = CONTROL_RATIO,
): GroupAssignment {
  if (controlRatio <= 0 || controlRatio >= 1) throw new Error("assignGroups: controlRatio deve estar entre 0 e 1");
  if (new Set(customerIds).size !== customerIds.length) throw new Error("assignGroups: ids repetidos");

  // Ordena antes de embaralhar: a ordem em que os clientes chegam não muda o sorteio.
  const sorted = [...customerIds].sort();
  const drawn = shuffle(mulberry32(seed), sorted);
  const nControl = controlSize(drawn.length, controlRatio);
  return {
    test: drawn.slice(0, drawn.length - nControl),
    control: drawn.slice(drawn.length - nControl),
  };
}

/** Semente nova para uma campanha (inteiro positivo de 32 bits). Não é pura: usa crypto. */
export function newRandomSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}

/**
 * Gerador pseudoaleatório com semente (mulberry32) e utilitários.
 * Funções puras: mesma semente, mesmo resultado. Usado no seed e no sorteio
 * do grupo de comparação (SPEC.md R5).
 */

export type Rng = () => number;

/** Devolve um gerador de números em [0, 1) a partir de uma semente inteira. */
export function mulberry32(seed: number): Rng {
  let state = Math.trunc(seed) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Inteiro entre `min` e `max`, inclusivos. */
export function randomInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Um item qualquer da lista. */
export function pick<T>(rng: Rng, items: readonly T[]): T {
  if (items.length === 0) throw new Error("pick: lista vazia");
  return items[Math.floor(rng() * items.length)];
}

/** Um item escolhido proporcionalmente ao peso. */
export function weightedPick<T>(rng: Rng, options: readonly { value: T; weight: number }[]): T {
  const total = options.reduce((sum, o) => sum + Math.max(0, o.weight), 0);
  if (total <= 0) throw new Error("weightedPick: nenhum peso positivo");
  let r = rng() * total;
  for (const o of options) {
    if (o.weight <= 0) continue;
    r -= o.weight;
    if (r < 0) return o.value;
  }
  // Arredondamento: devolve o último item com peso positivo.
  return [...options].reverse().find((o) => o.weight > 0)!.value;
}

/** Embaralha uma cópia da lista (Fisher–Yates), sem alterar a original. */
export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

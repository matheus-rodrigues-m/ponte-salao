/**
 * Palavra do dia (SPEC.md R14, R20). O cliente digita essa palavra no check-in;
 * a equipe do restaurante a informa no salão.
 */

import { pick, type Rng } from "@/lib/random";

export const DAILY_WORDS: readonly string[] = [
  "Manjericão",
  "Alecrim",
  "Orégano",
  "Burrata",
  "Focaccia",
  "Ricota",
  "Polenta",
  "Azeitona",
  "Parmesão",
  "Limoncello",
  "Tomilho",
  "Cannoli",
];

/** Sem diferenciar maiúsculas, minúsculas e acentos (R14). */
export function normalizeWord(word: string): string {
  return word
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLocaleLowerCase("pt-BR");
}

/** Uma palavra da lista, sempre diferente da atual. */
export function pickNewDailyWord(current: string, rng: Rng): string {
  const options = DAILY_WORDS.filter((w) => normalizeWord(w) !== normalizeWord(current));
  return pick(rng, options);
}

/** R14: a palavra digitada no check-in confere com a do dia? Palavra vazia nunca confere. */
export function isDailyWordCorrect(typed: string, dailyWord: string): boolean {
  const normalized = normalizeWord(typed);
  return normalized.length > 0 && normalized === normalizeWord(dailyWord);
}

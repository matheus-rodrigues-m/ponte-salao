import { describe, expect, it } from "vitest";
import { mulberry32 } from "@/lib/random";
import { DAILY_WORDS, isDailyWordCorrect, normalizeWord, pickNewDailyWord } from "./dailyWord";

describe("normalizeWord", () => {
  it("ignora maiúsculas, acentos e espaços nas pontas", () => {
    expect(normalizeWord("  Manjericão ")).toBe("manjericao");
    expect(normalizeWord("MANJERICAO")).toBe(normalizeWord("manjericão"));
  });
});

describe("pickNewDailyWord (R20)", () => {
  it("nunca repete a palavra atual, mesmo escrita de outro jeito", () => {
    for (let seed = 0; seed < 200; seed++) {
      const word = pickNewDailyWord("MANJERICAO", mulberry32(seed));
      expect(normalizeWord(word)).not.toBe("manjericao");
    }
  });

  it("devolve uma palavra da lista", () => {
    expect(DAILY_WORDS).toContain(pickNewDailyWord("Alecrim", mulberry32(3)));
  });

  it("funciona com uma palavra atual que não está na lista", () => {
    expect(DAILY_WORDS).toContain(pickNewDailyWord("Outra", mulberry32(3)));
  });
});

describe("isDailyWordCorrect (R14)", () => {
  it("ignora maiúsculas, minúsculas, acentos e espaços nas pontas", () => {
    expect(isDailyWordCorrect("manjericao", "Manjericão")).toBe(true);
    expect(isDailyWordCorrect("  MANJERICÃO ", "Manjericão")).toBe(true);
  });

  it("palavra diferente ou vazia não confere", () => {
    expect(isDailyWordCorrect("alecrim", "Manjericão")).toBe(false);
    expect(isDailyWordCorrect("   ", "Manjericão")).toBe(false);
    expect(isDailyWordCorrect("manjerica", "Manjericão")).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { mulberry32, pick, randomInt, shuffle, weightedPick } from "./random";

function take(rng: () => number, n: number) {
  return Array.from({ length: n }, () => rng());
}

describe("mulberry32", () => {
  it("gera a mesma sequência para a mesma semente", () => {
    expect(take(mulberry32(42), 20)).toEqual(take(mulberry32(42), 20));
  });

  it("gera sequências diferentes para sementes diferentes", () => {
    expect(take(mulberry32(1), 5)).not.toEqual(take(mulberry32(2), 5));
  });

  it("mantém os primeiros valores estáveis (snapshot)", () => {
    const values = take(mulberry32(20261207), 3).map((v) => v.toFixed(10));
    expect(values).toMatchInlineSnapshot(`
      [
        "0.1386998245",
        "0.8373371048",
        "0.8499219704",
      ]
    `);
  });

  it("devolve sempre valores em [0, 1)", () => {
    for (const v of take(mulberry32(7), 10_000)) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it("aceita sementes fora do intervalo uint32 de forma determinística", () => {
    expect(take(mulberry32(-5), 3)).toEqual(take(mulberry32(-5), 3));
    expect(take(mulberry32(2 ** 40 + 3), 3)).toEqual(take(mulberry32(2 ** 40 + 3), 3));
  });
});

describe("randomInt", () => {
  it("respeita os limites inclusivos e alcança os dois extremos", () => {
    const rng = mulberry32(3);
    const seen = new Set<number>();
    for (let i = 0; i < 2_000; i++) {
      const n = randomInt(rng, 2, 5);
      expect(Number.isInteger(n)).toBe(true);
      expect(n).toBeGreaterThanOrEqual(2);
      expect(n).toBeLessThanOrEqual(5);
      seen.add(n);
    }
    expect([...seen].sort()).toEqual([2, 3, 4, 5]);
  });

  it("devolve o próprio valor quando min = max", () => {
    expect(randomInt(mulberry32(1), 9, 9)).toBe(9);
  });
});

describe("pick", () => {
  it("escolhe um item da lista", () => {
    const items = ["a", "b", "c"];
    expect(items).toContain(pick(mulberry32(5), items));
  });

  it("falha com lista vazia", () => {
    expect(() => pick(mulberry32(5), [])).toThrow();
  });
});

describe("weightedPick", () => {
  it("respeita os pesos aproximadamente", () => {
    const rng = mulberry32(11);
    const counts = { a: 0, b: 0, c: 0 };
    const options = [
      { value: "a" as const, weight: 70 },
      { value: "b" as const, weight: 20 },
      { value: "c" as const, weight: 10 },
    ];
    const n = 20_000;
    for (let i = 0; i < n; i++) counts[weightedPick(rng, options)]++;
    expect(counts.a / n).toBeCloseTo(0.7, 1);
    expect(counts.b / n).toBeCloseTo(0.2, 1);
    expect(counts.c / n).toBeCloseTo(0.1, 1);
  });

  it("nunca escolhe item de peso zero", () => {
    const rng = mulberry32(2);
    for (let i = 0; i < 1_000; i++) {
      expect(
        weightedPick(rng, [
          { value: "x", weight: 0 },
          { value: "y", weight: 1 },
        ]),
      ).toBe("y");
    }
  });

  it("falha sem peso positivo", () => {
    expect(() => weightedPick(mulberry32(1), [{ value: "x", weight: 0 }])).toThrow();
  });
});

describe("shuffle", () => {
  const input = Array.from({ length: 50 }, (_, i) => i);

  it("devolve uma permutação dos mesmos itens", () => {
    const out = shuffle(mulberry32(9), input);
    expect(out).toHaveLength(input.length);
    expect([...out].sort((a, b) => a - b)).toEqual(input);
  });

  it("é determinístico pela semente", () => {
    expect(shuffle(mulberry32(9), input)).toEqual(shuffle(mulberry32(9), input));
    expect(shuffle(mulberry32(9), input)).not.toEqual(shuffle(mulberry32(10), input));
  });

  it("não altera a lista original", () => {
    const copy = [...input];
    shuffle(mulberry32(9), input);
    expect(input).toEqual(copy);
  });
});

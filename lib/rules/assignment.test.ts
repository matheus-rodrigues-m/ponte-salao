import { describe, expect, it } from "vitest";
import { assignGroups, controlSize, newRandomSeed } from "./assignment";

const ids = Array.from({ length: 100 }, (_, i) => `cliente-${String(i).padStart(3, "0")}`);

describe("assignGroups (R5)", () => {
  it("mesma semente, mesmo resultado", () => {
    expect(assignGroups(ids, 1234)).toEqual(assignGroups(ids, 1234));
  });

  it("a ordem de entrada dos clientes não muda o sorteio", () => {
    const reversed = [...ids].reverse();
    expect(assignGroups(reversed, 1234)).toEqual(assignGroups(ids, 1234));
  });

  it("sementes diferentes dão grupos diferentes", () => {
    expect(assignGroups(ids, 1).control).not.toEqual(assignGroups(ids, 2).control);
  });

  it("separa 20% para o grupo de comparação", () => {
    const { test, control } = assignGroups(ids, 99);
    expect(control).toHaveLength(20);
    expect(test).toHaveLength(80);
  });

  it("arredonda o grupo de comparação para o inteiro mais próximo", () => {
    expect(controlSize(52)).toBe(10); // 10,4
    expect(controlSize(53)).toBe(11); // 10,6
    expect(assignGroups(ids.slice(0, 53), 7).control).toHaveLength(11);
  });

  it("todo cliente cai em exatamente um grupo", () => {
    const { test, control } = assignGroups(ids, 42);
    const all = [...test, ...control];
    expect(new Set(all).size).toBe(ids.length);
    expect([...all].sort()).toEqual([...ids].sort());
    expect(test.filter((id) => control.includes(id))).toEqual([]);
  });

  it("aceita outra proporção", () => {
    expect(assignGroups(ids, 5, 0.5).control).toHaveLength(50);
  });

  it("recusa proporção inválida e ids repetidos", () => {
    expect(() => assignGroups(ids, 1, 0)).toThrow();
    expect(() => assignGroups(ids, 1, 1)).toThrow();
    expect(() => assignGroups(["a", "a"], 1)).toThrow();
  });

  it("segmento vazio dá grupos vazios", () => {
    expect(assignGroups([], 1)).toEqual({ test: [], control: [] });
  });
});

describe("newRandomSeed", () => {
  it("devolve um inteiro de 32 bits sem sinal", () => {
    const seed = newRandomSeed();
    expect(Number.isInteger(seed)).toBe(true);
    expect(seed).toBeGreaterThanOrEqual(0);
    expect(seed).toBeLessThan(2 ** 32);
  });
});

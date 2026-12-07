import { describe, expect, it } from "vitest";
import { formatDayMonth, formatKm, formatPercent, formatPoints, formatReais, generationSummary, plural } from "./format";

describe("format", () => {
  it("formata reais como no Brasil", () => {
    expect(formatReais(1500)).toBe("R$ 15");
    expect(formatReais(2310)).toBe("R$ 23,10");
    expect(formatReais(0)).toBe("R$ 0");
  });

  it("formata distância com vírgula", () => {
    expect(formatKm(2.5)).toBe("2,5 km");
    expect(formatKm(3)).toBe("3 km");
  });

  it("formata data como dd/mm no horário de Brasília", () => {
    expect(formatDayMonth("2026-12-07T02:00:00.000Z")).toBe("06/12");
  });

  it("concorda o plural", () => {
    expect(plural(1, "cliente", "clientes")).toBe("1 cliente");
    expect(plural(2, "cliente", "clientes")).toBe("2 clientes");
  });

  it("formata taxa como porcentagem com uma casa", () => {
    expect(formatPercent(17 / 96)).toBe("17,7%");
    expect(formatPercent(0)).toBe("0%");
    expect(formatPercent(0.5)).toBe("50%");
  });

  it("formata diferença em pontos percentuais com sinal", () => {
    expect(formatPoints(9.375)).toBe("+9,4 p.p.");
    expect(formatPoints(-2)).toBe("−2 p.p.");
    expect(formatPoints(0.01)).toBe("0 p.p.");
  });
});

describe("generationSummary", () => {
  it("resume a geração com a concordância certa", () => {
    expect(generationSummary(5, 2)).toBe("5 escritos pela IA e 2 pelo modelo padrão.");
    expect(generationSummary(1, 0)).toBe("1 escrito pela IA e 0 pelo modelo padrão.");
  });
});

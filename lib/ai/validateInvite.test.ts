import { describe, expect, it } from "vitest";
import { fillInvite, normalizeText, validateInvite, type ValidationContext } from "./validateInvite";

const CTX: ValidationContext = {
  dish: "Lasanha à bolonhesa",
  restaurantName: "Cantina Nonna Lia",
  benefitLabel: "Leve 2, pague 1",
  longestNickname: "Ana P.",
};

const VALID_TEXT =
  "{apelido}, a Lasanha à bolonhesa que chega quentinha em casa tem outro sabor no salão da Cantina Nonna Lia. " +
  "Vem jantar com a gente e aproveite {beneficio} na primeira visita.";

function output(texto: string, titulo = "Sua mesa está pronta") {
  return { titulo, texto, justificativa: "Cita o prato e convida pro salão." };
}

describe("validateInvite", () => {
  it("aprova um convite que passa em V1–V6", () => {
    const result = validateInvite(output(VALID_TEXT), CTX);
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.checks).toEqual({ v1: true, v2: true, v3: true, v4: true, v5: true, v6: true });
  });

  describe("V1: formato", () => {
    it("reprova texto solto, campo faltando e título longo", () => {
      expect(validateInvite("não é JSON", CTX).checks.v1).toBe(false);
      expect(validateInvite({ titulo: "Oi", texto: VALID_TEXT }, CTX).checks.v1).toBe(false);
      expect(validateInvite(output(VALID_TEXT, "x".repeat(61)), CTX).checks.v1).toBe(false);
    });

    it("reprova texto acima de 240 caracteres", () => {
      const result = validateInvite(output(VALID_TEXT + " " + "a".repeat(240)), CTX);
      expect(result.ok).toBe(false);
      expect(result.checks.v1).toBe(false);
      expect(result.errors[0]).toMatch(/^V1/);
    });
  });

  describe("V2: placeholders", () => {
    it("reprova quando falta {beneficio}", () => {
      const result = validateInvite(output(VALID_TEXT.replace("{beneficio}", "o benefício")), CTX);
      expect(result.checks.v2).toBe(false);
    });

    it("reprova {apelido} repetido", () => {
      const result = validateInvite(output(VALID_TEXT + " Te esperamos, {apelido}!"), CTX);
      expect(result.checks.v2).toBe(false);
    });

    it("reprova placeholder inventado", () => {
      const result = validateInvite(output(VALID_TEXT.replace("Cantina Nonna Lia.", "Cantina Nonna Lia, {bairro}.")), CTX);
      expect(result.checks.v2).toBe(false);
    });
  });

  describe("V3: prato e restaurante", () => {
    it("aceita sem diferenciar maiúsculas e acentos", () => {
      const text = VALID_TEXT.replace("Lasanha à bolonhesa", "lasanha a bolonhesa");
      expect(validateInvite(output(text), CTX).checks.v3).toBe(true);
    });

    it("reprova quando não cita o prato", () => {
      const text = VALID_TEXT.replace("Lasanha à bolonhesa", "massa da casa");
      expect(validateInvite(output(text), CTX).checks.v3).toBe(false);
    });

    it("reprova quando não cita o restaurante", () => {
      const text = VALID_TEXT.replace("Cantina Nonna Lia", "nossa cantina");
      expect(validateInvite(output(text), CTX).checks.v3).toBe(false);
    });
  });

  describe("V4: valores, percentuais e datas", () => {
    it.each([
      ["reais com símbolo", "Ganhe R$ 15 de desconto."],
      ["reais por extenso", "São 15 reais a menos."],
      ["percentual", "Tem 10% de volta."],
      ["por cento", "Tem dez por cento de volta."],
      ["data", "Válido até 31/12."],
      ["prazo", "Vale por 30 dias."],
      ["mês", "Só em dezembro."],
    ])("reprova %s", (_label, extra) => {
      expect(validateInvite(output(`${VALID_TEXT} ${extra}`.slice(0, 240)), CTX).checks.v4).toBe(false);
    });
  });

  describe("V5: rastreamento", () => {
    it.each(["Vimos que você", "Notamos que", "toda sexta", "todo sábado", "Você sempre pede", "seu histórico", "seus dados"])(
      "reprova \"%s\"",
      (term) => {
        const result = validateInvite(output(`${term} ${VALID_TEXT}`.slice(0, 240)), CTX);
        expect(result.checks.v5).toBe(false);
      },
    );
  });

  describe("V6: tamanho final", () => {
    it("reprova quando o texto preenchido passa de 280 caracteres", () => {
      const longCtx = { ...CTX, benefitLabel: "Ganhe cortesia: sobremesa", longestNickname: "N".repeat(60) };
      const text = VALID_TEXT + " Reserve um tempo pra gente. Tem mesa esperando por você.";
      expect(text.length).toBeLessThanOrEqual(240);
      expect(validateInvite(output(text), longCtx).checks.v6).toBe(false);
      expect(validateInvite(output(text), CTX).checks.v6).toBe(true);
    });
  });
});

describe("fillInvite", () => {
  it("troca os dois placeholders", () => {
    expect(fillInvite("{apelido}, ganhe {beneficio}.", { apelido: "Ana P.", beneficio: "Leve 2, pague 1" })).toBe(
      "Ana P., ganhe Leve 2, pague 1.",
    );
  });
});

describe("normalizeText", () => {
  it("tira acentos e caixa alta", () => {
    expect(normalizeText("Filé À Parmegiana")).toBe("file a parmegiana");
  });
});

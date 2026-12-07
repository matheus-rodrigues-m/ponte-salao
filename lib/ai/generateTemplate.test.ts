import { describe, expect, it, vi } from "vitest";
import {
  fallbackTemplate,
  generateTemplate,
  mapWithConcurrency,
  MAX_PARALLEL_CALLS,
  type CallModel,
} from "./generateTemplate";
import { validateInvite, type ValidationContext } from "./validateInvite";

const CTX: ValidationContext = {
  dish: "Lasanha à bolonhesa",
  restaurantName: "Cantina Nonna Lia",
  benefitLabel: "Leve 2, pague 1",
  longestNickname: "Gabriela M.",
};

const GOOD = {
  titulo: "Sua mesa na Nonna Lia",
  texto: "{apelido}, a Lasanha à bolonhesa fica ainda melhor no salão da Cantina Nonna Lia. Vem com a gente: {beneficio}.",
  justificativa: "Cita o prato e o salão.",
};
const BAD = { ...GOOD, texto: "{apelido}, vimos que você ama a Lasanha à bolonhesa da Cantina Nonna Lia: {beneficio}." };

function sequence(...outputs: (object | Error)[]): CallModel & { calls: (string | null)[] } {
  const calls: (string | null)[] = [];
  const fn = vi.fn(async (feedback: string | null) => {
    calls.push(feedback);
    const next = outputs[calls.length - 1];
    if (next instanceof Error) throw next;
    return { model: "gemini-teste", output: next };
  });
  return Object.assign(fn, { calls });
}

describe("generateTemplate", () => {
  it("usa o texto da IA quando a primeira tentativa passa", async () => {
    const call = sequence(GOOD);
    const result = await generateTemplate({ ctx: CTX, callModel: call });
    expect(result.source).toBe("ai");
    expect(result.title).toBe(GOOD.titulo);
    expect(result.bodyTemplate).toBe(GOOD.texto);
    expect(result.attempts).toHaveLength(1);
    expect(result.attempts[0]).toMatchObject({ model: "gemini-teste", ok: true, error: null });
    expect(result.validation).toMatchObject({ v1: true, v6: true, attempts: 1 });
  });

  it("tenta de novo uma vez, mandando o motivo da reprovação", async () => {
    const call = sequence(BAD, GOOD);
    const result = await generateTemplate({ ctx: CTX, callModel: call });
    expect(result.source).toBe("ai");
    expect(result.attempts.map((a) => a.ok)).toEqual([false, true]);
    expect(call.calls[0]).toBeNull();
    expect(call.calls[1]).toMatch(/^V5/);
  });

  it("usa o modelo de reserva depois de duas reprovações", async () => {
    const call = sequence(BAD, BAD, GOOD);
    const result = await generateTemplate({ ctx: CTX, callModel: call });
    expect(call.calls).toHaveLength(2);
    expect(result.source).toBe("fallback");
    expect(result.title).toBe("Que tal conhecer o salão?");
    expect(result.attempts).toHaveLength(2);
    expect(result.validation.reason).toBeDefined();
  });

  it("usa o modelo de reserva quando a API falha", async () => {
    const call = sequence(new Error("503"), new Error("503"));
    const result = await generateTemplate({ ctx: CTX, callModel: call });
    expect(result.source).toBe("fallback");
    expect(result.attempts.map((a) => a.error)).toEqual(["503", "503"]);
  });

  it("usa o modelo de reserva quando o tempo limite estoura", async () => {
    const neverAnswers: CallModel = () => new Promise(() => {});
    const result = await generateTemplate({ ctx: CTX, callModel: neverAnswers, timeoutMs: 5 });
    expect(result.source).toBe("fallback");
    expect(result.attempts).toHaveLength(2);
    expect(result.attempts[0].error).toMatch(/Tempo limite/);
  });

  it("vai direto ao modelo de reserva sem IA disponível", async () => {
    const result = await generateTemplate({ ctx: CTX, callModel: null });
    expect(result.source).toBe("fallback");
    expect(result.attempts).toEqual([]);
    expect(result.validation.reason).toBe("IA indisponível");
  });
});

describe("fallbackTemplate", () => {
  it.each(["Lasanha à bolonhesa", "Pizza margherita", "Filé à parmegiana", "Nhoque ao sugo"])(
    "passa em V1–V6 com %s",
    (dish) => {
      const fallback = fallbackTemplate(dish, "Cantina Nonna Lia");
      const result = validateInvite(
        { titulo: fallback.title, texto: fallback.bodyTemplate, justificativa: "reserva" },
        { ...CTX, dish, benefitLabel: "Ganhe cortesia: sobremesa", longestNickname: "Gabriela M." },
      );
      expect(result.errors).toEqual([]);
    },
  );

  it("escreve o prato com inicial minúscula", () => {
    expect(fallbackTemplate("Pizza margherita", "Cantina Nonna Lia").bodyTemplate).toContain("o sabor de pizza margherita");
  });
});

describe("mapWithConcurrency", () => {
  it("nunca passa do limite e mantém a ordem", async () => {
    let running = 0;
    let peak = 0;
    const items = Array.from({ length: 11 }, (_, i) => i);
    const results = await mapWithConcurrency(items, MAX_PARALLEL_CALLS, async (n) => {
      running++;
      peak = Math.max(peak, running);
      await new Promise((resolve) => setTimeout(resolve, 1 + (n % 3)));
      running--;
      return n * 2;
    });
    expect(peak).toBe(MAX_PARALLEL_CALLS);
    expect(results).toEqual(items.map((n) => n * 2));
  });

  it("aceita lista vazia", async () => {
    expect(await mapWithConcurrency([], 4, async () => 1)).toEqual([]);
  });
});

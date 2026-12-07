import { describe, expect, it, vi } from "vitest";
import {
  classifyFailure,
  DEADLINE_REASON,
  fallbackTemplate,
  generateTemplate,
  mapWithConcurrency,
  retryAfterMs,
  type CallModel,
} from "./generateTemplate";
import { MAX_PARALLEL_CALLS, MAX_RETRY_WAIT_MS, modelChain, modelLabel, thinkingLevelOf } from "./models";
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

const MODELS = ["modelo-a", "modelo-b", "modelo-c"];

/** Erro no formato da SDK do Gemini: `status` numérico e o corpo JSON na mensagem. */
function apiError(status: number, retryDelay?: string): Error {
  const details = retryDelay ? `,"details":[{"@type":"type.googleapis.com/google.rpc.RetryInfo","retryDelay":"${retryDelay}"}]` : "";
  return Object.assign(new Error(`{"error":{"code":${status}${details}}}`), { status });
}

type Step = object | Error;

/** IA falsa: devolve (ou lança) o próximo passo e anota cada chamada (modelo e motivo enviado). */
function sequence(...steps: Step[]): CallModel & { calls: { model: string; feedback: string | null }[] } {
  const calls: { model: string; feedback: string | null }[] = [];
  const fn = vi.fn(async (model: string, feedback: string | null) => {
    calls.push({ model, feedback });
    const next = steps[calls.length - 1];
    if (next instanceof Error) throw next;
    return next;
  });
  return Object.assign(fn, { calls });
}

const noSleep = vi.fn(async () => {});

function run(callModel: CallModel | null, extra: Partial<Parameters<typeof generateTemplate>[0]> = {}) {
  return generateTemplate({ ctx: CTX, callModel, models: MODELS, sleep: noSleep, ...extra });
}

describe("generateTemplate", () => {
  it("usa o texto do primeiro modelo quando ele passa e grava qual modelo escreveu", async () => {
    const call = sequence(GOOD);
    const result = await run(call);
    expect(result.source).toBe("ai");
    expect(result.title).toBe(GOOD.titulo);
    expect(result.bodyTemplate).toBe(GOOD.texto);
    expect(result.attempts).toEqual([expect.objectContaining({ model: "modelo-a", ok: true, error: null })]);
    expect(result.validation).toMatchObject({ v1: true, v6: true, attempts: 1, model: "modelo-a" });
  });

  it("passa ao próximo modelo com 429, 5xx e tempo esgotado", async () => {
    const call = sequence(apiError(429), apiError(503), GOOD);
    const result = await run(call);
    expect(call.calls.map((c) => c.model)).toEqual(["modelo-a", "modelo-b", "modelo-c"]);
    expect(result.validation.model).toBe("modelo-c");

    let n = 0;
    const slowThenGood: CallModel = async () => (n++ === 0 ? new Promise(() => {}) : GOOD);
    const afterTimeout = await run(slowThenGood, { timeoutMs: 5 });
    expect(afterTimeout.attempts.map((a) => a.model)).toEqual(["modelo-a", "modelo-b"]);
    expect(afterTimeout.attempts[0].error).toMatch(/Tempo limite/);
    expect(afterTimeout.validation.model).toBe("modelo-b");
  });

  it("texto reprovado: uma nova tentativa no mesmo modelo, com o motivo", async () => {
    const call = sequence(BAD, GOOD);
    const result = await run(call);
    expect(result.source).toBe("ai");
    expect(call.calls).toEqual([
      { model: "modelo-a", feedback: null },
      { model: "modelo-a", feedback: expect.stringMatching(/^V5/) },
    ]);
  });

  it("duas reprovações: modelo de reserva, sem chamar os outros modelos", async () => {
    const call = sequence(BAD, BAD, GOOD);
    const result = await run(call);
    expect(call.calls).toHaveLength(2);
    expect(result.source).toBe("fallback");
    expect(result.title).toBe("Que tal conhecer o salão?");
    expect(result.validation.reason).toBe("A IA falhou ou foi reprovada nas checagens");
  });

  it("todos os modelos com 429: espera o retry-after e tenta uma vez o primeiro que pediu espera", async () => {
    const sleep = vi.fn(async () => {});
    const call = sequence(apiError(503), apiError(429, "7s"), apiError(429, "2s"), GOOD);
    const result = await run(call, { sleep });
    expect(sleep).toHaveBeenCalledWith(7000);
    expect(call.calls.map((c) => c.model)).toEqual(["modelo-a", "modelo-b", "modelo-c", "modelo-b"]);
    expect(result.validation.model).toBe("modelo-b");
  });

  it("a nova tentativa depois do 429 é a única: se falhar, vai ao modelo de reserva", async () => {
    const call = sequence(apiError(429), apiError(429), apiError(429), apiError(429), GOOD);
    const result = await run(call);
    expect(call.calls).toHaveLength(4);
    expect(result.source).toBe("fallback");
  });

  it("sem 429 (só 5xx), não há nova tentativa", async () => {
    const call = sequence(apiError(500), apiError(502), apiError(503), GOOD);
    const result = await run(call);
    expect(call.calls).toHaveLength(3);
    expect(result.source).toBe("fallback");
  });

  it("retry-after acima de 10 s: pula para o próximo modelo e não espera por ele", async () => {
    const sleep = vi.fn(async () => {});
    const call = sequence(apiError(429, "11s"), apiError(503), apiError(503), GOOD);
    const result = await run(call, { sleep });
    expect(sleep).not.toHaveBeenCalled();
    expect(call.calls.map((c) => c.model)).toEqual(["modelo-a", "modelo-b", "modelo-c"]);
    expect(result.source).toBe("fallback");
  });

  it("a nova tentativa vai ao primeiro 429 com espera de até 10 s", async () => {
    const sleep = vi.fn(async () => {});
    const call = sequence(apiError(429, "30s"), apiError(429, "10s"), apiError(503), GOOD);
    const result = await run(call, { sleep });
    expect(sleep).toHaveBeenCalledWith(MAX_RETRY_WAIT_MS);
    expect(call.calls.map((c) => c.model)).toEqual(["modelo-a", "modelo-b", "modelo-c", "modelo-b"]);
    expect(result.validation.model).toBe("modelo-b");
  });

  it("outro erro (ex.: 400) encerra a IA no grupo, sem tentar os outros modelos", async () => {
    const call = sequence(apiError(400), GOOD);
    const result = await run(call);
    expect(call.calls).toHaveLength(1);
    expect(result.source).toBe("fallback");
  });

  it("não começa chamada que não cabe no prazo da geração", async () => {
    let clock = 0;
    const call = sequence(apiError(503), GOOD);
    const outOfTime = await run(call, {
      now: () => clock,
      deadline: 20_000,
      timeoutMs: 15_000,
      callModel: async (model, feedback) => {
        clock += 10_000; // cada chamada gasta 10 s
        return call(model, feedback);
      },
    });
    expect(call.calls).toHaveLength(1);
    expect(outOfTime.source).toBe("fallback");
    expect(outOfTime.validation.reason).toBe(DEADLINE_REASON);
  });

  it("prazo já esgotado: nenhuma chamada à IA, direto ao modelo padrão", async () => {
    const call = sequence(GOOD);
    const result = await run(call, { now: () => 100_000, deadline: 110_000 });
    expect(call.calls).toHaveLength(0);
    expect(result.source).toBe("fallback");
    expect(result.validation.reason).toBe(DEADLINE_REASON);
  });

  it("não espera um retry-after que passe do prazo", async () => {
    let clock = 0;
    const sleep = vi.fn(async () => {});
    const call = sequence(apiError(429, "8s"), apiError(503), apiError(503), GOOD);
    const result = await run(call, {
      now: () => clock,
      deadline: 50_000,
      sleep,
      callModel: async (model, feedback) => {
        clock += 10_000;
        return call(model, feedback);
      },
    });
    // Depois de 3 chamadas o relógio está em 30 s: 30 + 8 de espera + 15 de chamada passa de 50.
    expect(sleep).not.toHaveBeenCalled();
    expect(result.validation.reason).toBe(DEADLINE_REASON);
  });

  it("vai direto ao modelo de reserva sem IA disponível", async () => {
    const result = await run(null);
    expect(result.source).toBe("fallback");
    expect(result.attempts).toEqual([]);
    expect(result.validation.reason).toBe("IA indisponível");
  });
});

describe("classifyFailure e retryAfterMs", () => {
  it("lê o retryDelay do corpo do 429", () => {
    expect(retryAfterMs(apiError(429, "17s"))).toBe(17_000);
    expect(retryAfterMs(apiError(429, "0.5s"))).toBe(500);
    expect(retryAfterMs(apiError(429))).toBeNull();
  });

  it("lê o cabeçalho Retry-After, se existir", () => {
    const err = Object.assign(new Error("429"), { status: 429, headers: new Headers({ "retry-after": "3" }) });
    expect(retryAfterMs(err)).toBe(3000);
  });

  it("429, 5xx e tempo esgotado passam ao próximo modelo; o resto para", () => {
    expect(classifyFailure(apiError(429, "4s"))).toEqual({ kind: "next", status: 429, retryAfterMs: 4000 });
    expect(classifyFailure(apiError(504))).toMatchObject({ kind: "next", status: 504 });
    expect(classifyFailure(Object.assign(new Error("x"), { name: "TimeoutError" }))).toMatchObject({ kind: "next" });
    expect(classifyFailure(apiError(400))).toEqual({ kind: "stop" });
    expect(classifyFailure(new Error("rede"))).toEqual({ kind: "stop" });
  });
});

describe("modelos", () => {
  it("põe o principal primeiro e não repete modelo", () => {
    expect(modelChain("gemini-3.5-flash-lite")).toEqual(["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-3.6-flash"]);
    expect(modelChain("gemini-3.6-flash")).toEqual(["gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-3.8-flash"]);
    expect(modelChain("outro")).toHaveLength(4);
  });

  it("dá nome curto e nível de raciocínio por modelo", () => {
    expect(modelLabel("gemini-3.5-flash-lite")).toBe("Flash Lite");
    expect(modelLabel("outro")).toBe("outro");
    expect(thinkingLevelOf("gemini-3.8-flash")).toBe("LOW");
    expect(thinkingLevelOf("outro")).toBeUndefined();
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

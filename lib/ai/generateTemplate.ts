import type { TemplateSource, TemplateValidation } from "@/lib/db/types";
import { AI_TIMEOUT_MS, MAX_RETRY_WAIT_MS } from "./models";
import { validateInvite, type ValidationContext } from "./validateInvite";

/*
 * Orquestração de um modelo de convite, sem I/O (SPEC.md §6). Por grupo:
 * 1. Chama os modelos em ordem (lib/ai/models.ts). 429, 5xx ou tempo esgotado passam ao próximo modelo.
 * 2. Valida o texto em código (V1–V6).
 * 3. Uma única nova tentativa por grupo: se o texto reprovou, no mesmo modelo, com o motivo;
 *    se todos os modelos falharam e algum deu 429 com retry-after de até MAX_RETRY_WAIT_MS, nesse modelo,
 *    depois da espera.
 * Nenhuma chamada começa se não couber inteira antes do prazo total (`deadline`).
 * 4. Se nada der certo, usa o modelo de reserva. Quem chama a IA e grava os logs é injetado.
 */

/** Motivo gravado quando o orçamento total da geração acaba antes de o grupo ter texto da IA. */
export const DEADLINE_REASON = "Prazo total esgotado";

export const FALLBACK_TITLE = "Que tal conhecer o salão?";

function lowerFirst(text: string): string {
  return text.charAt(0).toLocaleLowerCase("pt-BR") + text.slice(1);
}

/**
 * Modelo de reserva. "o sabor de {prato}" evita erro de gênero com pratos femininos
 * ("a lasanha", "a pizza"), que o texto original do SPEC teria.
 */
export function fallbackTemplate(dish: string, restaurantName: string): { title: string; bodyTemplate: string } {
  return {
    title: FALLBACK_TITLE,
    bodyTemplate:
      `{apelido}, o sabor de ${lowerFirst(dish)} que você pede no delivery fica ainda melhor no salão da ` +
      `${restaurantName}. Vem conhecer: {beneficio} na sua primeira visita.`,
  };
}

/** Uma chamada à IA num modelo. `feedback` traz o motivo da reprovação anterior, na nova tentativa. */
export type CallModel = (model: string, feedback: string | null) => Promise<unknown>;

/** Uma tentativa, pronta para virar uma linha de `ai_logs`. */
export type Attempt = {
  model: string;
  ok: boolean;
  output: unknown;
  error: string | null;
  latencyMs: number;
};

export type GeneratedTemplate = {
  title: string;
  bodyTemplate: string;
  source: TemplateSource;
  validation: TemplateValidation;
  attempts: Attempt[];
};

export class TimeoutError extends Error {
  constructor(ms: number) {
    super(`Tempo limite de ${ms / 1000} s esgotado`);
    this.name = "TimeoutError";
  }
}

/** Como tratar uma falha de chamada: passar ao próximo modelo ou desistir da IA neste grupo. */
export type CallFailure =
  | { kind: "next"; status: number | null; retryAfterMs: number | null }
  | { kind: "stop" };

function statusOf(err: unknown): number | null {
  const status = (err as { status?: unknown } | null)?.status;
  return typeof status === "number" ? status : null;
}

/**
 * Tempo pedido pelo 429, em ms. O Gemini manda no corpo do erro ("retryDelay": "17s");
 * o cabeçalho Retry-After (em segundos) também é aceito, se a SDK o expuser.
 */
export function retryAfterMs(err: unknown): number | null {
  const header = (err as { headers?: { get?: (name: string) => string | null } } | null)?.headers?.get?.("retry-after");
  if (header && Number.isFinite(Number(header))) return Number(header) * 1000;
  const message = err instanceof Error ? err.message : String(err);
  const match = message.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/);
  return match ? Math.round(Number(match[1]) * 1000) : null;
}

/** 429, 5xx e tempo esgotado passam ao próximo modelo; qualquer outro erro encerra a IA no grupo. */
export function classifyFailure(err: unknown): CallFailure {
  const name = (err as { name?: unknown } | null)?.name;
  if (name === "TimeoutError" || name === "AbortError") return { kind: "next", status: null, retryAfterMs: null };
  const status = statusOf(err);
  if (status === 429) return { kind: "next", status, retryAfterMs: retryAfterMs(err) };
  if (status !== null && status >= 500) return { kind: "next", status, retryAfterMs: null };
  return { kind: "stop" };
}

/** Garante o tempo limite mesmo que a SDK não respeite o próprio. */
export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TimeoutError(ms)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

type GenerateOptions = {
  ctx: ValidationContext;
  /** `null` quando a IA não está disponível (sem chave): vai direto ao modelo de reserva. */
  callModel: CallModel | null;
  /** Modelos em ordem de tentativa (lib/ai/models.ts → modelChain). */
  models: readonly string[];
  timeoutMs?: number;
  /** Momento (ms, mesmo relógio de `now`) a partir do qual não se começa nenhuma chamada nova. */
  deadline?: number;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
};

type CallResult =
  | { kind: "ok"; title: string; bodyTemplate: string; checks: TemplateValidation }
  | { kind: "invalid"; feedback: string }
  | { kind: "failed"; failure: CallFailure };

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function generateTemplate({
  ctx,
  callModel,
  models,
  timeoutMs = AI_TIMEOUT_MS,
  deadline = Infinity,
  now = Date.now,
  sleep = defaultSleep,
}: GenerateOptions): Promise<GeneratedTemplate> {
  const attempts: Attempt[] = [];
  /** Cabe mais uma chamada inteira (com o tempo limite) antes do prazo da geração? */
  const fits = (waitMs = 0) => now() + waitMs + timeoutMs <= deadline;

  async function call(model: string, feedback: string | null): Promise<CallResult> {
    const startedAt = now();
    try {
      const output = await withTimeout(callModel!(model, feedback), timeoutMs);
      const result = validateInvite(output, ctx);
      const latencyMs = now() - startedAt;
      if (result.ok) {
        attempts.push({ model, ok: true, output, error: null, latencyMs });
        return { kind: "ok", title: result.data.titulo, bodyTemplate: result.data.texto, checks: result.checks };
      }
      const error = result.errors.join(" ");
      attempts.push({ model, ok: false, output, error, latencyMs });
      return { kind: "invalid", feedback: error };
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      attempts.push({ model, ok: false, output: null, error, latencyMs: now() - startedAt });
      return { kind: "failed", failure: classifyFailure(err) };
    }
  }

  const success = (r: Extract<CallResult, { kind: "ok" }>, model: string): GeneratedTemplate => ({
    title: r.title,
    bodyTemplate: r.bodyTemplate,
    source: "ai",
    validation: { ...r.checks, attempts: attempts.length, model },
    attempts,
  });

  let outOfTime = false;
  if (callModel) {
    /** Primeiro modelo que respondeu 429, para a nova tentativa depois do retry-after. */
    let rateLimited: { model: string; waitMs: number } | null = null;
    let walkedAll = true;

    for (const model of models) {
      if (!fits()) {
        outOfTime = true;
        walkedAll = false;
        break;
      }
      const result = await call(model, null);
      if (result.kind === "ok") return success(result, model);

      if (result.kind === "invalid") {
        // A única nova tentativa do grupo: mesmo modelo, com o motivo da reprovação.
        walkedAll = false;
        if (!fits()) {
          outOfTime = true;
          break;
        }
        const retry = await call(model, result.feedback);
        if (retry.kind === "ok") return success(retry, model);
        break;
      }

      if (result.failure.kind === "stop") {
        walkedAll = false;
        break;
      }
      // 429 com espera longa demais: esse modelo fica fora da nova tentativa, e a lista segue.
      const waitMs = result.failure.retryAfterMs ?? 0;
      if (result.failure.status === 429 && !rateLimited && waitMs <= MAX_RETRY_WAIT_MS) {
        rateLimited = { model, waitMs };
      }
    }

    // Todos os modelos falharam (429, 5xx ou tempo): a única nova tentativa vai ao primeiro que pediu espera curta.
    if (walkedAll && rateLimited) {
      if (fits(rateLimited.waitMs)) {
        await sleep(rateLimited.waitMs);
        const retry = await call(rateLimited.model, null);
        if (retry.kind === "ok") return success(retry, rateLimited.model);
      } else {
        outOfTime = true;
      }
    }
  }

  const fallback = fallbackTemplate(ctx.dish, ctx.restaurantName);
  const check = validateInvite(
    { titulo: fallback.title, texto: fallback.bodyTemplate, justificativa: "modelo de reserva" },
    ctx,
  );
  return {
    ...fallback,
    source: "fallback",
    validation: {
      ...check.checks,
      attempts: attempts.length,
      reason: !callModel
        ? "IA indisponível"
        : outOfTime
          ? DEADLINE_REASON
          : "A IA falhou ou foi reprovada nas checagens",
    },
    attempts,
  };
}

/** Roda `fn` em todos os itens com no máximo `limit` ao mesmo tempo. Mantém a ordem dos resultados. */
export async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;

  async function worker() {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index], index);
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

import type { TemplateSource, TemplateValidation } from "@/lib/db/types";
import { validateInvite, type ValidationContext } from "./validateInvite";

/*
 * Orquestração de um modelo de convite, sem I/O (SPEC.md §6):
 * chama a IA, valida em código, tenta de novo uma vez com o motivo da reprovação
 * e, se ainda falhar, usa o modelo de reserva. Quem chama a IA e grava os logs é injetado.
 */

export const AI_TIMEOUT_MS = 15_000;
export const MAX_ATTEMPTS = 2;
export const MAX_PARALLEL_CALLS = 4;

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

/** Uma chamada à IA. `feedback` traz o motivo da reprovação anterior, na nova tentativa. */
export type CallModel = (feedback: string | null) => Promise<{ model: string; output: unknown }>;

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
  maxAttempts?: number;
  timeoutMs?: number;
  now?: () => number;
};

export async function generateTemplate({
  ctx,
  callModel,
  maxAttempts = MAX_ATTEMPTS,
  timeoutMs = AI_TIMEOUT_MS,
  now = Date.now,
}: GenerateOptions): Promise<GeneratedTemplate> {
  const attempts: Attempt[] = [];
  let feedback: string | null = null;

  if (callModel) {
    for (let i = 0; i < maxAttempts; i++) {
      const startedAt = now();
      let model = "desconhecido";
      try {
        const response = await withTimeout(callModel(feedback), timeoutMs);
        model = response.model;
        const result = validateInvite(response.output, ctx);
        const latencyMs = now() - startedAt;

        if (result.ok) {
          attempts.push({ model, ok: true, output: response.output, error: null, latencyMs });
          return {
            title: result.data.titulo,
            bodyTemplate: result.data.texto,
            source: "ai",
            validation: { ...result.checks, attempts: attempts.length },
            attempts,
          };
        }

        const error = result.errors.join(" ");
        attempts.push({ model, ok: false, output: response.output, error, latencyMs });
        feedback = error;
      } catch (err) {
        const error = err instanceof Error ? err.message : String(err);
        attempts.push({ model, ok: false, output: null, error, latencyMs: now() - startedAt });
        feedback = null; // falha de rede ou tempo: nada a corrigir no texto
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
      reason: callModel ? "A IA falhou ou foi reprovada nas checagens" : "IA indisponível",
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

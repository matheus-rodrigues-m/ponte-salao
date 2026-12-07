import { z } from "zod";

/*
 * Validações V1–V6 do texto que a IA escreve (SPEC.md §6). Função pura, sem I/O:
 * quem decide se o convite vale é o código, não o modelo.
 */

export const TITLE_MAX = 60;
export const BODY_TEMPLATE_MAX = 240;
export const FINAL_TEXT_MAX = 280;

/** V1: formato exigido da resposta. O mesmo schema vira o JSON Schema enviado ao Gemini. */
export const InviteOutputSchema = z.object({
  titulo: z.string().min(1).max(TITLE_MAX).describe(`Título do convite, até ${TITLE_MAX} caracteres`),
  texto: z
    .string()
    .min(1)
    .max(BODY_TEMPLATE_MAX)
    .describe(
      `Texto do convite, até ${BODY_TEMPLATE_MAX} caracteres, com {apelido} e {beneficio} exatamente uma vez cada`,
    ),
  justificativa: z.string().max(400).describe("Por que este texto funciona. Só para registro interno"),
});

export type InviteOutput = z.infer<typeof InviteOutputSchema>;

export type InviteCheck = "v1" | "v2" | "v3" | "v4" | "v5" | "v6";
export type InviteChecks = Record<InviteCheck, boolean>;

export type ValidationContext = {
  /** Prato favorito do grupo, como está no cardápio. */
  dish: string;
  restaurantName: string;
  /** Rótulo do benefício (R6), que substitui {beneficio}. */
  benefitLabel: string;
  /** Maior apelido do grupo: o pior caso para o limite de V6. */
  longestNickname: string;
};

export type ValidationResult =
  | { ok: true; data: InviteOutput; checks: InviteChecks; errors: [] }
  | { ok: false; data: InviteOutput | null; checks: InviteChecks; errors: string[] };

/** Minúsculas e sem acentos, para comparar sem diferenciar maiúsculas, minúsculas e acentos. */
export function normalizeText(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** Troca os placeholders pelos valores do cliente e do benefício. */
export function fillInvite(body: string, values: { apelido: string; beneficio: string }): string {
  return body.replaceAll("{apelido}", values.apelido).replaceAll("{beneficio}", values.beneficio);
}

function countOccurrences(text: string, needle: string): number {
  return text.split(needle).length - 1;
}

const ALLOWED_PLACEHOLDERS = new Set(["{apelido}", "{beneficio}"]);

/** V4: valores em reais, percentuais e datas (o benefício e a validade entram pelo código). */
const MONEY_PERCENT_DATE_PATTERNS: RegExp[] = [
  /r\$/,
  /\breais\b/,
  /\d+\s*%/,
  /\bpor cento\b/,
  /\b\d{1,2}\/\d{1,2}(\/\d{2,4})?\b/,
  /\b\d+\s*(dia|dias|semana|semanas|mes|meses)\b/,
  /\b(janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b/,
];

/** V5: termos que revelam rastreamento (lista mínima do SPEC, já sem acentos). */
export const TRACKING_TERMS = [
  "vimos que",
  "notamos",
  "toda sexta",
  "todo sabado",
  "sempre pede",
  "rastre",
  "seus dados",
  "historico",
];

const NO_CHECKS: InviteChecks = { v1: false, v2: false, v3: false, v4: false, v5: false, v6: false };

export function validateInvite(raw: unknown, ctx: ValidationContext): ValidationResult {
  const parsed = InviteOutputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      data: null,
      checks: NO_CHECKS,
      errors: [
        `V1: a resposta não segue o formato pedido (titulo até ${TITLE_MAX} caracteres, texto até ${BODY_TEMPLATE_MAX}, justificativa).`,
      ],
    };
  }

  const data = parsed.data;
  const text = data.texto;
  const normalized = normalizeText(text);
  const errors: string[] = [];

  // V2
  const placeholders = text.match(/\{[^{}]*\}/g) ?? [];
  const v2 =
    countOccurrences(text, "{apelido}") === 1 &&
    countOccurrences(text, "{beneficio}") === 1 &&
    placeholders.every((p) => ALLOWED_PLACEHOLDERS.has(p));
  if (!v2) errors.push("V2: o texto precisa ter {apelido} e {beneficio} exatamente uma vez cada, e nenhum outro placeholder.");

  // V3
  const v3 =
    normalized.includes(normalizeText(ctx.dish)) && normalized.includes(normalizeText(ctx.restaurantName));
  if (!v3) errors.push(`V3: o texto precisa citar "${ctx.dish}" e "${ctx.restaurantName}" com esses nomes.`);

  // V4
  const v4 = !MONEY_PERCENT_DATE_PATTERNS.some((pattern) => pattern.test(normalized));
  if (!v4) errors.push("V4: o texto não pode ter valores em reais, percentuais, prazos ou datas.");

  // V5
  const v5 = !TRACKING_TERMS.some((term) => normalized.includes(term));
  if (!v5) errors.push("V5: o texto não pode dar a entender que acompanhamos os pedidos do cliente.");

  // V6
  const finalText = fillInvite(text, { apelido: ctx.longestNickname, beneficio: ctx.benefitLabel });
  const v6 = finalText.length <= FINAL_TEXT_MAX;
  if (!v6) errors.push(`V6: depois de preenchido, o texto passa de ${FINAL_TEXT_MAX} caracteres. Escreva mais curto.`);

  const checks: InviteChecks = { v1: true, v2, v3, v4, v5, v6 };
  if (errors.length === 0) return { ok: true, data, checks, errors: [] };
  return { ok: false, data, checks, errors };
}

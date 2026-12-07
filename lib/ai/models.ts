/*
 * Configuração da IA dos convites (SPEC.md §6): tempos e modelos, num lugar só, para ajustar sem caçar no código.
 */

/** Tempo limite de cada chamada à IA. */
export const AI_TIMEOUT_MS = 15_000;

/**
 * Orçamento total de uma geração. A rota tem 120 s na Vercel (maxDuration em
 * app/api/campaigns/[id]/generate/route.ts); a sobra é para gravar no banco e responder.
 * Se não couber mais uma chamada inteira (AI_TIMEOUT_MS), os grupos restantes usam o modelo padrão.
 */
export const GENERATION_BUDGET_MS = 110_000;

/** Orçamento de "Regenerar" um grupo: roda numa Server Action da página da campanha, que tem 60 s. */
export const REGENERATE_BUDGET_MS = 50_000;

/** Espera máxima pelo retry-after de um 429. Se pedir mais, esse modelo não ganha a nova tentativa. */
export const MAX_RETRY_WAIT_MS = 10_000;

/** Grupos gerados ao mesmo tempo. */
export const MAX_PARALLEL_CALLS = 3;

/**
 * Modelos do Gemini em ordem de tentativa. Para trocar a ordem, incluir ou tirar um modelo, edite só esta lista.
 * O principal vem de GEMINI_MODEL; os demais entram na ordem abaixo quando o anterior
 * responde 429, 5xx ou passa do tempo limite.
 */
export const GEMINI_MODELS: readonly GeminiModelOption[] = [
  { id: "gemini-3.5-flash-lite", label: "Flash Lite", thinkingLevel: "MINIMAL" },
  // O 3.8 recusa o nível MINIMAL (erro 400); LOW é o menor que ele aceita.
  { id: "gemini-3.8-flash", label: "Flash 3.8", thinkingLevel: "LOW" },
  { id: "gemini-3.6-flash", label: "Flash 3.6", thinkingLevel: "MINIMAL" },
];

export type GeminiModelOption = {
  id: string;
  /** Nome curto mostrado na amostra: "IA · Flash Lite". */
  label: string;
  /** Nível de raciocínio pedido ao modelo. Convite curto não precisa de raciocínio longo. */
  thinkingLevel: "MINIMAL" | "LOW";
};

/** Ordem final: o principal primeiro, depois a lista, sem repetir modelo. */
export function modelChain(principal: string): string[] {
  return [...new Set([principal, ...GEMINI_MODELS.map((m) => m.id)])];
}

/** Nível de raciocínio do modelo. `undefined` para um modelo fora da lista: vale o padrão dele. */
export function thinkingLevelOf(modelId: string): GeminiModelOption["thinkingLevel"] | undefined {
  return GEMINI_MODELS.find((m) => m.id === modelId)?.thinkingLevel;
}

/** Nome curto do modelo para a tela; um modelo fora da lista aparece pelo próprio id. */
export function modelLabel(modelId: string): string {
  return GEMINI_MODELS.find((m) => m.id === modelId)?.label ?? modelId;
}

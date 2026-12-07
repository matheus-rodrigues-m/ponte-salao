/**
 * Modelos do Gemini usados na geração dos convites, em ordem de tentativa (SPEC.md §6).
 * Para trocar a ordem, incluir ou tirar um modelo, edite só esta lista.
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

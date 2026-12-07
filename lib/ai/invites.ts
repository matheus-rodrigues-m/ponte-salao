import "server-only";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { z } from "zod";
import {
  getGenerationCampaign,
  insertAiLogs,
  listTestProfiles,
  saveGroupTemplate,
  type GenerationCampaign,
} from "@/lib/data/invites";
import type { TemplateSource } from "@/lib/db/types";
import { groupTestCustomers, longestNickname, type ProfileGroup } from "@/lib/rules/profileGroups";
import {
  AI_TIMEOUT_MS,
  generateTemplate,
  mapWithConcurrency,
  MAX_PARALLEL_CALLS,
  type CallModel,
  type GeneratedTemplate,
} from "./generateTemplate";
import { InviteOutputSchema } from "./validateInvite";

/*
 * Convites com IA (SPEC.md §6). Só roda no servidor: a chave do Gemini nunca vai ao navegador.
 * A IA só escreve texto; agrupamento, validação, modelo de reserva e gravação são código.
 */

/** Incremente a cada mudança relevante no prompt e registre no PROMPTS.md. */
export const PROMPT_VERSION = "v1";

/**
 * Flash estável, sobrescrito por GEMINI_MODEL. Em 07/12/2026 o gemini-3.8-flash (o mais novo) passou de 30 s
 * sem responder nos testes, e o gemini-3.6-flash com thinking MINIMAL respondeu em cerca de 2 s.
 */
export const DEFAULT_GEMINI_MODEL = "gemini-3.6-flash";

/** Convite curto não precisa de raciocínio longo. MINIMAL vale no 3.6; o 3.8 recusa esse nível (400). */
const THINKING_LEVEL = ThinkingLevel.MINIMAL;

export const SYSTEM_INSTRUCTION = `Você escreve convites curtos do app iFood, na seção Comer Fora.
Um restaurante convida clientes de delivery que moram perto para a primeira visita ao salão.
Você recebe os dados do restaurante e de um grupo de clientes (prato favorito e turno). Escreva um convite para esse grupo.

Regras obrigatórias:
- "titulo": até 60 caracteres, sem emoji.
- "texto": até 240 caracteres, em português do Brasil, tom próximo e leve, como o app do iFood. Use "você" e "pra".
- O "texto" tem {apelido} e {beneficio} exatamente uma vez cada, escritos assim, com chaves. Não use outro placeholder.
- {apelido} é o nome do cliente; comece o texto por ele. {beneficio} é o benefício da primeira visita; o código o preenche.
- Cite o prato favorito e o nome do restaurante exatamente como vieram na entrada.
- Combine com o turno: almoço ou jantar.
- Não escreva valores em reais, percentuais, prazos, datas ou dias da semana. O benefício e a validade entram pelo código.
- Não dê a entender que acompanhamos os pedidos do cliente: nada de "vimos que", "notamos", "sempre pede", "histórico", "seus dados", "toda sexta" ou parecidos.
- "justificativa": uma frase curta explicando a escolha do texto. Não aparece ao cliente.
Responda só com o JSON pedido.`;

const SHIFT_NAME = { almoco: "almoço", jantar: "jantar" } as const;

/** Entrada do modelo (SPEC.md §6). Nada pessoal: só o restaurante e o perfil do grupo. */
export function buildPromptInput(campaign: GenerationCampaign, group: Pick<ProfileGroup, "dish" | "shift">) {
  return {
    restaurante: {
      nome: campaign.restaurant.name,
      cozinha: campaign.restaurant.cuisine,
      bairro: campaign.restaurant.neighborhood,
    },
    grupo: { prato_favorito: group.dish, turno: SHIFT_NAME[group.shift] },
    beneficio_rotulo: campaign.benefit_label,
    validade_dias: campaign.valid_days,
    tom: "próximo, leve, como o app do iFood",
  };
}

type PromptInput = ReturnType<typeof buildPromptInput>;

/** O mesmo schema Zod que valida a resposta (V1) vira o JSON Schema pedido ao Gemini. */
const RESPONSE_JSON_SCHEMA = (() => {
  const schema = z.toJSONSchema(InviteOutputSchema) as Record<string, unknown>;
  delete schema.$schema;
  return schema;
})();

export function geminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
}

let client: GoogleGenAI | null | undefined;

/** `null` quando não há GEMINI_API_KEY: o modelo de reserva assume. */
function getClient(): GoogleGenAI | null {
  if (client !== undefined) return client;
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  client = apiKey ? new GoogleGenAI({ apiKey }) : null;
  return client;
}

function geminiCaller(ai: GoogleGenAI, input: PromptInput): CallModel {
  const model = geminiModel();
  return async (feedback) => {
    const prompt =
      `Entrada:\n${JSON.stringify(input, null, 2)}` +
      (feedback ? `\n\nSua resposta anterior foi recusada. Corrija: ${feedback}` : "");

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseJsonSchema: RESPONSE_JSON_SCHEMA,
        thinkingConfig: { thinkingLevel: THINKING_LEVEL },
        abortSignal: AbortSignal.timeout(AI_TIMEOUT_MS),
        // A única nova tentativa é a nossa (generateTemplate), não a da SDK.
        httpOptions: { timeout: AI_TIMEOUT_MS, retryOptions: { attempts: 1 } },
      },
    });

    const text = response.text ?? "";
    try {
      return { model, output: JSON.parse(text) };
    } catch {
      return { model, output: text }; // reprova em V1 e vai para o log como veio
    }
  };
}

/** Gera, registra em ai_logs e grava o modelo e os convites de um grupo. */
async function generateGroup(campaign: GenerationCampaign, group: ProfileGroup): Promise<GeneratedTemplate> {
  const input = buildPromptInput(campaign, group);
  const ai = getClient();

  const generated = await generateTemplate({
    ctx: {
      dish: group.dish,
      restaurantName: campaign.restaurant.name,
      benefitLabel: campaign.benefit_label,
      longestNickname: longestNickname(group),
    },
    callModel: ai ? geminiCaller(ai, input) : null,
  });

  const attempts = ai
    ? generated.attempts
    : [{ model: geminiModel(), ok: false, output: null, error: "GEMINI_API_KEY ausente: usado o modelo de reserva", latencyMs: 0 }];
  await insertAiLogs(
    attempts.map((attempt) => ({
      campaignId: campaign.id,
      groupKey: group.key,
      promptVersion: PROMPT_VERSION,
      inputSummary: input,
      attempt,
    })),
  );

  await saveGroupTemplate(campaign.id, group, generated, campaign.benefit_label);
  return generated;
}

export type GenerationEvent =
  | { type: "start"; total: number }
  | { type: "group"; done: number; total: number; source: TemplateSource };

/**
 * R8: um modelo por grupo de perfil do grupo convidado, com até 4 chamadas em paralelo.
 * Cada grupo é gravado assim que fica pronto. Quem chama cuida do status da campanha (R9).
 */
export async function generateCampaignInvites(
  campaignId: string,
  onEvent: (event: GenerationEvent) => void,
): Promise<{ ai: number; fallback: number }> {
  const campaign = await getGenerationCampaign(campaignId);
  if (!campaign) throw new Error("Campanha não encontrada.");

  const groups = groupTestCustomers(await listTestProfiles(campaignId));
  if (groups.length === 0) throw new Error("A campanha não tem clientes no grupo convidado.");

  onEvent({ type: "start", total: groups.length });
  let done = 0;
  const results = await mapWithConcurrency(groups, MAX_PARALLEL_CALLS, async (group) => {
    const generated = await generateGroup(campaign, group);
    done++;
    onEvent({ type: "group", done, total: groups.length, source: generated.source });
    return generated.source;
  });

  return {
    ai: results.filter((s) => s === "ai").length,
    fallback: results.filter((s) => s === "fallback").length,
  };
}

/** R10: escreve de novo o modelo de um grupo e atualiza os convites dele. */
export async function regenerateGroup(campaignId: string, groupKey: string): Promise<TemplateSource> {
  const campaign = await getGenerationCampaign(campaignId);
  if (!campaign) throw new Error("Campanha não encontrada.");

  const group = groupTestCustomers(await listTestProfiles(campaignId)).find((g) => g.key === groupKey);
  if (!group) throw new Error("Grupo não encontrado nesta campanha.");

  return (await generateGroup(campaign, group)).source;
}

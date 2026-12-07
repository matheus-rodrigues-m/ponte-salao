import "server-only";
import { connection } from "next/server";
import type { Attempt, GeneratedTemplate } from "@/lib/ai/generateTemplate";
import { fillInvite } from "@/lib/ai/validateInvite";
import type { AssignmentGroup, CampaignStatus, Shift, TemplateSource, TemplateValidation } from "@/lib/db/types";
import {
  buildGroupInvites,
  NO_DISH_LABEL,
  parseGroupKey,
  type ProfileGroup,
  type ProfileRow,
} from "@/lib/rules/profileGroups";
import { getSupabase } from "@/lib/supabase/server";

/** Quantos grupos a amostra mostra (R10). */
export const PREVIEW_LIMIT = 6;

/** O que a geração precisa da campanha. */
export type GenerationCampaign = {
  id: string;
  status: CampaignStatus;
  benefit_label: string;
  valid_days: number;
  restaurant: { name: string; cuisine: string; neighborhood: string };
};

export async function getGenerationCampaign(campaignId: string): Promise<GenerationCampaign | null> {
  const { data, error } = await getSupabase()
    .from("campaigns")
    .select("id, status, benefit_label, valid_days, restaurant:restaurants(name, cuisine, neighborhood)")
    .eq("id", campaignId)
    .maybeSingle<GenerationCampaign>();
  if (error) throw new Error(`Não foi possível carregar a campanha: ${error.message}`);
  return data;
}

type AssignmentProfileRow = {
  group: AssignmentGroup;
  customer: {
    id: string;
    nickname: string;
    usual_shift: Shift;
    favorite_item_id: string | null;
    favorite_item: { name: string } | null;
  };
};

/** Atribuições do grupo convidado com o perfil do cliente (R8). O grupo de comparação nem é lido (R12). */
export async function listTestProfiles(campaignId: string): Promise<ProfileRow[]> {
  const { data, error } = await getSupabase()
    .from("campaign_assignments")
    .select(
      "group, customer:customers(id, nickname, usual_shift, favorite_item_id, favorite_item:menu_items(name))",
    )
    .eq("campaign_id", campaignId)
    .eq("group", "test")
    .returns<AssignmentProfileRow[]>();
  if (error) throw new Error(`Não foi possível carregar o grupo convidado: ${error.message}`);

  return data.map((row) => ({
    customerId: row.customer.id,
    group: row.group,
    nickname: row.customer.nickname,
    favoriteItemId: row.customer.favorite_item_id,
    dish: row.customer.favorite_item?.name ?? null,
    shift: row.customer.usual_shift,
  }));
}

/**
 * Troca o status só se ele estiver num dos esperados (compare-and-set).
 * Devolve `false` se outra requisição já mudou o status.
 */
export async function transitionCampaignStatus(
  campaignId: string,
  from: CampaignStatus[],
  to: CampaignStatus,
): Promise<boolean> {
  const { data, error } = await getSupabase()
    .from("campaigns")
    .update({ status: to })
    .eq("id", campaignId)
    .in("status", from)
    .select("id");
  if (error) throw new Error(`Não foi possível mudar o status da campanha: ${error.message}`);
  return data.length > 0;
}

/** Grava o modelo do grupo e os convites dos clientes dele (status `pending` até o envio). */
export async function saveGroupTemplate(
  campaignId: string,
  group: ProfileGroup,
  generated: GeneratedTemplate,
  benefitLabel: string,
): Promise<void> {
  const supabase = getSupabase();

  const { data: template, error: templateError } = await supabase
    .from("invite_templates")
    .upsert(
      {
        campaign_id: campaignId,
        group_key: group.key,
        title: generated.title,
        body_template: generated.bodyTemplate,
        source: generated.source,
        validation: generated.validation,
      },
      { onConflict: "campaign_id,group_key" },
    )
    .select("id")
    .single<{ id: string }>();
  if (templateError) throw new Error(`Não foi possível gravar o modelo do grupo: ${templateError.message}`);

  const invites = buildGroupInvites(
    group,
    { id: template.id, title: generated.title, bodyTemplate: generated.bodyTemplate },
    benefitLabel,
  ).map((invite) => ({ ...invite, campaign_id: campaignId, status: "pending" }));

  const { error: invitesError } = await supabase
    .from("invites")
    .upsert(invites, { onConflict: "campaign_id,customer_id" });
  if (invitesError) throw new Error(`Não foi possível gravar os convites do grupo: ${invitesError.message}`);
}

export type AiLogEntry = {
  campaignId: string;
  groupKey: string;
  promptVersion: string;
  inputSummary: unknown;
  attempt: Attempt;
};

/** Registro de toda chamada à IA. Falhar ao registrar não derruba a geração. */
export async function insertAiLogs(entries: AiLogEntry[]): Promise<void> {
  if (entries.length === 0) return;
  const { error } = await getSupabase()
    .from("ai_logs")
    .insert(
      entries.map((e) => ({
        campaign_id: e.campaignId,
        group_key: e.groupKey,
        model: e.attempt.model,
        prompt_version: e.promptVersion,
        input_summary: e.inputSummary,
        output: e.attempt.output ?? null,
        ok: e.attempt.ok,
        error: e.attempt.error,
        latency_ms: Math.round(e.attempt.latencyMs),
      })),
    );
  if (error) console.error("insertAiLogs:", error.message);
}

// ---------------------------------------------------------------------------
// Amostra para revisão (R10)
// ---------------------------------------------------------------------------

export type InvitePreviewItem = {
  groupKey: string;
  dish: string;
  shift: Shift;
  customerCount: number;
  source: TemplateSource;
  validation: TemplateValidation;
  sampleNickname: string;
  title: string;
  body: string;
};

export type InvitePreview = {
  items: InvitePreviewItem[];
  totalGroups: number;
  /** Grupos (de todos, não só da amostra) com texto escrito pela IA; os demais usam o modelo padrão. */
  aiGroups: number;
  totalInvites: number;
};

type TemplateRow = {
  id: string;
  group_key: string;
  title: string;
  body_template: string;
  source: TemplateSource;
  validation: TemplateValidation;
};

type InviteRow = { template_id: string | null; customer: { nickname: string } };

/** Até 6 grupos, do maior para o menor, cada um com um exemplo já preenchido. */
export async function getInvitePreview(campaignId: string, benefitLabel: string): Promise<InvitePreview> {
  await connection();
  const supabase = getSupabase();

  const [templatesResult, invitesResult, menuResult] = await Promise.all([
    supabase
      .from("invite_templates")
      .select("id, group_key, title, body_template, source, validation")
      .eq("campaign_id", campaignId)
      .returns<TemplateRow[]>(),
    supabase
      .from("invites")
      .select("template_id, customer:customers(nickname)")
      .eq("campaign_id", campaignId)
      .returns<InviteRow[]>(),
    supabase.from("menu_items").select("id, name").returns<{ id: string; name: string }[]>(),
  ]);
  for (const { error } of [templatesResult, invitesResult, menuResult]) {
    if (error) throw new Error(`Não foi possível carregar a amostra dos convites: ${error.message}`);
  }

  const dishById = new Map(menuResult.data!.map((m) => [m.id, m.name]));
  const nicknamesByTemplate = new Map<string, string[]>();
  for (const invite of invitesResult.data!) {
    if (!invite.template_id) continue;
    const list = nicknamesByTemplate.get(invite.template_id) ?? [];
    list.push(invite.customer.nickname);
    nicknamesByTemplate.set(invite.template_id, list);
  }

  const all = templatesResult.data!.flatMap((t): InvitePreviewItem[] => {
    const parsed = parseGroupKey(t.group_key);
    const nicknames = (nicknamesByTemplate.get(t.id) ?? []).sort((a, b) => a.localeCompare(b, "pt-BR"));
    if (!parsed || nicknames.length === 0) return [];
    return [
      {
        groupKey: t.group_key,
        dish: (parsed.itemId && dishById.get(parsed.itemId)) || NO_DISH_LABEL,
        shift: parsed.shift,
        customerCount: nicknames.length,
        source: t.source,
        validation: t.validation,
        sampleNickname: nicknames[0],
        title: t.title,
        body: fillInvite(t.body_template, { apelido: nicknames[0], beneficio: benefitLabel }),
      },
    ];
  });

  all.sort((a, b) => b.customerCount - a.customerCount || a.groupKey.localeCompare(b.groupKey));
  return {
    items: all.slice(0, PREVIEW_LIMIT),
    totalGroups: all.length,
    aiGroups: all.filter((item) => item.source === "ai").length,
    totalInvites: invitesResult.data!.length,
  };
}

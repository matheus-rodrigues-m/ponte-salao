"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { regenerateGroup } from "@/lib/ai/invites";
import { getGenerationCampaign } from "@/lib/data/invites";
import { plural } from "@/lib/format";
import { parseGroupKey } from "@/lib/rules/profileGroups";
import { getSupabase } from "@/lib/supabase/server";
import type { ActionResult } from "@/app/restaurante/actions";

/*
 * Server Actions da página da campanha: regenerar o convite de um grupo (R10)
 * e aprovar o envio (R11). Toda entrada é validada aqui; o status é conferido no servidor.
 */

const CampaignId = z.uuid();

/** R10: escreve de novo o modelo de um grupo. Só antes do envio. */
export async function regenerateGroupTemplate(campaignId: string, groupKey: string): Promise<ActionResult> {
  if (!CampaignId.safeParse(campaignId).success || !parseGroupKey(groupKey)) {
    return { ok: false, error: "Grupo inválido. Recarregue a página e tente de novo." };
  }

  try {
    const campaign = await getGenerationCampaign(campaignId);
    if (!campaign) return { ok: false, error: "Campanha não encontrada." };
    if (campaign.status !== "ready") {
      return { ok: false, error: "Só dá pra regenerar convites antes do envio." };
    }

    const source = await regenerateGroup(campaignId, groupKey);
    revalidatePath(`/restaurante/campanhas/${campaignId}`);
    return {
      ok: true,
      message: source === "ai" ? "Convite reescrito pela IA." : "A IA não respondeu bem. Usamos o modelo padrão.",
    };
  } catch (err) {
    console.error("regenerateGroupTemplate:", err);
    return { ok: false, error: "Não foi possível regenerar o convite agora. Tente de novo em instantes." };
  }
}

/** R11: depois da confirmação, os convites passam a `sent`, com `sent_at` e `expires_at` gravados. */
export async function sendInvites(campaignId: string): Promise<ActionResult> {
  if (!CampaignId.safeParse(campaignId).success) return { ok: false, error: "Campanha não encontrada." };

  try {
    const { data, error } = await getSupabase().rpc("send_campaign_invites", { p_campaign_id: campaignId });
    if (error) {
      if (error.message.includes("campaign_not_ready")) {
        return { ok: false, error: "Esta campanha não está pronta pra envio. Recarregue a página pra ver o status." };
      }
      if (error.message.includes("no_invites")) {
        return { ok: false, error: "Não há convites pra enviar. Gere os convites de novo." };
      }
      if (error.code === "PGRST202") {
        console.error("sendInvites: falta a função send_campaign_invites. Rode de novo o supabase/schema.sql.");
        return { ok: false, error: "Não deu pra enviar. A demo não está configurada por completo. Avise quem enviou o link." };
      }
      throw new Error(error.message);
    }

    revalidatePath("/", "layout");
    return { ok: true, message: `${plural(data as number, "convite enviado", "convites enviados")}.` };
  } catch (err) {
    console.error("sendInvites:", err);
    return { ok: false, error: "Não foi possível enviar os convites agora. Tente de novo em instantes." };
  }
}

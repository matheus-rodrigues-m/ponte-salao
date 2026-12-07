import "server-only";
import { connection } from "next/server";
import type { AssignmentGroup, InviteStatus } from "@/lib/db/types";
import { computeCampaignResults, type CampaignResults } from "@/lib/metrics/campaign";
import { getSupabase } from "@/lib/supabase/server";
import type { CampaignSummary } from "./campaigns";

const WINDOW_DAYS = 30;
const DAY_MS = 86_400_000;

/**
 * Resultado de uma campanha enviada (SPEC.md §7). Lê atribuições, status dos convites e as
 * primeiras visitas ao restaurante na janela de 30 dias; o cálculo fica em lib/metrics/campaign.ts.
 * As visitas são filtradas por restaurante e data (índice restaurant_id, visited_at), e o cruzamento
 * com os grupos acontece no código, para não mandar centenas de ids numa consulta.
 */
export async function getCampaignResults(
  campaign: Pick<CampaignSummary, "id" | "restaurant_id" | "sent_at" | "cost_per_redemption_cents">,
): Promise<CampaignResults> {
  await connection();
  if (!campaign.sent_at) throw new Error("A campanha ainda não foi enviada.");

  const supabase = getSupabase();
  const start = new Date(campaign.sent_at);
  const end = new Date(start.getTime() + WINDOW_DAYS * DAY_MS);

  const [assignments, invites, visits] = await Promise.all([
    supabase
      .from("campaign_assignments")
      .select("customer_id, group")
      .eq("campaign_id", campaign.id)
      .returns<{ customer_id: string; group: AssignmentGroup }[]>(),
    supabase.from("invites").select("status").eq("campaign_id", campaign.id).returns<{ status: InviteStatus }[]>(),
    supabase
      .from("visits")
      .select("customer_id, visited_at")
      .eq("restaurant_id", campaign.restaurant_id)
      .eq("is_first_visit", true)
      .gte("visited_at", start.toISOString())
      .lte("visited_at", end.toISOString())
      .returns<{ customer_id: string; visited_at: string }[]>(),
  ]);

  const error = assignments.error ?? invites.error ?? visits.error;
  if (error) throw new Error(`Não foi possível carregar o resultado da campanha: ${error.message}`);

  return computeCampaignResults({
    assignments: assignments.data!.map((a) => ({ customerId: a.customer_id, group: a.group })),
    firstVisits: visits.data!.map((v) => ({ customerId: v.customer_id, visitedAt: v.visited_at })),
    inviteStatuses: invites.data!.map((i) => i.status),
    sentAt: campaign.sent_at,
    costPerRedemptionCents: campaign.cost_per_redemption_cents,
    windowDays: WINDOW_DAYS,
  });
}

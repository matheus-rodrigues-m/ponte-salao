import "server-only";
import { connection } from "next/server";
import type { AssignmentGroup, Campaign } from "@/lib/db/types";
import { getSupabase } from "@/lib/supabase/server";

/** Campanha com o tamanho dos grupos gravados no sorteio. */
export type CampaignSummary = Campaign & {
  created_at: string;
  testCount: number;
  controlCount: number;
};

const CAMPAIGN_COLUMNS =
  "id, created_at, restaurant_id, name, status, filters, benefit_type, benefit_detail, benefit_label, " +
  "cost_per_redemption_cents, valid_days, control_ratio, random_seed, sent_at, is_seed";

type CampaignRow = Omit<CampaignSummary, "testCount" | "controlCount" | "control_ratio" | "random_seed"> & {
  control_ratio: number | string;
  random_seed: number | string;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function countGroup(campaignId: string, group: AssignmentGroup): Promise<number> {
  const { count, error } = await getSupabase()
    .from("campaign_assignments")
    .select("id", { count: "exact", head: true })
    .eq("campaign_id", campaignId)
    .eq("group", group);
  if (error) throw new Error(`Não foi possível contar os grupos da campanha: ${error.message}`);
  return count ?? 0;
}

async function withCounts(row: CampaignRow): Promise<CampaignSummary> {
  const [testCount, controlCount] = await Promise.all([countGroup(row.id, "test"), countGroup(row.id, "control")]);
  return {
    ...row,
    control_ratio: Number(row.control_ratio),
    random_seed: Number(row.random_seed),
    testCount,
    controlCount,
  };
}

/** Todas as campanhas, da mais nova para a mais antiga. */
export async function listCampaigns(): Promise<CampaignSummary[]> {
  await connection();

  const { data, error } = await getSupabase()
    .from("campaigns")
    .select(CAMPAIGN_COLUMNS)
    .order("created_at", { ascending: false })
    .returns<CampaignRow[]>();

  if (error) throw new Error(`Não foi possível carregar as campanhas: ${error.message}`);
  return Promise.all(data.map(withCounts));
}

/** Uma campanha pelo id. `null` se não existir (ou se o id não for um UUID). */
export async function getCampaign(id: string): Promise<CampaignSummary | null> {
  await connection();
  if (!UUID.test(id)) return null;

  const { data, error } = await getSupabase()
    .from("campaigns")
    .select(CAMPAIGN_COLUMNS)
    .eq("id", id)
    .maybeSingle<CampaignRow>();

  if (error) throw new Error(`Não foi possível carregar a campanha: ${error.message}`);
  return data ? withCounts(data) : null;
}

/** R4: ids dos clientes que estão numa campanha não encerrada. */
export async function getActiveCustomerIds(): Promise<Set<string>> {
  await connection();

  const { data, error } = await getSupabase()
    .from("campaign_assignments")
    .select("customer_id, campaign:campaigns!inner(status)")
    .neq("campaign.status", "closed")
    .returns<{ customer_id: string }[]>();

  if (error) throw new Error(`Não foi possível carregar as campanhas ativas: ${error.message}`);
  return new Set(data.map((row) => row.customer_id));
}

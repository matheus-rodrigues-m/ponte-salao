import "server-only";
import { connection } from "next/server";
import type { CampaignStatus } from "@/lib/db/types";
import type { DemoProgress } from "@/lib/rules/demoSteps";
import { getSupabase } from "@/lib/supabase/server";

/**
 * Estado da demo para o DemoGuide: campanha ao vivo mais recente, campanha do seed e se já houve check-in
 * com convite. Em qualquer falha devolve `null`, e o guia usa links fixos em vez de quebrar a página.
 */
export async function getDemoProgress(): Promise<DemoProgress | null> {
  await connection();

  try {
    const supabase = getSupabase();
    const [liveRes, seedRes] = await Promise.all([
      supabase
        .from("campaigns")
        .select("id, status")
        .eq("is_seed", false)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle<{ id: string; status: CampaignStatus }>(),
      supabase.from("campaigns").select("id").eq("is_seed", true).limit(1).maybeSingle<{ id: string }>(),
    ]);
    if (liveRes.error || seedRes.error) {
      console.error("getDemoProgress:", liveRes.error ?? seedRes.error);
      return null;
    }

    const live = liveRes.data;
    let liveRedeemedCount = 0;
    if (live) {
      const { count, error } = await supabase
        .from("invites")
        .select("id", { count: "exact", head: true })
        .eq("campaign_id", live.id)
        .eq("status", "redeemed");
      if (error) {
        console.error("getDemoProgress:", error);
        return null;
      }
      liveRedeemedCount = count ?? 0;
    }

    return { live, seedCampaignId: seedRes.data?.id ?? null, liveRedeemedCount };
  } catch (err) {
    console.error("getDemoProgress:", err);
    return null;
  }
}

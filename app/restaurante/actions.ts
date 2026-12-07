"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getActiveCustomerIds } from "@/lib/data/campaigns";
import { listSegmentCandidates } from "@/lib/data/customers";
import { getRestaurant } from "@/lib/data/restaurant";
import { monthName } from "@/lib/format";
import { mulberry32 } from "@/lib/random";
import { assignGroups, CONTROL_RATIO, newRandomSeed } from "@/lib/rules/assignment";
import {
  benefitDetail,
  benefitLabel,
  CASHBACK_OPTIONS_PERCENT,
  COURTESY_OPTIONS,
  DISCOUNT_OPTIONS_CENTS,
  VALID_DAYS_RANGE,
} from "@/lib/rules/benefit";
import { pickNewDailyWord } from "@/lib/rules/dailyWord";
import { MIN_SEGMENT_SIZE, SEGMENT_LIMITS, segmentCustomers } from "@/lib/rules/segment";
import { getSupabase } from "@/lib/supabase/server";

/*
 * Server Actions do painel do restaurante. A demo não tem login (SPEC.md §2):
 * qualquer visitante faz o papel do dono. Por isso toda entrada é validada aqui,
 * e as regras (segmento, sorteio, rótulo) são recalculadas no servidor.
 */

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

const oneOf = <T extends number>(options: readonly T[]) =>
  z.number().refine((v) => options.includes(v as T), "Opção inválida");

const CampaignInput = z.object({
  filters: z.object({
    maxDistanceKm: z
      .number()
      .min(SEGMENT_LIMITS.distanceKm.min)
      .max(SEGMENT_LIMITS.distanceKm.max)
      .multipleOf(SEGMENT_LIMITS.distanceKm.step),
    minOrdersPerMonth: z.number().int().min(SEGMENT_LIMITS.ordersPerMonth.min).max(SEGMENT_LIMITS.ordersPerMonth.max),
    shift: z.enum(["any", "almoco", "jantar"]),
  }),
  benefit: z.discriminatedUnion("type", [
    z.object({ type: z.literal("leve2pague1") }),
    z.object({ type: z.literal("cortesia"), courtesy: z.enum(COURTESY_OPTIONS as [string, ...string[]]) }),
    z.object({ type: z.literal("desconto_local"), amountCents: oneOf(DISCOUNT_OPTIONS_CENTS) }),
    z.object({ type: z.literal("cashback"), percent: oneOf(CASHBACK_OPTIONS_PERCENT) }),
  ]),
  costPerRedemptionCents: z.number().int().min(0).max(100_000),
  validDays: z.number().int().min(VALID_DAYS_RANGE.min).max(VALID_DAYS_RANGE.max),
});

export type CreateCampaignInput = z.input<typeof CampaignInput>;

/** R1–R7: valida, recalcula o segmento, sorteia 80/20 e grava tudo numa operação só. */
export async function createCampaign(_prev: ActionResult | null, input: CreateCampaignInput): Promise<ActionResult> {
  const parsed = CampaignInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Algum campo está fora das opções. Revise o formulário e tente de novo." };
  }
  const { filters, benefit, costPerRedemptionCents, validDays } = parsed.data;
  const choice = benefit as Parameters<typeof benefitLabel>[0];

  let campaignId: string;
  try {
    const [restaurant, candidates, activeIds] = await Promise.all([
      getRestaurant(),
      listSegmentCandidates(),
      getActiveCustomerIds(),
    ]);
    if (!restaurant) return { ok: false, error: "O restaurante da demo não foi encontrado. Os dados fictícios ainda não foram carregados." };

    // R1 + R4, recalculados aqui: o navegador só mostra a prévia.
    const { eligible } = segmentCustomers(candidates, filters, activeIds);
    if (eligible.length < MIN_SEGMENT_SIZE) {
      return {
        ok: false,
        error: `O segmento tem ${eligible.length} clientes. Com menos de ${MIN_SEGMENT_SIZE} clientes, a comparação não é confiável.`,
      };
    }

    // R5: sorteio único, com a semente gravada na campanha.
    const randomSeed = newRandomSeed();
    const { test, control } = assignGroups(
      eligible.map((c) => c.id),
      randomSeed,
      CONTROL_RATIO,
    );

    const { data, error } = await getSupabase().rpc("create_campaign_with_assignments", {
      p_campaign: {
        restaurant_id: restaurant.id,
        name: `Primeira visita ao salão · ${monthName(new Date())}`,
        filters,
        benefit_type: choice.type,
        benefit_detail: benefitDetail(choice),
        benefit_label: benefitLabel(choice),
        cost_per_redemption_cents: costPerRedemptionCents,
        valid_days: validDays,
        control_ratio: CONTROL_RATIO,
        random_seed: randomSeed,
      },
      p_assignments: [
        ...test.map((id) => ({ customer_id: id, group: "test" })),
        ...control.map((id) => ({ customer_id: id, group: "control" })),
      ],
    });

    if (error) {
      if (error.message.includes("customers_in_active_campaign")) {
        return {
          ok: false,
          error: "Alguns clientes entraram em outra campanha enquanto você montava esta. Recarregue a página e tente de novo.",
        };
      }
      if (error.code === "PGRST202") {
        console.error("createCampaign: falta a função create_campaign. Rode de novo o supabase/schema.sql.");
        return { ok: false, error: "Não deu pra criar a campanha. A demo não está configurada por completo. Avise quem enviou o link." };
      }
      throw new Error(error.message);
    }
    campaignId = data as string;
  } catch (err) {
    console.error("createCampaign:", err);
    return { ok: false, error: "Não foi possível criar a campanha agora. Tente de novo em instantes." };
  }

  revalidatePath("/restaurante", "layout");
  redirect(`/restaurante/campanhas/${campaignId}`);
}

/** Data de hoje (YYYY-MM-DD) no horário de Brasília. */
function todayInBrazil(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

/** R20: troca a palavra do dia por outra da lista. */
export async function generateDailyWord(): Promise<ActionResult> {
  try {
    const restaurant = await getRestaurant();
    if (!restaurant) return { ok: false, error: "O restaurante da demo não foi encontrado. Os dados fictícios ainda não foram carregados." };

    const word = pickNewDailyWord(restaurant.daily_word, mulberry32(newRandomSeed()));
    const { error } = await getSupabase()
      .from("restaurants")
      .update({ daily_word: word, daily_word_date: todayInBrazil() })
      .eq("id", restaurant.id);
    if (error) throw new Error(error.message);

    revalidatePath("/restaurante", "layout");
    return { ok: true, message: `Nova palavra do dia: ${word}.` };
  } catch (err) {
    console.error("generateDailyWord:", err);
    return { ok: false, error: "Não foi possível trocar a palavra agora. Tente de novo." };
  }
}

/** R19: apaga o que a demo criou e mantém o seed. */
export async function resetDemo(): Promise<ActionResult> {
  try {
    const { error } = await getSupabase().rpc("reset_demo");
    if (error) {
      if (error.code === "PGRST202") {
        console.error("resetDemo: falta a função reset_demo. Rode de novo o supabase/schema.sql.");
        return { ok: false, error: "Não deu pra reiniciar. A demo não está configurada por completo. Avise quem enviou o link." };
      }
      throw new Error(error.message);
    }
    revalidatePath("/", "layout");
    return { ok: true, message: "Demo reiniciada. Tudo voltou ao estado inicial." };
  } catch (err) {
    console.error("resetDemo:", err);
    return { ok: false, error: "Não foi possível reiniciar a demo agora. Tente de novo." };
  }
}

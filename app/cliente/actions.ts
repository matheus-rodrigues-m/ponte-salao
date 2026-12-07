"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getClientInvite } from "@/lib/data/client";
import type { InviteStatus, VisitSource } from "@/lib/db/types";
import {
  CHECKIN_ERRORS,
  checkinErrorFromDb,
  shouldMarkOpened,
  type CheckinErrorCode,
  type CheckinOutcome,
} from "@/lib/rules/customerView";
import { isDailyWordCorrect } from "@/lib/rules/dailyWord";
import { getSupabase } from "@/lib/supabase/server";

/*
 * Server Actions do app do cliente (SPEC.md R13–R18). Não há login na demo: o cliente
 * vem da URL. Por isso toda ação confere que o convite é desse cliente e está visível (R12),
 * e as transições de status são compare-and-set (só mudam a partir do status esperado).
 */

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

const Ids = z.object({ customerId: z.uuid(), inviteId: z.uuid() });

const NOT_FOUND: ActionResult = { ok: false, error: "Não achamos esse convite. Volte ao início e tente de novo." };

async function setInviteStatus(
  customerId: string,
  inviteId: string,
  from: InviteStatus[],
  to: InviteStatus,
): Promise<boolean> {
  const { data, error } = await getSupabase()
    .from("invites")
    .update({ status: to })
    .eq("id", inviteId)
    .eq("customer_id", customerId)
    .in("status", from)
    .select("id");
  if (error) throw new Error(error.message);
  return data.length > 0;
}

/** R13: abrir o convite muda `sent` → `opened`. Chamado pelo navegador ao exibir a tela, nunca no prefetch. */
export async function markInviteOpened(customerId: string, inviteId: string): Promise<void> {
  if (!Ids.safeParse({ customerId, inviteId }).success) return;
  try {
    const invite = await getClientInvite(customerId, inviteId);
    if (!invite || !shouldMarkOpened(invite.status)) return;
    await setInviteStatus(customerId, inviteId, ["sent"], "opened");
    revalidatePath("/restaurante", "layout");
  } catch (err) {
    // Não atrapalha o cliente: o convite continua na tela.
    console.error("markInviteOpened:", err);
  }
}

/** R13: "Salvar benefício" muda para `saved`. */
export async function saveInvite(customerId: string, inviteId: string): Promise<ActionResult> {
  if (!Ids.safeParse({ customerId, inviteId }).success) return NOT_FOUND;
  try {
    const invite = await getClientInvite(customerId, inviteId);
    if (!invite) return NOT_FOUND;
    if (invite.state === "saved") return { ok: true, message: "Benefício salvo." };
    if (invite.state !== "active") return { ok: false, error: "Este convite não está mais disponível." };

    const changed = await setInviteStatus(customerId, inviteId, ["sent", "opened"], "saved");
    if (!changed) return { ok: false, error: "O convite mudou enquanto você olhava. Recarregue a página." };

    revalidatePath("/", "layout");
    return { ok: true, message: "Benefício salvo! Use no check-in, no salão." };
  } catch (err) {
    console.error("saveInvite:", err);
    return { ok: false, error: "Não foi possível salvar agora. Tente de novo em instantes." };
  }
}

/** R13: "Não tenho interesse" muda para `declined`. */
export async function declineInvite(customerId: string, inviteId: string): Promise<ActionResult> {
  if (!Ids.safeParse({ customerId, inviteId }).success) return NOT_FOUND;
  try {
    const invite = await getClientInvite(customerId, inviteId);
    if (!invite) return NOT_FOUND;
    if (invite.state === "declined") return { ok: true };
    if (invite.state !== "active" && invite.state !== "saved") {
      return { ok: false, error: "Este convite não está mais disponível." };
    }

    const changed = await setInviteStatus(customerId, inviteId, ["sent", "opened", "saved"], "declined");
    if (!changed) return { ok: false, error: "O convite mudou enquanto você olhava. Recarregue a página." };

    revalidatePath("/", "layout");
    return { ok: true, message: "Tudo bem. Não vamos mais mostrar este convite." };
  } catch (err) {
    console.error("declineInvite:", err);
    return { ok: false, error: "Não foi possível registrar agora. Tente de novo em instantes." };
  }
}

// ---------------------------------------------------------------------------
// Check-in (R14–R18)
// ---------------------------------------------------------------------------

const CheckinInput = z.object({
  customerId: z.uuid(),
  restaurantId: z.uuid(),
  word: z.string().max(60),
  inviteId: z.uuid().optional(),
});

export type CheckinInput = z.input<typeof CheckinInput>;

export type CheckinResult =
  | { ok: true; outcome: CheckinOutcome }
  | { ok: false; code: CheckinErrorCode; error: string };

function checkinError(code: CheckinErrorCode): CheckinResult {
  return { ok: false, code, error: CHECKIN_ERRORS[code] };
}

type CheckinRow = { source: VisitSource; is_first_visit: boolean; invite_expired: boolean };

export async function checkIn(input: CheckinInput): Promise<CheckinResult> {
  const parsed = CheckinInput.safeParse(input);
  if (!parsed.success) return checkinError("unknown");
  const { customerId, restaurantId, word, inviteId } = parsed.data;

  try {
    const supabase = getSupabase();

    // R14: a palavra do dia é conferida aqui, sem maiúsculas, minúsculas nem acentos.
    const { data: restaurant, error: restaurantError } = await supabase
      .from("restaurants")
      .select("daily_word")
      .eq("id", restaurantId)
      .maybeSingle<{ daily_word: string }>();
    if (restaurantError) throw new Error(restaurantError.message);
    if (!restaurant) return checkinError("unknown");
    if (!isDailyWordCorrect(word, restaurant.daily_word)) return checkinError("wrong_word");

    // R15–R18: visita, benefício e primeira visita numa transação só, no banco.
    const { data, error } = await supabase.rpc("check_in", {
      p_customer_id: customerId,
      p_restaurant_id: restaurantId,
      p_invite_id: inviteId ?? null,
    });
    if (error) {
      if (error.code === "PGRST202") {
        console.error("checkIn: a função check_in não existe. Rode de novo o supabase/schema.sql.");
        return checkinError("unknown");
      }
      const code = checkinErrorFromDb(error.message);
      if (code === "unknown") throw new Error(error.message);
      return checkinError(code);
    }

    const row = data as CheckinRow;
    revalidatePath("/", "layout");
    return {
      ok: true,
      outcome: { source: row.source, isFirstVisit: row.is_first_visit, inviteExpired: row.invite_expired },
    };
  } catch (err) {
    console.error("checkIn:", err);
    return checkinError("unknown");
  }
}

/**
 * Regras do lado do cliente (SPEC.md R12–R18). Funções puras, sem banco:
 * rótulo do perfil na escolha, quais convites o cliente vê, estado do convite
 * e as mensagens do check-in (DESIGN.md §11).
 */

import type { AssignmentGroup, CampaignStatus, InviteStatus, VisitSource } from "@/lib/db/types";

// ---------------------------------------------------------------------------
// Rótulo do perfil (/cliente)
// ---------------------------------------------------------------------------

export type ProfileLabel = "invited" | "control" | "outside" | "old_invite";

export const PROFILE_LABEL_TEXT: Record<ProfileLabel, string> = {
  invited: "Tem convite",
  control: "Grupo de comparação",
  outside: "Fora da campanha",
  old_invite: "Convite antigo",
};

/** Ordem na lista: quem tem convite da campanha atual primeiro; convites de campanhas anteriores no fim. */
export const PROFILE_LABEL_ORDER: readonly ProfileLabel[] = ["invited", "control", "outside", "old_invite"];

/** `isLatest`: a campanha é a enviada mais recentemente (a que o guia da demo acompanha). */
export type AssignmentWithStatus = { group: AssignmentGroup; campaignStatus: CampaignStatus; isLatest: boolean };

/**
 * Só campanhas enviadas contam: antes do envio ninguém recebeu nada,
 * e depois de encerrada a campanha não vale mais. Com mais de uma campanha enviada,
 * "Tem convite" e "Grupo de comparação" valem só para a mais recente; convite de
 * campanha anterior vira "Convite antigo", para não ser usado no lugar do atual.
 */
export function profileLabel(assignments: readonly AssignmentWithStatus[]): ProfileLabel {
  const sent = assignments.filter((a) => a.campaignStatus === "sent");
  const latest = sent.filter((a) => a.isLatest);
  if (latest.some((a) => a.group === "test")) return "invited";
  if (latest.some((a) => a.group === "control")) return "control";
  if (sent.some((a) => a.group === "test")) return "old_invite";
  return "outside";
}

export function sortProfiles<T extends { label: ProfileLabel; nickname: string }>(profiles: readonly T[]): T[] {
  return [...profiles].sort(
    (a, b) =>
      PROFILE_LABEL_ORDER.indexOf(a.label) - PROFILE_LABEL_ORDER.indexOf(b.label) ||
      a.nickname.localeCompare(b.nickname, "pt-BR"),
  );
}

// ---------------------------------------------------------------------------
// Convites visíveis (R12, R13)
// ---------------------------------------------------------------------------

export type InviteForView = {
  customerId: string;
  status: InviteStatus;
  expiresAt: string | null;
  campaignStatus: CampaignStatus;
};

/**
 * R12: o cliente só vê o próprio convite, de campanha enviada, e que já saiu do rascunho.
 * O grupo de comparação não tem linha em `invites`; esta regra é a segunda barreira.
 */
export function isInviteVisible(invite: InviteForView, customerId: string): boolean {
  return invite.customerId === customerId && invite.campaignStatus === "sent" && invite.status !== "pending";
}

export type InviteState = "active" | "saved" | "redeemed" | "expired" | "declined";

/** Estado que a tela mostra. O vencimento é calculado pela data, mesmo antes de o banco marcar `expired`. */
export function inviteState(invite: Pick<InviteForView, "status" | "expiresAt">, now: Date): InviteState {
  if (invite.status === "redeemed") return "redeemed";
  if (invite.status === "declined") return "declined";
  if (invite.status === "expired") return "expired";
  if (invite.expiresAt && new Date(invite.expiresAt).getTime() < now.getTime()) return "expired";
  if (invite.status === "saved") return "saved";
  return "active";
}

/** Entra em "Convites pra você" e no histórico de pedidos: ainda dá pra usar. */
export function isInviteUsable(state: InviteState): boolean {
  return state === "active" || state === "saved";
}

/** Abrir o convite muda `sent` → `opened` (R13). */
export function shouldMarkOpened(status: InviteStatus): boolean {
  return status === "sent";
}

// ---------------------------------------------------------------------------
// Check-in (R14–R18)
// ---------------------------------------------------------------------------

export type CheckinErrorCode =
  | "wrong_word"
  | "invite_already_used"
  | "invite_not_saved"
  | "invite_not_found"
  | "already_checked_in_today"
  | "unknown";

const DB_ERRORS: readonly CheckinErrorCode[] = [
  "invite_already_used",
  "invite_not_saved",
  "invite_not_found",
  "already_checked_in_today",
];

/** Traduz a mensagem de erro da função `check_in` do banco num código conhecido. */
export function checkinErrorFromDb(message: string): CheckinErrorCode {
  return DB_ERRORS.find((code) => message.includes(code)) ?? "unknown";
}

export const CHECKIN_ERRORS: Record<CheckinErrorCode, string> = {
  wrong_word: "A palavra do dia não confere. Peça ao atendente e tente de novo.",
  invite_already_used: "Esse benefício já foi usado. Ele vale uma vez só.",
  invite_not_saved: "Salve o benefício antes de fazer check-in.",
  invite_not_found: "Não achamos esse convite. Volte ao início e tente de novo.",
  already_checked_in_today: "Você já fez check-in aqui hoje.",
  unknown: "Não foi possível fazer o check-in agora. Tente de novo em instantes.",
};

export type CheckinOutcome = { source: VisitSource; isFirstVisit: boolean; inviteExpired: boolean };

export function checkinSuccessMessage(outcome: CheckinOutcome): { title: string; detail: string } {
  if (outcome.source === "invite") {
    return {
      title: "Check-in feito!",
      detail: "Seu benefício já vale nesta visita. Mostre esta tela ao atendente.",
    };
  }
  if (outcome.inviteExpired) {
    return {
      title: "Check-in feito!",
      detail: "Seu convite venceu, então o benefício não vale mais. Mas sua visita foi registrada.",
    };
  }
  return { title: "Check-in feito!", detail: "Sua visita foi registrada. Bom apetite!" };
}

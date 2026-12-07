import { describe, expect, it } from "vitest";
import {
  checkinErrorFromDb,
  checkinSuccessMessage,
  inviteState,
  isInviteUsable,
  isInviteVisible,
  profileLabel,
  shouldMarkOpened,
  sortProfiles,
  type InviteForView,
} from "./customerView";

const NOW = new Date("2026-12-07T15:00:00.000Z");
const FUTURE = "2026-12-30T00:00:00.000Z";
const PAST = "2026-12-01T00:00:00.000Z";

describe("profileLabel", () => {
  it("grupo convidado da campanha enviada mais recente → Tem convite", () => {
    expect(profileLabel([{ group: "test", campaignStatus: "sent", isLatest: true }])).toBe("invited");
  });

  it("grupo de comparação da campanha enviada mais recente → Grupo de comparação", () => {
    expect(profileLabel([{ group: "control", campaignStatus: "sent", isLatest: true }])).toBe("control");
  });

  it("campanha ainda não enviada ou já encerrada não conta", () => {
    expect(profileLabel([{ group: "test", campaignStatus: "ready", isLatest: false }])).toBe("outside");
    expect(profileLabel([{ group: "control", campaignStatus: "draft", isLatest: false }])).toBe("outside");
    expect(profileLabel([{ group: "test", campaignStatus: "closed", isLatest: false }])).toBe("outside");
    expect(profileLabel([])).toBe("outside");
  });

  it("convite vence comparação de outra campanha", () => {
    expect(
      profileLabel([
        { group: "control", campaignStatus: "sent", isLatest: false },
        { group: "test", campaignStatus: "sent", isLatest: true },
      ]),
    ).toBe("invited");
  });

  it("convite de campanha enviada anterior → Convite antigo", () => {
    expect(profileLabel([{ group: "test", campaignStatus: "sent", isLatest: false }])).toBe("old_invite");
  });

  it("comparação na campanha atual vence convite antigo", () => {
    expect(
      profileLabel([
        { group: "test", campaignStatus: "sent", isLatest: false },
        { group: "control", campaignStatus: "sent", isLatest: true },
      ]),
    ).toBe("control");
  });

  it("comparação de campanha anterior não conta → Fora da campanha", () => {
    expect(profileLabel([{ group: "control", campaignStatus: "sent", isLatest: false }])).toBe("outside");
  });
});

describe("sortProfiles", () => {
  it("mostra primeiro quem tem convite, depois comparação, depois o resto, por apelido", () => {
    const sorted = sortProfiles([
      { label: "outside" as const, nickname: "Ana P." },
      { label: "control" as const, nickname: "Bruno A." },
      { label: "invited" as const, nickname: "Carla M." },
      { label: "invited" as const, nickname: "Alice R." },
    ]);
    expect(sorted.map((p) => p.nickname)).toEqual(["Alice R.", "Carla M.", "Bruno A.", "Ana P."]);
  });
});

describe("isInviteVisible (R12)", () => {
  const invite: InviteForView = { customerId: "c1", status: "sent", expiresAt: FUTURE, campaignStatus: "sent" };

  it("o dono vê o convite enviado", () => {
    expect(isInviteVisible(invite, "c1")).toBe(true);
  });

  it("outro cliente nunca vê", () => {
    expect(isInviteVisible(invite, "c2")).toBe(false);
  });

  it("convite em rascunho ou de campanha não enviada fica escondido", () => {
    expect(isInviteVisible({ ...invite, status: "pending" }, "c1")).toBe(false);
    expect(isInviteVisible({ ...invite, campaignStatus: "ready" }, "c1")).toBe(false);
    expect(isInviteVisible({ ...invite, campaignStatus: "closed" }, "c1")).toBe(false);
  });
});

describe("inviteState", () => {
  it("segue o status do banco", () => {
    expect(inviteState({ status: "sent", expiresAt: FUTURE }, NOW)).toBe("active");
    expect(inviteState({ status: "opened", expiresAt: FUTURE }, NOW)).toBe("active");
    expect(inviteState({ status: "saved", expiresAt: FUTURE }, NOW)).toBe("saved");
    expect(inviteState({ status: "redeemed", expiresAt: PAST }, NOW)).toBe("redeemed");
    expect(inviteState({ status: "declined", expiresAt: FUTURE }, NOW)).toBe("declined");
    expect(inviteState({ status: "expired", expiresAt: FUTURE }, NOW)).toBe("expired");
  });

  it("vence pela data, mesmo salvo", () => {
    expect(inviteState({ status: "saved", expiresAt: PAST }, NOW)).toBe("expired");
    expect(inviteState({ status: "sent", expiresAt: PAST }, NOW)).toBe("expired");
  });

  it("só ativo e salvo ainda dão pra usar", () => {
    expect(isInviteUsable("active")).toBe(true);
    expect(isInviteUsable("saved")).toBe(true);
    expect(isInviteUsable("redeemed")).toBe(false);
    expect(isInviteUsable("expired")).toBe(false);
    expect(isInviteUsable("declined")).toBe(false);
  });
});

describe("shouldMarkOpened (R13)", () => {
  it("só sent vira opened", () => {
    expect(shouldMarkOpened("sent")).toBe(true);
    expect(shouldMarkOpened("opened")).toBe(false);
    expect(shouldMarkOpened("saved")).toBe(false);
    expect(shouldMarkOpened("pending")).toBe(false);
  });
});

describe("check-in", () => {
  it("reconhece os erros da função do banco", () => {
    expect(checkinErrorFromDb('P0001: invite_already_used')).toBe("invite_already_used");
    expect(checkinErrorFromDb("already_checked_in_today")).toBe("already_checked_in_today");
    expect(checkinErrorFromDb("invite_not_saved")).toBe("invite_not_saved");
    expect(checkinErrorFromDb("connection reset")).toBe("unknown");
  });

  it("mensagem de sucesso depende da origem", () => {
    expect(checkinSuccessMessage({ source: "invite", isFirstVisit: true, inviteExpired: false }).detail).toMatch(
      /benefício já vale/,
    );
    expect(checkinSuccessMessage({ source: "organic", isFirstVisit: true, inviteExpired: true }).detail).toMatch(
      /venceu/,
    );
    expect(checkinSuccessMessage({ source: "organic", isFirstVisit: false, inviteExpired: false }).detail).toMatch(
      /visita foi registrada/,
    );
  });
});

import { fillInvite } from "@/lib/ai/validateInvite";
import type { AssignmentGroup, Shift } from "@/lib/db/types";

/*
 * Grupos de perfil (R8): prato favorito × turno, só do grupo convidado.
 * A IA escreve um modelo por grupo; cada convite individual preenche os placeholders.
 */

/** Prato usado quando o cliente não tem prato favorito (não acontece no seed). */
export const NO_DISH_LABEL = "prato da casa";

/** Uma atribuição do sorteio com os dados de perfil do cliente. */
export type ProfileRow = {
  customerId: string;
  group: AssignmentGroup;
  nickname: string;
  favoriteItemId: string | null;
  dish: string | null;
  shift: Shift;
};

export type ProfileGroup = {
  key: string;
  itemId: string | null;
  dish: string;
  shift: Shift;
  /** Ordenados por apelido: o primeiro é o exemplo da amostra. */
  customers: { id: string; nickname: string }[];
};

/** Mesmo formato do seed: "item:<id>|shift:jantar". */
export function groupKey(itemId: string | null, shift: Shift): string {
  return `item:${itemId ?? "none"}|shift:${shift}`;
}

export function parseGroupKey(key: string): { itemId: string | null; shift: Shift } | null {
  const match = /^item:([^|]+)\|shift:(almoco|jantar)$/.exec(key);
  if (!match) return null;
  return { itemId: match[1] === "none" ? null : match[1], shift: match[2] as Shift };
}

const byNickname = (a: { nickname: string; id: string }, b: { nickname: string; id: string }) =>
  a.nickname.localeCompare(b.nickname, "pt-BR") || a.id.localeCompare(b.id);

/**
 * Agrupa só quem está no grupo `test` (R12: o grupo de comparação nunca recebe convite).
 * Ordem determinística: do maior grupo para o menor, empate pela chave.
 */
export function groupTestCustomers(rows: ProfileRow[]): ProfileGroup[] {
  const groups = new Map<string, ProfileGroup>();

  for (const row of rows) {
    if (row.group !== "test") continue;
    const key = groupKey(row.favoriteItemId, row.shift);
    let group = groups.get(key);
    if (!group) {
      group = { key, itemId: row.favoriteItemId, dish: row.dish ?? NO_DISH_LABEL, shift: row.shift, customers: [] };
      groups.set(key, group);
    }
    group.customers.push({ id: row.customerId, nickname: row.nickname });
  }

  const result = [...groups.values()];
  for (const group of result) group.customers.sort(byNickname);
  return result.sort((a, b) => b.customers.length - a.customers.length || a.key.localeCompare(b.key));
}

/** Maior apelido do grupo: o pior caso para o limite de 280 caracteres (V6). */
export function longestNickname(group: Pick<ProfileGroup, "customers">): string {
  return group.customers.reduce((longest, c) => (c.nickname.length > longest.length ? c.nickname : longest), "");
}

export type GroupInviteRow = {
  customer_id: string;
  template_id: string;
  title: string;
  body: string;
};

/** Um convite por cliente do grupo, com {apelido} e {beneficio} preenchidos. */
export function buildGroupInvites(
  group: Pick<ProfileGroup, "customers">,
  template: { id: string; title: string; bodyTemplate: string },
  benefitLabel: string,
): GroupInviteRow[] {
  return group.customers.map((c) => ({
    customer_id: c.id,
    template_id: template.id,
    title: template.title,
    body: fillInvite(template.bodyTemplate, { apelido: c.nickname, beneficio: benefitLabel }),
  }));
}

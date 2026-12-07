import "server-only";
import { connection } from "next/server";
import type { AssignmentGroup, BenefitType, CampaignStatus, InviteStatus, MenuItem } from "@/lib/db/types";
import {
  inviteState,
  isInviteVisible,
  profileLabel,
  sortProfiles,
  type InviteState,
  type ProfileLabel,
} from "@/lib/rules/customerView";
import { getSupabase } from "@/lib/supabase/server";

/*
 * Leitura do lado do cliente (SPEC.md §3, rotas /cliente). Toda consulta de convite
 * filtra pelo cliente da URL e passa por isInviteVisible (R12).
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(id: string): boolean {
  return UUID.test(id);
}

function fail(what: string, message: string): never {
  throw new Error(`Não foi possível carregar ${what}: ${message}`);
}

// ---------------------------------------------------------------------------
// Perfis
// ---------------------------------------------------------------------------

export type ClientProfile = {
  id: string;
  nickname: string;
  distanceKm: number;
  favoriteDish: string | null;
  label: ProfileLabel;
};

type CustomerRow = {
  id: string;
  nickname: string;
  distance_km: number | string;
  favorite_item: { name: string } | null;
};

type AssignmentRow = {
  customer_id: string;
  group: AssignmentGroup;
  campaign: { id: string; status: CampaignStatus };
};

const CUSTOMER_COLUMNS = "id, nickname, distance_km, favorite_item:menu_items(name)";

function toProfile(row: CustomerRow, assignments: readonly AssignmentRow[], latestId: string | null): ClientProfile {
  return {
    id: row.id,
    nickname: row.nickname,
    distanceKm: Number(row.distance_km),
    favoriteDish: row.favorite_item?.name ?? null,
    label: profileLabel(
      assignments.map((a) => ({ group: a.group, campaignStatus: a.campaign.status, isLatest: a.campaign.id === latestId })),
    ),
  };
}

function sentAssignments() {
  return getSupabase()
    .from("campaign_assignments")
    .select("customer_id, group, campaign:campaigns!inner(id, status)")
    .eq("campaign.status", "sent");
}

/** Campanha enviada mais recente: só os convites dela contam como "Tem convite". */
function latestSentCampaign() {
  return getSupabase()
    .from("campaigns")
    .select("id")
    .eq("status", "sent")
    .order("sent_at", { ascending: false })
    .limit(1)
    .maybeSingle<{ id: string }>();
}

/** Os 300 perfis fictícios, com quem tem convite primeiro. */
export async function listProfiles(): Promise<ClientProfile[]> {
  await connection();

  const [customers, assignments, latest] = await Promise.all([
    getSupabase().from("customers").select(CUSTOMER_COLUMNS).returns<CustomerRow[]>(),
    sentAssignments().returns<AssignmentRow[]>(),
    latestSentCampaign(),
  ]);
  if (customers.error) fail("os perfis", customers.error.message);
  if (assignments.error) fail("os perfis", assignments.error.message);
  if (latest.error) fail("os perfis", latest.error.message);

  const latestId = latest.data?.id ?? null;
  const byCustomer = new Map<string, AssignmentRow[]>();
  for (const a of assignments.data) {
    byCustomer.set(a.customer_id, [...(byCustomer.get(a.customer_id) ?? []), a]);
  }
  return sortProfiles(customers.data.map((row) => toProfile(row, byCustomer.get(row.id) ?? [], latestId)));
}

/** Um perfil pelo id. `null` se não existir. */
export async function getClientProfile(id: string): Promise<ClientProfile | null> {
  await connection();
  if (!isUuid(id)) return null;

  const [customer, assignments, latest] = await Promise.all([
    getSupabase().from("customers").select(CUSTOMER_COLUMNS).eq("id", id).maybeSingle<CustomerRow>(),
    sentAssignments().eq("customer_id", id).returns<AssignmentRow[]>(),
    latestSentCampaign(),
  ]);
  if (customer.error) fail("o perfil", customer.error.message);
  if (assignments.error) fail("o perfil", assignments.error.message);
  if (latest.error) fail("o perfil", latest.error.message);
  return customer.data ? toProfile(customer.data, assignments.data, latest.data?.id ?? null) : null;
}

// ---------------------------------------------------------------------------
// Convites
// ---------------------------------------------------------------------------

export type ClientRestaurant = { id: string; name: string; cuisine: string; neighborhood: string };

export type ClientInvite = {
  id: string;
  title: string;
  body: string;
  status: InviteStatus;
  state: InviteState;
  expiresAt: string | null;
  benefitType: BenefitType;
  benefitLabel: string;
  restaurant: ClientRestaurant;
};

type InviteRow = {
  id: string;
  customer_id: string;
  title: string;
  body: string;
  status: InviteStatus;
  expires_at: string | null;
  campaign: {
    status: CampaignStatus;
    benefit_type: BenefitType;
    benefit_label: string;
    restaurant: ClientRestaurant;
  };
};

const INVITE_COLUMNS =
  "id, customer_id, title, body, status, expires_at, " +
  "campaign:campaigns!inner(status, benefit_type, benefit_label, restaurant:restaurants(id, name, cuisine, neighborhood))";

function invitesOf(customerId: string) {
  return getSupabase()
    .from("invites")
    .select(INVITE_COLUMNS)
    .eq("customer_id", customerId)
    .eq("campaign.status", "sent")
    .neq("status", "pending");
}

function toClientInvite(row: InviteRow, customerId: string, now: Date): ClientInvite | null {
  const view = {
    customerId: row.customer_id,
    status: row.status,
    expiresAt: row.expires_at,
    campaignStatus: row.campaign.status,
  };
  if (!isInviteVisible(view, customerId)) return null;
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    status: row.status,
    state: inviteState(view, now),
    expiresAt: row.expires_at,
    benefitType: row.campaign.benefit_type,
    benefitLabel: row.campaign.benefit_label,
    restaurant: row.campaign.restaurant,
  };
}

/** Convites do cliente, de campanhas enviadas (R12). O grupo de comparação recebe lista vazia. */
export async function listClientInvites(customerId: string): Promise<ClientInvite[]> {
  await connection();
  if (!isUuid(customerId)) return [];

  const { data, error } = await invitesOf(customerId)
    .order("expires_at", { ascending: true })
    .returns<InviteRow[]>();
  if (error) fail("os convites", error.message);

  const now = new Date();
  return data.flatMap((row) => toClientInvite(row, customerId, now) ?? []);
}

/** Um convite, só se for do cliente e estiver visível (R12). */
export async function getClientInvite(customerId: string, inviteId: string): Promise<ClientInvite | null> {
  await connection();
  if (!isUuid(customerId) || !isUuid(inviteId)) return null;

  const { data, error } = await invitesOf(customerId).eq("id", inviteId).maybeSingle<InviteRow>();
  if (error) fail("o convite", error.message);
  return data ? toClientInvite(data, customerId, new Date()) : null;
}

// ---------------------------------------------------------------------------
// Pedidos de delivery
// ---------------------------------------------------------------------------

export type ClientOrder = {
  id: string;
  orderedAt: string;
  itemName: string;
  priceCents: number;
  restaurant: { id: string; name: string };
};

type OrderRow = {
  id: string;
  ordered_at: string;
  item: { name: string; price_cents: number };
  restaurant: { id: string; name: string };
};

export async function listClientOrders(customerId: string): Promise<ClientOrder[]> {
  await connection();
  if (!isUuid(customerId)) return [];

  const { data, error } = await getSupabase()
    .from("delivery_orders")
    .select("id, ordered_at, item:menu_items(name, price_cents), restaurant:restaurants(id, name)")
    .eq("customer_id", customerId)
    .order("ordered_at", { ascending: false })
    .returns<OrderRow[]>();
  if (error) fail("os pedidos", error.message);

  return data.map((row) => ({
    id: row.id,
    orderedAt: row.ordered_at,
    itemName: row.item.name,
    priceCents: row.item.price_cents,
    restaurant: row.restaurant,
  }));
}

// ---------------------------------------------------------------------------
// Restaurante
// ---------------------------------------------------------------------------

export type ClientRestaurantDetail = ClientRestaurant & { daily_word: string; menu: MenuItem[] };

export async function getClientRestaurant(id: string): Promise<ClientRestaurantDetail | null> {
  await connection();
  if (!isUuid(id)) return null;

  const { data, error } = await getSupabase()
    .from("restaurants")
    .select("id, name, cuisine, neighborhood, daily_word, menu:menu_items(id, restaurant_id, name, category, price_cents)")
    .eq("id", id)
    .maybeSingle<ClientRestaurantDetail>();
  if (error) fail("o restaurante", error.message);
  return data;
}

/** O restaurante da demo (há um só): é o card clicável de "Perto de você". */
export async function getDemoRestaurant(): Promise<ClientRestaurant | null> {
  await connection();
  const { data, error } = await getSupabase()
    .from("restaurants")
    .select("id, name, cuisine, neighborhood")
    .order("created_at", { ascending: true })
    .limit(1)
    .returns<ClientRestaurant[]>();
  if (error) fail("o restaurante", error.message);
  return data[0] ?? null;
}

// ---------------------------------------------------------------------------
// Perfil: visitas
// ---------------------------------------------------------------------------

export type VisitedRestaurant = ClientRestaurant & { visits: number; lastVisitAt: string };

export type ProfileVisits = { total: number; restaurants: VisitedRestaurant[] };

type VisitRow = { visited_at: string; restaurant: ClientRestaurant };

export async function getProfileVisits(customerId: string): Promise<ProfileVisits> {
  await connection();
  if (!isUuid(customerId)) return { total: 0, restaurants: [] };

  const { data, error } = await getSupabase()
    .from("visits")
    .select("visited_at, restaurant:restaurants(id, name, cuisine, neighborhood)")
    .eq("customer_id", customerId)
    .order("visited_at", { ascending: false })
    .returns<VisitRow[]>();
  if (error) fail("as visitas", error.message);

  const byRestaurant = new Map<string, VisitedRestaurant>();
  for (const v of data) {
    const current = byRestaurant.get(v.restaurant.id);
    if (current) current.visits += 1;
    else byRestaurant.set(v.restaurant.id, { ...v.restaurant, visits: 1, lastVisitAt: v.visited_at });
  }
  return { total: data.length, restaurants: [...byRestaurant.values()] };
}

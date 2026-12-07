/**
 * Dados sintéticos da demo (SPEC.md §8 e §7). Função pura e determinística:
 * mesma semente, mesmos dados. Quem grava no banco é scripts/seed.ts.
 * Nenhum nome real de pessoa ou restaurante.
 */

import type {
  Campaign,
  CampaignAssignment,
  Customer,
  DeliveryOrder,
  Invite,
  InviteStatus,
  InviteTemplate,
  MenuCategory,
  MenuItem,
  Restaurant,
  Shift,
  Visit,
} from "@/lib/db/types";
import { mulberry32, pick, randomInt, shuffle, weightedPick, type Rng } from "@/lib/random";
import { seedId } from "./ids";

export const SEED = 20261207;
/** Data de referência fixa (12:00 em Brasília). Os "últimos 60 dias" contam a partir dela. */
export const SEED_REFERENCE_DATE = "2026-12-07T15:00:00.000Z";

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const MINUTE = 60 * 1000;
/** Brasília = UTC−3. */
const UTC_OFFSET_HOURS = 3;
/** Meia-noite (Brasília) do dia de referência, em ms UTC. */
const REF_DAY_START = Date.UTC(2026, 11, 7, UTC_OFFSET_HOURS);

const CUSTOMER_COUNT = 300;
const DINNER_COUNT = 165; // 55%
const VISITED_BEFORE_COUNT = 26; // + 19 visitas da campanha anterior = 45 (15%)

const PREVIOUS_CAMPAIGN = {
  eligible: 120,
  controlRatio: 0.2,
  randomSeed: 1207,
  sentDaysBeforeRef: 50,
  validDays: 30,
  minOrdersPerMonth: 1,
  testFirstVisits: 17, // ≈ 18% de 96
  controlFirstVisits: 2, // ≈ 7% de 24
  funnel: { saved: 18, opened: 25, declined: 6 }, // o resto fica "sent"
};

export type SeedCampaign = Campaign & { created_at: string };

export type SeedData = {
  restaurant: Restaurant;
  menuItems: MenuItem[];
  customers: Customer[];
  deliveryOrders: DeliveryOrder[];
  campaign: SeedCampaign;
  assignments: CampaignAssignment[];
  templates: InviteTemplate[];
  invites: Invite[];
  visits: Visit[];
};

const MENU: { name: string; category: MenuCategory; price_cents: number; favoriteWeight: number }[] = [
  { name: "Lasanha à bolonhesa", category: "principal", price_cents: 6200, favoriteWeight: 40 },
  { name: "Nhoque ao sugo", category: "principal", price_cents: 5400, favoriteWeight: 30 },
  { name: "Espaguete à carbonara", category: "principal", price_cents: 5800, favoriteWeight: 18 },
  { name: "Risoto de cogumelos", category: "principal", price_cents: 6900, favoriteWeight: 5 },
  { name: "Pizza margherita", category: "principal", price_cents: 6400, favoriteWeight: 4 },
  { name: "Filé à parmegiana", category: "principal", price_cents: 8900, favoriteWeight: 3 },
  { name: "Bruschetta de tomate", category: "entrada", price_cents: 2800, favoriteWeight: 0 },
  { name: "Burrata com pesto", category: "entrada", price_cents: 4600, favoriteWeight: 0 },
  { name: "Tiramisù", category: "sobremesa", price_cents: 2600, favoriteWeight: 0 },
  { name: "Panna cotta", category: "sobremesa", price_cents: 2400, favoriteWeight: 0 },
  { name: "Limonada siciliana", category: "bebida", price_cents: 1800, favoriteWeight: 0 },
  { name: "Soda italiana", category: "bebida", price_cents: 1900, favoriteWeight: 0 },
];

const FIRST_NAMES = [
  "Ana", "Bruno", "Carla", "Daniel", "Eduarda", "Felipe", "Gabriela", "Heitor", "Isabela", "João",
  "Juliana", "Lucas", "Mariana", "Nicolas", "Olívia", "Pedro", "Rafaela", "Samuel", "Tatiana", "Vinícius",
  "Beatriz", "Caio", "Débora", "Enzo", "Fernanda", "Gustavo", "Helena", "Igor", "Larissa", "Mateus",
  "Natália", "Otávio", "Patrícia", "Renato", "Sofia", "Thiago", "Valentina", "Yasmin", "Alice", "Bernardo",
  "Camila", "Diego", "Elisa", "Fábio", "Giovana", "Henrique", "Laura", "Murilo", "Paula", "Rodrigo",
];
const INITIALS = "ABCDFGHLMNOPRSTV".split("");

/** Instante em ms: `daysFromRef` dias a partir da meia-noite do dia de referência, no horário local dado. */
function localTime(daysFromRef: number, hour: number, minute: number): number {
  return REF_DAY_START + daysFromRef * DAY + hour * HOUR + minute * MINUTE;
}

function shiftTime(rng: Rng, shift: Shift, daysFromRef: number): number {
  const hour = shift === "almoco" ? randomInt(rng, 11, 13) : randomInt(rng, 19, 21);
  return localTime(daysFromRef, hour, randomInt(rng, 0, 59));
}

const iso = (ms: number) => new Date(ms).toISOString();

function roundKm(km: number) {
  return Math.round(km * 10) / 10;
}

function lowerFirst(text: string) {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

function templateFor(shift: Shift, dish: string, restaurantName: string) {
  if (shift === "jantar") {
    return {
      title: "Seu jantar à mesa na Nonna Lia",
      body:
        `{apelido}, vem jantar no salão da ${restaurantName}! ${dish} sai da cozinha direto pra sua mesa, ` +
        `com clima de casa de nonna. Na sua primeira visita: {beneficio}.`,
    };
  }
  return {
    title: "Um almoço sem pressa na Nonna Lia",
    body:
      `{apelido}, que tal um almoço sem pressa no salão da ${restaurantName}? Peça ${lowerFirst(dish)} ` +
      `direto da cozinha pra mesa e aproveite {beneficio} na sua primeira visita.`,
  };
}

export function buildSeed(): SeedData {
  const rng = mulberry32(SEED);

  // Restaurante ---------------------------------------------------------------
  const restaurant: Restaurant = {
    id: seedId("restaurant"),
    name: "Cantina Nonna Lia",
    cuisine: "Italiana",
    neighborhood: "Vila Aurora",
    daily_word: "Manjericão",
    daily_word_date: "2026-12-07",
  };

  // Cardápio ------------------------------------------------------------------
  const menuItems: MenuItem[] = MENU.map((m, i) => ({
    id: seedId(`menu:${i}`),
    restaurant_id: restaurant.id,
    name: m.name,
    category: m.category,
    price_cents: m.price_cents,
  }));
  const mains = menuItems.filter((m) => m.category === "principal");
  const favoriteOptions = MENU.map((m, i) => ({ value: menuItems[i], weight: m.favoriteWeight }));

  // Clientes ------------------------------------------------------------------
  const dinnerIndexes = new Set(shuffle(rng, [...Array(CUSTOMER_COUNT).keys()]).slice(0, DINNER_COUNT));
  const usedNicknames = new Set<string>();

  const customers: Customer[] = Array.from({ length: CUSTOMER_COUNT }, (_, i) => {
    let nickname: string;
    do {
      nickname = `${pick(rng, FIRST_NAMES)} ${pick(rng, INITIALS)}.`;
    } while (usedNicknames.has(nickname));
    usedNicknames.add(nickname);

    // Distância: ~85% entre 0,3 e 3 km (pico perto de 1,5 km), cauda até 8 km.
    const distance =
      rng() < 0.85 ? 0.3 + 2.7 * ((rng() + rng()) / 2) : 3.1 + 4.9 * rng();

    // Pedidos em 12 meses: maioria entre 6 e 36.
    const bucket = rng();
    const orders =
      bucket < 0.12 ? randomInt(rng, 2, 5) : bucket < 0.86 ? randomInt(rng, 6, 36) : randomInt(rng, 37, 96);

    return {
      id: seedId(`customer:${i}`),
      nickname,
      distance_km: roundKm(distance),
      orders_12m: orders,
      favorite_item_id: weightedPick(rng, favoriteOptions).id,
      usual_shift: dinnerIndexes.has(i) ? "jantar" : "almoco",
      has_visited_salon: false, // definido abaixo, a partir das visitas
      is_seed: true,
    };
  });

  // Pedidos de delivery: os min(3, orders_12m) mais recentes, nos últimos 60 dias.
  const deliveryOrders: DeliveryOrder[] = customers.flatMap((c, i) => {
    const n = Math.min(3, c.orders_12m);
    const days = shuffle(rng, Array.from({ length: 59 }, (_, d) => d + 1)).slice(0, n).sort((a, b) => a - b);
    return days.map((daysAgo, k) => ({
      id: seedId(`order:${i}:${k}`),
      customer_id: c.id,
      restaurant_id: restaurant.id,
      item_id: rng() < 0.7 ? c.favorite_item_id! : pick(rng, mains).id,
      ordered_at: iso(shiftTime(rng, c.usual_shift, -daysAgo)),
    }));
  });

  // Visitas antigas (antes da campanha anterior) ------------------------------
  const visits: Visit[] = [];
  const visitedBefore = shuffle(rng, customers).slice(0, VISITED_BEFORE_COUNT);
  visitedBefore.forEach((c, i) => {
    visits.push({
      id: seedId(`visit:before:${i}`),
      customer_id: c.id,
      restaurant_id: restaurant.id,
      invite_id: null,
      source: "organic",
      is_first_visit: true,
      visited_at: iso(shiftTime(rng, c.usual_shift, -randomInt(rng, 90, 330))),
      is_simulated: true,
    });
  });
  const visitedBeforeIds = new Set(visitedBefore.map((c) => c.id));

  // Campanha anterior ---------------------------------------------------------
  const pc = PREVIOUS_CAMPAIGN;
  const sentAt = localTime(-pc.sentDaysBeforeRef, 10, 0);
  const expiresAt = sentAt + pc.validDays * DAY;

  const eligible = customers
    .map((c, index) => ({ c, index }))
    .filter(({ c }) => !visitedBeforeIds.has(c.id) && c.orders_12m / 12 >= pc.minOrdersPerMonth)
    .sort((a, b) => a.c.distance_km - b.c.distance_km || a.index - b.index)
    .slice(0, pc.eligible)
    .map(({ c }) => c);
  if (eligible.length < pc.eligible) {
    throw new Error(`Seed: só ${eligible.length} elegíveis para a campanha anterior (precisa de ${pc.eligible}).`);
  }

  const campaign: SeedCampaign = {
    id: seedId("campaign:previous"),
    created_at: iso(sentAt - DAY),
    restaurant_id: restaurant.id,
    name: "Primeira visita ao salão · outubro",
    status: "closed",
    filters: {
      maxDistanceKm: eligible[eligible.length - 1].distance_km,
      minOrdersPerMonth: pc.minOrdersPerMonth,
      shift: "any",
    },
    benefit_type: "leve2pague1",
    benefit_detail: {},
    benefit_label: "Leve 2, pague 1",
    cost_per_redemption_cents: 2200,
    valid_days: pc.validDays,
    control_ratio: pc.controlRatio,
    random_seed: pc.randomSeed,
    sent_at: iso(sentAt),
    is_seed: true,
  };

  // Sorteio 80/20 com a semente da campanha (R5).
  const drawn = shuffle(mulberry32(pc.randomSeed), eligible);
  const controlCount = Math.round(eligible.length * pc.controlRatio);
  const testCustomers = drawn.slice(0, drawn.length - controlCount);
  const controlCustomers = drawn.slice(drawn.length - controlCount);

  const assignments: CampaignAssignment[] = [
    ...testCustomers.map((c) => ({ c, group: "test" as const })),
    ...controlCustomers.map((c) => ({ c, group: "control" as const })),
  ].map(({ c, group }) => ({
    id: seedId(`assignment:${c.id}`),
    campaign_id: campaign.id,
    customer_id: c.id,
    group,
  }));

  // Modelos: um por grupo de perfil (prato favorito × turno) do grupo convidado.
  const templatesByKey = new Map<string, InviteTemplate>();
  for (const c of testCustomers) {
    const key = `item:${c.favorite_item_id}|shift:${c.usual_shift}`;
    if (templatesByKey.has(key)) continue;
    const dish = menuItems.find((m) => m.id === c.favorite_item_id)!.name;
    const { title, body } = templateFor(c.usual_shift, dish, restaurant.name);
    templatesByKey.set(key, {
      id: seedId(`template:${key}`),
      campaign_id: campaign.id,
      group_key: key,
      title,
      body_template: body,
      source: "ai",
      validation: { v1: true, v2: true, v3: true, v4: true, v5: true, v6: true },
    });
  }
  const templates = [...templatesByKey.values()];

  // Convites e funil: o status é o ponto mais avançado a que cada convite chegou.
  const funnelOrder = shuffle(rng, testCustomers);
  const statusOf = new Map<string, InviteStatus>();
  let cursor = 0;
  const assign = (status: InviteStatus, n: number) => {
    for (const c of funnelOrder.slice(cursor, cursor + n)) statusOf.set(c.id, status);
    cursor += n;
  };
  assign("redeemed", pc.testFirstVisits);
  assign("saved", pc.funnel.saved);
  assign("opened", pc.funnel.opened);
  assign("declined", pc.funnel.declined);
  assign("sent", funnelOrder.length - cursor);

  const invites: Invite[] = [];
  testCustomers.forEach((c) => {
    const template = templatesByKey.get(`item:${c.favorite_item_id}|shift:${c.usual_shift}`)!;
    const status = statusOf.get(c.id)!;
    const invite: Invite = {
      id: seedId(`invite:${c.id}`),
      campaign_id: campaign.id,
      customer_id: c.id,
      template_id: template.id,
      title: template.title,
      body: template.body_template
        .replace("{apelido}", c.nickname)
        .replace("{beneficio}", campaign.benefit_label),
      status,
      expires_at: iso(expiresAt),
      redeemed_at: null,
    };

    if (status === "redeemed") {
      const visitedAt = iso(shiftTime(rng, c.usual_shift, -pc.sentDaysBeforeRef + randomInt(rng, 1, 28)));
      invite.redeemed_at = visitedAt;
      visits.push({
        id: seedId(`visit:invite:${c.id}`),
        customer_id: c.id,
        restaurant_id: restaurant.id,
        invite_id: invite.id,
        source: "invite",
        is_first_visit: true,
        visited_at: visitedAt,
        is_simulated: true,
      });
    }
    invites.push(invite);
  });

  // Primeiras visitas do grupo de comparação, por conta própria.
  shuffle(rng, controlCustomers)
    .slice(0, pc.controlFirstVisits)
    .forEach((c) => {
      visits.push({
        id: seedId(`visit:control:${c.id}`),
        customer_id: c.id,
        restaurant_id: restaurant.id,
        invite_id: null,
        source: "organic",
        is_first_visit: true,
        visited_at: iso(shiftTime(rng, c.usual_shift, -pc.sentDaysBeforeRef + randomInt(rng, 1, 28))),
        is_simulated: true,
      });
    });

  // has_visited_salon coerente com as visitas.
  const visitors = new Set(visits.map((v) => v.customer_id));
  for (const c of customers) c.has_visited_salon = visitors.has(c.id);

  return {
    restaurant,
    menuItems,
    customers,
    deliveryOrders,
    campaign,
    assignments,
    templates,
    invites,
    visits,
  };
}

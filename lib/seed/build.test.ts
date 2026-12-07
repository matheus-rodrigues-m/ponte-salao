import { describe, expect, it } from "vitest";
import { buildSeed, SEED_REFERENCE_DATE } from "./build";
import { seedId } from "./ids";

const seed = buildSeed();
const DAY = 24 * 60 * 60 * 1000;
const ref = new Date(SEED_REFERENCE_DATE).getTime();

function count<T>(items: T[], predicate: (item: T) => boolean) {
  return items.filter(predicate).length;
}

describe("seedId", () => {
  it("gera UUID válido e estável", () => {
    expect(seedId("x")).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(seedId("x")).toBe(seedId("x"));
    expect(seedId("x")).not.toBe(seedId("y"));
  });
});

describe("buildSeed: determinismo", () => {
  it("gera exatamente os mesmos dados em toda execução", () => {
    expect(buildSeed()).toEqual(seed);
  });

  it("não repete ids", () => {
    const ids = [
      seed.restaurant.id,
      ...seed.menuItems.map((r) => r.id),
      ...seed.customers.map((r) => r.id),
      ...seed.deliveryOrders.map((r) => r.id),
      seed.campaign.id,
      ...seed.assignments.map((r) => r.id),
      ...seed.templates.map((r) => r.id),
      ...seed.invites.map((r) => r.id),
      ...seed.visits.map((r) => r.id),
    ];
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("buildSeed: restaurante e cardápio (SPEC §8)", () => {
  it("cria o restaurante fictício", () => {
    expect(seed.restaurant).toMatchObject({
      name: "Cantina Nonna Lia",
      neighborhood: "Vila Aurora",
    });
    expect(seed.restaurant.daily_word.length).toBeGreaterThan(0);
  });

  it("tem 12 itens: 6 principais, 2 entradas, 2 sobremesas e 2 bebidas, de R$ 18 a R$ 89", () => {
    const items = seed.menuItems;
    expect(items).toHaveLength(12);
    expect(count(items, (i) => i.category === "principal")).toBe(6);
    expect(count(items, (i) => i.category === "entrada")).toBe(2);
    expect(count(items, (i) => i.category === "sobremesa")).toBe(2);
    expect(count(items, (i) => i.category === "bebida")).toBe(2);
    const prices = items.map((i) => i.price_cents);
    expect(Math.min(...prices)).toBe(1800);
    expect(Math.max(...prices)).toBe(8900);
  });
});

describe("buildSeed: clientes (SPEC §8)", () => {
  const customers = seed.customers;

  it("cria 300 clientes de seed com apelidos únicos no formato 'Nome X.'", () => {
    expect(customers).toHaveLength(300);
    expect(customers.every((c) => c.is_seed)).toBe(true);
    expect(new Set(customers.map((c) => c.nickname)).size).toBe(300);
    for (const c of customers) expect(c.nickname).toMatch(/^\p{Lu}\p{Ll}+ \p{Lu}\.$/u);
  });

  it("concentra a distância entre 0,3 e 3 km, com cauda até 8 km", () => {
    const d = customers.map((c) => c.distance_km);
    expect(Math.min(...d)).toBeGreaterThanOrEqual(0.3);
    expect(Math.max(...d)).toBeLessThanOrEqual(8);
    const near = count(customers, (c) => c.distance_km <= 3) / 300;
    expect(near).toBeGreaterThan(0.75);
    expect(near).toBeLessThan(0.95);
    for (const c of customers) expect(Number.isInteger(Math.round(c.distance_km * 10))).toBe(true);
  });

  it("tem pedidos em 12 meses entre 2 e 96, a maioria entre 6 e 36", () => {
    const o = customers.map((c) => c.orders_12m);
    expect(Math.min(...o)).toBeGreaterThanOrEqual(2);
    expect(Math.max(...o)).toBeLessThanOrEqual(96);
    expect(count(customers, (c) => c.orders_12m >= 6 && c.orders_12m <= 36) / 300).toBeGreaterThan(0.6);
  });

  it("tem prato favorito só entre os principais, com 2 ou 3 dominantes", () => {
    const mains = new Set(seed.menuItems.filter((i) => i.category === "principal").map((i) => i.id));
    expect(customers.every((c) => c.favorite_item_id && mains.has(c.favorite_item_id))).toBe(true);
    const freq = new Map<string, number>();
    for (const c of customers) freq.set(c.favorite_item_id!, (freq.get(c.favorite_item_id!) ?? 0) + 1);
    const top3 = [...freq.values()].sort((a, b) => b - a).slice(0, 3).reduce((s, n) => s + n, 0);
    expect(top3 / 300).toBeGreaterThan(0.75);
  });

  it("divide o turno em 55% jantar e 45% almoço", () => {
    expect(count(customers, (c) => c.usual_shift === "jantar")).toBe(165);
    expect(count(customers, (c) => c.usual_shift === "almoco")).toBe(135);
  });

  it("tem 15% de clientes que já visitaram o salão", () => {
    expect(count(customers, (c) => c.has_visited_salon)).toBe(45);
  });
});

describe("buildSeed: pedidos (SPEC §8)", () => {
  it("guarda até 3 pedidos por cliente, todos nos últimos 60 dias", () => {
    const byCustomer = new Map<string, number>();
    for (const o of seed.deliveryOrders) {
      byCustomer.set(o.customer_id, (byCustomer.get(o.customer_id) ?? 0) + 1);
      const t = new Date(o.ordered_at).getTime();
      expect(t).toBeLessThanOrEqual(ref);
      expect(t).toBeGreaterThanOrEqual(ref - 60 * DAY);
      expect(o.restaurant_id).toBe(seed.restaurant.id);
    }
    expect(byCustomer.size).toBe(300);
    for (const c of seed.customers) {
      expect(byCustomer.get(c.id)).toBe(Math.min(3, c.orders_12m));
    }
  });
});

describe("buildSeed: campanha anterior (SPEC §7)", () => {
  const { campaign, assignments, invites, visits } = seed;
  const test = assignments.filter((a) => a.group === "test");
  const control = assignments.filter((a) => a.group === "control");

  it("é uma campanha de seed encerrada, com 20% de comparação", () => {
    expect(campaign).toMatchObject({ status: "closed", is_seed: true, control_ratio: 0.2, valid_days: 30 });
    expect(campaign.sent_at).not.toBeNull();
    expect(new Date(campaign.sent_at!).getTime() + 30 * DAY).toBeLessThan(ref);
  });

  it("tem 120 elegíveis: 96 convidados e 24 na comparação", () => {
    expect(assignments).toHaveLength(120);
    expect(test).toHaveLength(96);
    expect(control).toHaveLength(24);
  });

  it("só sorteia quem nunca tinha visitado o salão antes da campanha", () => {
    const visitedBefore = new Set(
      visits.filter((v) => new Date(v.visited_at) < new Date(campaign.sent_at!)).map((v) => v.customer_id),
    );
    expect(assignments.some((a) => visitedBefore.has(a.customer_id))).toBe(false);
  });

  it("cria convites só para o grupo convidado (R12)", () => {
    const testIds = new Set(test.map((a) => a.customer_id));
    expect(invites).toHaveLength(96);
    expect(invites.every((i) => testIds.has(i.customer_id))).toBe(true);
  });

  it("distribui o funil do convite", () => {
    expect(count(invites, (i) => i.status === "redeemed")).toBe(17);
    expect(count(invites, (i) => i.status === "saved")).toBe(18);
    expect(count(invites, (i) => i.status === "opened")).toBe(25);
    expect(count(invites, (i) => i.status === "declined")).toBe(6);
    expect(count(invites, (i) => i.status === "sent")).toBe(30);
  });

  it("simula cerca de 18% de primeira visita nos convidados e 7% na comparação, dentro de 30 dias", () => {
    const sent = new Date(campaign.sent_at!).getTime();
    const inWindow = visits.filter((v) => {
      const t = new Date(v.visited_at).getTime();
      return v.is_first_visit && t >= sent && t <= sent + 30 * DAY;
    });
    const testIds = new Set(test.map((a) => a.customer_id));
    const controlIds = new Set(control.map((a) => a.customer_id));
    const testVisits = inWindow.filter((v) => testIds.has(v.customer_id));
    const controlVisits = inWindow.filter((v) => controlIds.has(v.customer_id));
    expect(testVisits).toHaveLength(17);
    expect(controlVisits).toHaveLength(2);
    expect(testVisits.every((v) => v.source === "invite" && v.invite_id)).toBe(true);
    expect(controlVisits.every((v) => v.source === "organic" && v.invite_id === null)).toBe(true);
  });

  it("marca todas as visitas como simuladas e liga cada convite usado à sua visita", () => {
    expect(visits.every((v) => v.is_simulated)).toBe(true);
    const redeemed = invites.filter((i) => i.status === "redeemed");
    for (const inv of redeemed) {
      const visit = visits.find((v) => v.invite_id === inv.id);
      expect(visit).toBeDefined();
      expect(inv.redeemed_at).toBe(visit!.visited_at);
    }
  });

  it("mantém has_visited_salon coerente com as visitas", () => {
    const visitors = new Set(visits.map((v) => v.customer_id));
    for (const c of seed.customers) expect(c.has_visited_salon).toBe(visitors.has(c.id));
    // Uma única primeira visita por cliente.
    expect(count(visits, (v) => v.is_first_visit)).toBe(visitors.size);
  });
});

describe("buildSeed: modelos de convite", () => {
  const { templates, invites, campaign, restaurant } = seed;
  const tracking = ["vimos que", "notamos", "toda sexta", "todo sábado", "sempre pede", "rastre", "seus dados", "histórico"];

  it("tem um modelo por grupo de perfil, com origem IA", () => {
    expect(templates.length).toBeGreaterThan(0);
    expect(templates.length).toBeLessThanOrEqual(12);
    expect(new Set(templates.map((t) => t.group_key)).size).toBe(templates.length);
    for (const t of templates) {
      expect(t.source).toBe("ai");
      expect(t.group_key).toMatch(/^item:[0-9a-f-]{36}\|shift:(almoco|jantar)$/);
    }
  });

  it("respeita as regras de texto V2 a V6", () => {
    for (const t of templates) {
      const itemId = t.group_key.split("|")[0].replace("item:", "");
      const dish = seed.menuItems.find((i) => i.id === itemId)!.name.toLowerCase();
      expect(t.title.length).toBeLessThanOrEqual(60);
      expect(t.body_template.length).toBeLessThanOrEqual(240);
      expect(t.body_template.split("{apelido}")).toHaveLength(2);
      expect(t.body_template.split("{beneficio}")).toHaveLength(2);
      expect(t.body_template.toLowerCase()).toContain(dish);
      expect(t.body_template).toContain(restaurant.name);
      expect(t.body_template).not.toMatch(/R\$|%|\d/);
      for (const term of tracking) expect(t.body_template.toLowerCase()).not.toContain(term);
    }
  });

  it("monta cada convite preenchendo os placeholders, com no máximo 280 caracteres", () => {
    for (const inv of invites) {
      expect(inv.body).not.toMatch(/\{(apelido|beneficio)\}/);
      expect(inv.body).toContain(campaign.benefit_label);
      expect(inv.body.length).toBeLessThanOrEqual(280);
      const nickname = seed.customers.find((c) => c.id === inv.customer_id)!.nickname;
      expect(inv.body).toContain(nickname);
    }
  });
});

import { describe, expect, it } from "vitest";
import {
  buildGroupInvites,
  groupKey,
  groupTestCustomers,
  longestNickname,
  NO_DISH_LABEL,
  parseGroupKey,
  type ProfileRow,
} from "./profileGroups";

function row(overrides: Partial<ProfileRow> & { customerId: string }): ProfileRow {
  return {
    group: "test",
    nickname: `Cliente ${overrides.customerId}`,
    favoriteItemId: "lasanha",
    dish: "Lasanha à bolonhesa",
    shift: "jantar",
    ...overrides,
  };
}

describe("groupKey / parseGroupKey", () => {
  it("usa o formato do seed e volta ao original", () => {
    expect(groupKey("abc", "jantar")).toBe("item:abc|shift:jantar");
    expect(parseGroupKey("item:abc|shift:jantar")).toEqual({ itemId: "abc", shift: "jantar" });
    expect(parseGroupKey(groupKey(null, "almoco"))).toEqual({ itemId: null, shift: "almoco" });
    expect(parseGroupKey("qualquer coisa")).toBeNull();
  });
});

describe("groupTestCustomers (R8, R12)", () => {
  const rows: ProfileRow[] = [
    row({ customerId: "1", nickname: "Bruno S." }),
    row({ customerId: "2", nickname: "Ana P." }),
    row({ customerId: "3", shift: "almoco" }),
    row({ customerId: "4", favoriteItemId: "nhoque", dish: "Nhoque ao sugo" }),
    row({ customerId: "5", group: "control", nickname: "Zeca C." }),
    row({ customerId: "6", group: "control", favoriteItemId: "risoto", dish: "Risoto de cogumelos" }),
  ];

  it("nunca inclui o grupo de comparação", () => {
    const groups = groupTestCustomers(rows);
    const ids = groups.flatMap((g) => g.customers.map((c) => c.id));
    expect(ids).not.toContain("5");
    expect(ids).not.toContain("6");
    expect(groups.map((g) => g.key)).not.toContain("item:risoto|shift:jantar");
  });

  it("agrupa por prato × turno, do maior grupo para o menor", () => {
    const groups = groupTestCustomers(rows);
    expect(groups.map((g) => [g.key, g.customers.length])).toEqual([
      ["item:lasanha|shift:jantar", 2],
      ["item:lasanha|shift:almoco", 1],
      ["item:nhoque|shift:jantar", 1],
    ]);
  });

  it("ordena os clientes pelo apelido e dá o mesmo resultado com outra ordem de entrada", () => {
    const groups = groupTestCustomers(rows);
    expect(groups[0].customers.map((c) => c.nickname)).toEqual(["Ana P.", "Bruno S."]);
    expect(groupTestCustomers([...rows].reverse())).toEqual(groups);
  });

  it("usa um prato genérico quando falta o favorito", () => {
    const [group] = groupTestCustomers([row({ customerId: "1", favoriteItemId: null, dish: null })]);
    expect(group.key).toBe("item:none|shift:jantar");
    expect(group.dish).toBe(NO_DISH_LABEL);
  });
});

describe("longestNickname", () => {
  it("pega o maior apelido", () => {
    expect(longestNickname({ customers: [{ id: "1", nickname: "Ana P." }, { id: "2", nickname: "Gabriela M." }] })).toBe(
      "Gabriela M.",
    );
  });
});

describe("buildGroupInvites", () => {
  it("preenche apelido e benefício para cada cliente do grupo", () => {
    const invites = buildGroupInvites(
      { customers: [{ id: "c1", nickname: "Ana P." }] },
      { id: "t1", title: "Vem pro salão", bodyTemplate: "{apelido}, aproveite {beneficio}." },
      "Leve 2, pague 1",
    );
    expect(invites).toEqual([
      { customer_id: "c1", template_id: "t1", title: "Vem pro salão", body: "Ana P., aproveite Leve 2, pague 1." },
    ]);
  });
});

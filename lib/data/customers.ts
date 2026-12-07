import "server-only";
import { connection } from "next/server";
import type { Shift } from "@/lib/db/types";
import { getSupabase } from "@/lib/supabase/server";

/** Cliente pronto para a tabela do painel. */
export type CustomerListItem = {
  id: string;
  nickname: string;
  distanceKm: number;
  orders12m: number;
  favoriteItemName: string | null;
  usualShift: Shift;
  hasVisitedSalon: boolean;
};

type CustomerQueryRow = {
  id: string;
  nickname: string;
  distance_km: number | string;
  orders_12m: number;
  usual_shift: Shift;
  has_visited_salon: boolean;
  favorite_item: { name: string } | null;
};

export async function listCustomers(): Promise<CustomerListItem[]> {
  // Dado sempre fresco: espera a requisição antes de consultar (cacheComponents).
  await connection();

  const { data, error } = await getSupabase()
    .from("customers")
    .select("id, nickname, distance_km, orders_12m, usual_shift, has_visited_salon, favorite_item:menu_items(name)")
    .order("distance_km", { ascending: true })
    .order("nickname", { ascending: true })
    .returns<CustomerQueryRow[]>();

  if (error) throw new Error(`Não foi possível carregar os clientes: ${error.message}`);

  return data.map((row) => ({
    id: row.id,
    nickname: row.nickname,
    distanceKm: Number(row.distance_km),
    orders12m: row.orders_12m,
    favoriteItemName: row.favorite_item?.name ?? null,
    usualShift: row.usual_shift,
    hasVisitedSalon: row.has_visited_salon,
  }));
}

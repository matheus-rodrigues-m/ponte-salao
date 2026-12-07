import "server-only";
import { connection } from "next/server";
import type { MenuItem, Restaurant } from "@/lib/db/types";
import { getSupabase } from "@/lib/supabase/server";

export type RestaurantWithMenu = Restaurant & { menu: MenuItem[] };

/** O restaurante da demo (há um só), com o cardápio. `null` se o seed não rodou. */
export async function getRestaurant(): Promise<RestaurantWithMenu | null> {
  await connection();

  const { data, error } = await getSupabase()
    .from("restaurants")
    .select("id, name, cuisine, neighborhood, daily_word, daily_word_date, menu:menu_items(id, restaurant_id, name, category, price_cents)")
    .order("created_at", { ascending: true })
    .limit(1)
    .returns<RestaurantWithMenu[]>();

  if (error) throw new Error(`Não foi possível carregar o restaurante: ${error.message}`);
  return data[0] ?? null;
}

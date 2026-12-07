/**
 * Grava os dados de demonstração no Supabase (SPEC.md §8).
 * Rodar com: npx tsx --env-file=.env.local scripts/seed.ts
 *
 * Idempotente: ids determinísticos + upsert. Não apaga campanhas, convites nem
 * visitas criados na demo ao vivo; só substitui o que pertence ao seed.
 * Não importa lib/supabase/server.ts porque "server-only" não roda fora do Next.
 */

import { createClient } from "@supabase/supabase-js";
import { buildSeed } from "../lib/seed/build";

const NIL_UUID = "00000000-0000-0000-0000-000000000000";
const BATCH = 500;

const url = process.env.SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
if (!url || !secretKey) {
  console.error("Faltam SUPABASE_URL e/ou SUPABASE_SECRET_KEY. Rode com --env-file=.env.local.");
  process.exit(1);
}

const supabase = createClient(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

function check(step: string, error: { message: string; code?: string } | null) {
  if (!error) return;
  const hint =
    error.code === "PGRST205" ? " → Rode antes o supabase/schema.sql no SQL Editor do Supabase." : "";
  throw new Error(`${step}: ${error.message}${hint}`);
}

async function upsert(table: string, rows: object[]) {
  for (let i = 0; i < rows.length; i += BATCH) {
    const { error } = await supabase.from(table).upsert(rows.slice(i, i + BATCH), { onConflict: "id" });
    check(`upsert ${table}`, error);
  }
}

async function insert(table: string, rows: object[]) {
  for (let i = 0; i < rows.length; i += BATCH) {
    const { error } = await supabase.from(table).insert(rows.slice(i, i + BATCH));
    check(`insert ${table}`, error);
  }
}

async function countRows(table: string) {
  const { count, error } = await supabase.from(table).select("*", { count: "exact", head: true });
  check(`contar ${table}`, error);
  return count ?? 0;
}

async function main() {
  const seed = buildSeed();

  // 1. Remove o que só o seed cria, para reinserir do zero.
  //    Visitas simuladas primeiro (algumas apontam para convites da campanha do seed).
  check("apagar visitas simuladas", (await supabase.from("visits").delete().eq("is_simulated", true)).error);
  // Campanha do seed: atribuições, modelos, convites e logs saem em cascata.
  check("apagar campanha do seed", (await supabase.from("campaigns").delete().eq("is_seed", true)).error);
  // Pedidos de delivery só existem no seed (o app nunca cria pedidos).
  check("apagar pedidos", (await supabase.from("delivery_orders").delete().neq("id", NIL_UUID)).error);

  // 2. Base estável: upsert pelo id determinístico.
  await upsert("restaurants", [seed.restaurant]);
  await upsert("menu_items", seed.menuItems);
  await upsert("customers", seed.customers);

  // 3. Dados derivados do seed.
  await insert("delivery_orders", seed.deliveryOrders);
  await insert("campaigns", [seed.campaign]);
  await insert("campaign_assignments", seed.assignments);
  await insert("invite_templates", seed.templates);
  await insert("invites", seed.invites);
  await insert("visits", seed.visits);

  // 4. Resumo.
  const tables = [
    "restaurants",
    "menu_items",
    "customers",
    "delivery_orders",
    "campaigns",
    "campaign_assignments",
    "invite_templates",
    "invites",
    "visits",
    "ai_logs",
  ];
  console.log("Seed concluído. Linhas por tabela (incluindo dados da demo ao vivo, se houver):");
  for (const table of tables) console.log(`  ${table.padEnd(22)} ${await countRows(table)}`);
}

main().catch((err) => {
  console.error("Seed falhou:", err instanceof Error ? err.message : err);
  process.exit(1);
});

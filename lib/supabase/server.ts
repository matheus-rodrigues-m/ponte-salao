import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Cliente do Supabase só de servidor, com a chave secreta (SPEC.md §4 e §9).
 * Nunca importe este arquivo em componente cliente: o "server-only" quebra o build se isso acontecer.
 */

let client: SupabaseClient | undefined;

export function getSupabase(): SupabaseClient {
  if (client) return client;

  const url = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) {
    throw new Error("Faltam as variáveis de ambiente SUPABASE_URL e/ou SUPABASE_SECRET_KEY.");
  }

  client = createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}

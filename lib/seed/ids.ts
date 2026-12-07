import { createHash } from "node:crypto";

/**
 * UUID determinístico a partir de um nome (formato v5, hash SHA-1).
 * Mesmo nome, mesmo id: é o que torna o seed idempotente por upsert.
 */
export function seedId(name: string): string {
  const bytes = createHash("sha1").update(`ponte-salao:seed:${name}`).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50; // versão 5
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // variante RFC 4122
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

import type { BenefitType } from "@/lib/db/types";

/**
 * Restaurantes fictícios só de vitrine em "Perto de você". Nomes inventados,
 * sem relação com restaurantes reais. Não são clicáveis: nesta demo, só o
 * restaurante do seed (Cantina Nonna Lia) funciona.
 */

export type Cuisine = "Italiana" | "Brasileira" | "Japonesa" | "Padaria";
export type MonogramTone = "peach" | "apricot" | "pink-light" | "cream-100";

export type ShowcaseRestaurant = {
  key: string;
  name: string;
  cuisine: Cuisine;
  distanceKm: number;
  /** Texto de status, como no app. `closingSoon` usa warning-700. */
  status: { text: string; tone: "open" | "closingSoon" | "closed" };
  benefit: { type: BenefitType; label: string };
  tone: MonogramTone;
};

export const SHOWCASE_RESTAURANTS: readonly ShowcaseRestaurant[] = [
  {
    key: "quintal",
    name: "Quintal Mineiro da Vila",
    cuisine: "Brasileira",
    distanceKm: 0.8,
    status: { text: "Fecha em 25 min", tone: "closingSoon" },
    benefit: { type: "desconto_local", label: "R$ 10 no local" },
    tone: "apricot",
  },
  {
    key: "onda",
    name: "Temakeria Onda Azul",
    cuisine: "Japonesa",
    distanceKm: 1.6,
    status: { text: "Aberto", tone: "open" },
    benefit: { type: "cashback", label: "10% de cashback" },
    tone: "pink-light",
  },
  {
    key: "praca",
    name: "Padaria Pão da Praça",
    cuisine: "Padaria",
    distanceKm: 2.3,
    status: { text: "Fechado", tone: "closed" },
    benefit: { type: "cortesia", label: "Ganhe cortesia" },
    tone: "cream-100",
  },
];

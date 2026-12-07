/**
 * Tipos das tabelas do Supabase (SPEC.md §4), escritos à mão.
 * Mantenha em sincronia com supabase/schema.sql.
 */

export type MenuCategory = "principal" | "entrada" | "sobremesa" | "bebida";
export type Shift = "almoco" | "jantar";
export type CampaignStatus = "draft" | "generating" | "ready" | "sent" | "closed";
export type BenefitType = "leve2pague1" | "cortesia" | "desconto_local" | "cashback";
export type AssignmentGroup = "test" | "control";
export type TemplateSource = "ai" | "fallback";
export type InviteStatus = "pending" | "sent" | "opened" | "saved" | "redeemed" | "expired" | "declined";
export type VisitSource = "invite" | "organic";

/** Filtros do segmento (R1), gravados em campaigns.filters. */
export type SegmentFilters = {
  maxDistanceKm: number;
  minOrdersPerMonth: number;
  shift: Shift | "any";
};

/** Detalhe do benefício (R6), gravado em campaigns.benefit_detail. */
export type BenefitDetail =
  | Record<string, never> // leve2pague1
  | { courtesy: "sobremesa" | "entrada" | "bebida" } // cortesia
  | { amountCents: number } // desconto_local
  | { percent: number }; // cashback

export type Restaurant = {
  id: string;
  name: string;
  cuisine: string;
  neighborhood: string;
  daily_word: string;
  daily_word_date: string; // YYYY-MM-DD
};

export type MenuItem = {
  id: string;
  restaurant_id: string;
  name: string;
  category: MenuCategory;
  price_cents: number;
};

export type Customer = {
  id: string;
  nickname: string;
  distance_km: number;
  orders_12m: number;
  favorite_item_id: string | null;
  usual_shift: Shift;
  has_visited_salon: boolean;
  is_seed: boolean;
};

export type DeliveryOrder = {
  id: string;
  customer_id: string;
  restaurant_id: string;
  item_id: string;
  ordered_at: string;
};

export type Campaign = {
  id: string;
  restaurant_id: string;
  name: string;
  status: CampaignStatus;
  filters: SegmentFilters;
  benefit_type: BenefitType;
  benefit_detail: BenefitDetail;
  benefit_label: string;
  cost_per_redemption_cents: number;
  valid_days: number;
  control_ratio: number;
  random_seed: number;
  sent_at: string | null;
  is_seed: boolean;
};

export type CampaignAssignment = {
  id: string;
  campaign_id: string;
  customer_id: string;
  group: AssignmentGroup;
};

/** Resultado das validações V1–V6 de um modelo de convite (texto final gravado). */
export type TemplateValidation = Partial<Record<"v1" | "v2" | "v3" | "v4" | "v5" | "v6", boolean>> & {
  /** Quantas chamadas à IA foram feitas para este modelo. */
  attempts?: number;
  /** Modelo do Gemini que escreveu o texto (só quando source = ai). */
  model?: string;
  /** Por que o modelo de reserva foi usado (só quando source = fallback). */
  reason?: string;
};

export type InviteTemplate = {
  id: string;
  campaign_id: string;
  group_key: string;
  title: string;
  body_template: string;
  source: TemplateSource;
  validation: TemplateValidation;
};

export type Invite = {
  id: string;
  campaign_id: string;
  customer_id: string;
  template_id: string | null;
  title: string;
  body: string;
  status: InviteStatus;
  expires_at: string | null;
  redeemed_at: string | null;
};

export type Visit = {
  id: string;
  customer_id: string;
  restaurant_id: string;
  invite_id: string | null;
  source: VisitSource;
  is_first_visit: boolean;
  visited_at: string;
  is_simulated: boolean;
};

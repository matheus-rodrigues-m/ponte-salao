-- Ponte Delivery → Salão · esquema do banco (SPEC.md §4)
-- Rodar no SQL Editor do Supabase. Pode ser rodado de novo sem apagar dados.
-- RLS ligado em todas as tabelas, sem políticas públicas: só o servidor
-- (chave secreta) lê e escreve.

-- ---------------------------------------------------------------------------
-- restaurants
-- ---------------------------------------------------------------------------
create table if not exists public.restaurants (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  cuisine text not null,
  neighborhood text not null,
  daily_word text not null,
  daily_word_date date not null default current_date
);

-- ---------------------------------------------------------------------------
-- menu_items
-- ---------------------------------------------------------------------------
create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  name text not null,
  category text not null
    check (category in ('principal', 'entrada', 'sobremesa', 'bebida')),
  price_cents integer not null check (price_cents > 0)
);

create index if not exists menu_items_restaurant_idx
  on public.menu_items (restaurant_id);

-- ---------------------------------------------------------------------------
-- customers (base sintética de clientes de delivery)
-- ---------------------------------------------------------------------------
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  nickname text not null,
  distance_km numeric(4, 1) not null check (distance_km >= 0),
  orders_12m integer not null check (orders_12m >= 0),
  favorite_item_id uuid references public.menu_items (id) on delete set null,
  usual_shift text not null check (usual_shift in ('almoco', 'jantar')),
  has_visited_salon boolean not null default false,
  is_seed boolean not null default false
);

-- ---------------------------------------------------------------------------
-- delivery_orders (só os 3 últimos pedidos por cliente)
-- ---------------------------------------------------------------------------
create table if not exists public.delivery_orders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  item_id uuid not null references public.menu_items (id) on delete cascade,
  ordered_at timestamptz not null
);

create index if not exists delivery_orders_customer_idx
  on public.delivery_orders (customer_id, ordered_at desc);

-- ---------------------------------------------------------------------------
-- campaigns
-- ---------------------------------------------------------------------------
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  name text not null,
  status text not null default 'draft'
    check (status in ('draft', 'generating', 'ready', 'sent', 'closed')),
  filters jsonb not null default '{}'::jsonb,
  benefit_type text not null
    check (benefit_type in ('leve2pague1', 'cortesia', 'desconto_local', 'cashback')),
  benefit_detail jsonb not null default '{}'::jsonb,
  benefit_label text not null,
  cost_per_redemption_cents integer not null default 0
    check (cost_per_redemption_cents >= 0),
  valid_days integer not null default 30 check (valid_days between 7 and 30),
  control_ratio numeric(3, 2) not null default 0.20
    check (control_ratio > 0 and control_ratio < 1),
  random_seed bigint not null,
  sent_at timestamptz,
  is_seed boolean not null default false
);

create index if not exists campaigns_restaurant_status_idx
  on public.campaigns (restaurant_id, status);

-- ---------------------------------------------------------------------------
-- campaign_assignments (sorteio teste / comparação, gravado uma única vez)
-- ---------------------------------------------------------------------------
create table if not exists public.campaign_assignments (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete cascade,
  "group" text not null check ("group" in ('test', 'control')),
  unique (campaign_id, customer_id)
);

create index if not exists campaign_assignments_customer_idx
  on public.campaign_assignments (customer_id);

-- ---------------------------------------------------------------------------
-- invite_templates (um modelo por grupo de perfil)
-- ---------------------------------------------------------------------------
create table if not exists public.invite_templates (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  group_key text not null,
  title text not null,
  body_template text not null,
  source text not null check (source in ('ai', 'fallback')),
  validation jsonb not null default '{}'::jsonb,
  unique (campaign_id, group_key)
);

-- ---------------------------------------------------------------------------
-- invites (só para o grupo test)
-- ---------------------------------------------------------------------------
create table if not exists public.invites (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete cascade,
  template_id uuid references public.invite_templates (id) on delete set null,
  title text not null,
  body text not null,
  status text not null default 'pending'
    check (status in ('pending', 'sent', 'opened', 'saved', 'redeemed', 'expired', 'declined')),
  expires_at timestamptz,
  redeemed_at timestamptz,
  unique (campaign_id, customer_id)
);

create index if not exists invites_customer_idx
  on public.invites (customer_id);

-- ---------------------------------------------------------------------------
-- visits (check-ins no salão)
-- ---------------------------------------------------------------------------
create table if not exists public.visits (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  invite_id uuid references public.invites (id) on delete set null,
  source text not null check (source in ('invite', 'organic')),
  is_first_visit boolean not null default false,
  visited_at timestamptz not null default now(),
  is_simulated boolean not null default false,
  -- Visita com convite tem source = 'invite'. (invite_id pode virar null se o
  -- convite for apagado, por isso a regra só vale num sentido.)
  check (invite_id is null or source = 'invite')
);

-- R15/R18: um benefício só pode ser usado uma vez.
create unique index if not exists visits_invite_once_idx
  on public.visits (invite_id)
  where invite_id is not null;

-- R17/R18: no máximo uma primeira visita por cliente e restaurante.
create unique index if not exists visits_first_visit_once_idx
  on public.visits (customer_id, restaurant_id)
  where is_first_visit;

create index if not exists visits_restaurant_time_idx
  on public.visits (restaurant_id, visited_at);

-- ---------------------------------------------------------------------------
-- ai_logs (registro de toda chamada à IA)
-- ---------------------------------------------------------------------------
create table if not exists public.ai_logs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  campaign_id uuid references public.campaigns (id) on delete cascade,
  group_key text,
  model text not null,
  prompt_version text not null,
  input_summary jsonb not null default '{}'::jsonb,
  output jsonb,
  ok boolean not null default false,
  error text,
  latency_ms integer
);

create index if not exists ai_logs_campaign_idx
  on public.ai_logs (campaign_id);

-- ---------------------------------------------------------------------------
-- Row Level Security: ligado em tudo, sem políticas públicas.
-- ---------------------------------------------------------------------------
alter table public.restaurants enable row level security;
alter table public.menu_items enable row level security;
alter table public.customers enable row level security;
alter table public.delivery_orders enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_assignments enable row level security;
alter table public.invite_templates enable row level security;
alter table public.invites enable row level security;
alter table public.visits enable row level security;
alter table public.ai_logs enable row level security;

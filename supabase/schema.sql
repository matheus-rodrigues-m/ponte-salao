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

-- ---------------------------------------------------------------------------
-- Operações atômicas chamadas pelo servidor via .rpc() (Fase 2)
-- O supabase-js não abre transação; cada função abaixo roda numa só.
-- ---------------------------------------------------------------------------

-- R4 + R5: grava a campanha e o sorteio (atribuições) de uma vez só.
-- Recusa se algum cliente já estiver numa campanha não encerrada.
create or replace function public.create_campaign_with_assignments(
  p_campaign jsonb,
  p_assignments jsonb
)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  v_id uuid;
  v_conflicts integer;
begin
  if jsonb_array_length(p_assignments) = 0 then
    raise exception 'empty_segment';
  end if;

  -- Duas criações ao mesmo tempo não podem pegar os mesmos clientes.
  perform pg_advisory_xact_lock(hashtext('create_campaign_with_assignments'));

  select count(*) into v_conflicts
  from jsonb_array_elements(p_assignments) a
  join public.campaign_assignments ca on ca.customer_id = (a ->> 'customer_id')::uuid
  join public.campaigns c on c.id = ca.campaign_id
  where c.status <> 'closed';

  if v_conflicts > 0 then
    raise exception 'customers_in_active_campaign: %', v_conflicts;
  end if;

  insert into public.campaigns (
    restaurant_id, name, status, filters, benefit_type, benefit_detail, benefit_label,
    cost_per_redemption_cents, valid_days, control_ratio, random_seed, is_seed
  )
  values (
    (p_campaign ->> 'restaurant_id')::uuid,
    p_campaign ->> 'name',
    'draft',
    p_campaign -> 'filters',
    p_campaign ->> 'benefit_type',
    p_campaign -> 'benefit_detail',
    p_campaign ->> 'benefit_label',
    (p_campaign ->> 'cost_per_redemption_cents')::integer,
    (p_campaign ->> 'valid_days')::integer,
    (p_campaign ->> 'control_ratio')::numeric,
    (p_campaign ->> 'random_seed')::bigint,
    false
  )
  returning id into v_id;

  insert into public.campaign_assignments (campaign_id, customer_id, "group")
  select v_id, (a ->> 'customer_id')::uuid, a ->> 'group'
  from jsonb_array_elements(p_assignments) a;

  return v_id;
end;
$$;

-- R19: volta ao estado do seed. Apaga o que a demo ao vivo criou e mantém o seed.
create or replace function public.reset_demo()
returns void
language plpgsql
set search_path = public
as $$
begin
  delete from public.visits where not is_simulated;
  -- Atribuições, modelos, convites e logs dessas campanhas saem em cascata.
  delete from public.campaigns where not is_seed;
  delete from public.ai_logs where campaign_id is null;

  update public.customers c
  set has_visited_salon = exists (select 1 from public.visits v where v.customer_id = c.id)
  where c.has_visited_salon is distinct from exists (select 1 from public.visits v where v.customer_id = c.id);
end;
$$;

-- R11: aprova e envia os convites de uma campanha pronta, de uma vez só.
-- sent_at = agora; expires_at = sent_at + valid_days. Devolve quantos convites foram enviados.
create or replace function public.send_campaign_invites(p_campaign_id uuid)
returns integer
language plpgsql
set search_path = public
as $$
declare
  v_sent_at timestamptz := now();
  v_valid_days integer;
  v_count integer;
begin
  update public.campaigns
  set status = 'sent', sent_at = v_sent_at
  where id = p_campaign_id and status = 'ready'
  returning valid_days into v_valid_days;

  if not found then
    raise exception 'campaign_not_ready';
  end if;

  update public.invites
  set status = 'sent', expires_at = v_sent_at + make_interval(days => v_valid_days)
  where campaign_id = p_campaign_id and status = 'pending';

  get diagnostics v_count = row_count;
  if v_count = 0 then
    raise exception 'no_invites';
  end if;

  return v_count;
end;
$$;

-- R14–R18: check-in no salão, de uma vez só. A palavra do dia é conferida antes, no servidor.
-- p_invite_id informado: usa esse convite. Null: usa o convite salvo e válido do cliente
-- para esse restaurante, se houver; senão, a visita é orgânica (R16).
-- Regra hipotética do protótipo: no máximo um check-in por cliente, restaurante e dia (Brasília).
create or replace function public.check_in(
  p_customer_id uuid,
  p_restaurant_id uuid,
  p_invite_id uuid default null
)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  v_invite public.invites%rowtype;
  v_has_invite boolean := false;
  v_invite_expired boolean := false;
  v_source text := 'organic';
  v_first boolean;
  v_visit_id uuid;
begin
  -- R18: dois toques rápidos esperam um pelo outro aqui.
  perform pg_advisory_xact_lock(hashtext('check_in:' || p_customer_id::text || ':' || p_restaurant_id::text));

  if not exists (select 1 from public.customers where id = p_customer_id) then
    raise exception 'customer_not_found';
  end if;
  if not exists (select 1 from public.restaurants where id = p_restaurant_id) then
    raise exception 'restaurant_not_found';
  end if;

  if p_invite_id is not null then
    select i.* into v_invite
    from public.invites i
    join public.campaigns c on c.id = i.campaign_id
    where i.id = p_invite_id
      and i.customer_id = p_customer_id
      and c.restaurant_id = p_restaurant_id
      and c.status = 'sent'
    for update of i;

    if not found then
      raise exception 'invite_not_found';
    end if;
    v_has_invite := true;

    if v_invite.status = 'redeemed' then
      raise exception 'invite_already_used';
    end if;
  end if;

  if exists (
    select 1 from public.visits v
    where v.customer_id = p_customer_id
      and v.restaurant_id = p_restaurant_id
      and (v.visited_at at time zone 'America/Sao_Paulo')::date = v_today
  ) then
    raise exception 'already_checked_in_today';
  end if;

  if p_invite_id is null then
    select i.* into v_invite
    from public.invites i
    join public.campaigns c on c.id = i.campaign_id
    where i.customer_id = p_customer_id
      and c.restaurant_id = p_restaurant_id
      and c.status = 'sent'
      and i.status = 'saved'
    order by i.expires_at desc nulls last
    limit 1
    for update of i;
    v_has_invite := found;
  end if;

  if v_has_invite then
    if v_invite.expires_at is not null and v_invite.expires_at < now() then
      -- R16: convite vencido vira visita orgânica.
      update public.invites set status = 'expired' where id = v_invite.id;
      v_invite_expired := true;
    elsif v_invite.status = 'saved' then
      v_source := 'invite';
    elsif p_invite_id is not null then
      raise exception 'invite_not_saved';
    end if;
  end if;

  -- R17: primeira visita = nenhuma visita anterior a esse restaurante.
  v_first := not exists (
    select 1 from public.visits v
    where v.customer_id = p_customer_id and v.restaurant_id = p_restaurant_id
  );

  insert into public.visits (customer_id, restaurant_id, invite_id, source, is_first_visit, is_simulated)
  values (
    p_customer_id,
    p_restaurant_id,
    case when v_source = 'invite' then v_invite.id else null end,
    v_source,
    v_first,
    false
  )
  returning id into v_visit_id;

  -- R15: benefício de uso único.
  if v_source = 'invite' then
    update public.invites set status = 'redeemed', redeemed_at = now() where id = v_invite.id;
  end if;

  update public.customers set has_visited_salon = true
  where id = p_customer_id and not has_visited_salon;

  return jsonb_build_object(
    'visit_id', v_visit_id,
    'source', v_source,
    'is_first_visit', v_first,
    'invite_expired', v_invite_expired
  );
end;
$$;

-- Só o servidor (service_role) pode chamar essas funções.
revoke execute on function public.create_campaign_with_assignments(jsonb, jsonb) from public, anon, authenticated;
revoke execute on function public.reset_demo() from public, anon, authenticated;
revoke execute on function public.send_campaign_invites(uuid) from public, anon, authenticated;
revoke execute on function public.check_in(uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.create_campaign_with_assignments(jsonb, jsonb) to service_role;
grant execute on function public.reset_demo() to service_role;
grant execute on function public.send_campaign_invites(uuid) to service_role;
grant execute on function public.check_in(uuid, uuid, uuid) to service_role;

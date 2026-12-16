-- Schema do Chá de Panela (Chave & Cadeado + Pote de Macarrão)
-- Cole e execute este script inteiro no SQL Editor do seu projeto Supabase.

create table if not exists public.event_config (
  id text primary key default 'main',
  event_name text not null default 'Chá de Panela da Ana & Lucas',
  pix_key text not null default 'cha.panela@exemplo.com',
  pix_receiver text not null default 'Lucas & Ana',
  key_price integer not null default 1 check (key_price > 0),
  min_keys_goal integer not null default 20 check (min_keys_goal > 0),
  next_key_number integer not null default 1 check (next_key_number > 0),
  submissions_closed boolean not null default false,
  winning_key integer,
  tested_keys integer[] not null default '{}',
  current_testing_key integer,
  last_result text check (last_result in ('fail', 'win')),
  winner_revealed boolean not null default false,
  pasta_actual_count integer not null default 500 check (pasta_actual_count > 0),
  pasta_revealed_ids uuid[] not null default '{}',
  pasta_active_guess_id uuid,
  pasta_final_revealed boolean not null default false,
  tv_active_game text not null default 'lock' check (tv_active_game in ('lock', 'pasta')),
  updated_at timestamptz not null default now()
);

create table if not exists public.key_orders (
  id uuid primary key default gen_random_uuid(),
  guest_name text not null check (char_length(trim(guest_name)) > 0),
  qty integer not null check (qty between 1 and 100),
  status text not null default 'pending' check (status in ('pending', 'approved')),
  keys integer[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists idx_key_orders_status_created
  on public.key_orders (status, created_at desc);

create table if not exists public.pasta_guesses (
  id uuid primary key default gen_random_uuid(),
  guest_name text not null check (char_length(trim(guest_name)) > 0),
  guess integer not null check (guess > 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_pasta_guesses_created
  on public.pasta_guesses (created_at desc);

-- Garante a linha principal de configuração
insert into public.event_config (id)
values ('main')
on conflict (id) do nothing;

-- Função atômica para aprovar um pedido Pix e gerar chaves sequenciais sem colisão
create or replace function public.approve_key_order(p_order_id uuid)
returns integer[]
language plpgsql
security definer
set search_path = public
as $$
declare
  v_qty integer;
  v_status text;
  v_start integer;
  v_keys integer[];
begin
  select qty, status into v_qty, v_status
  from public.key_orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Pedido não encontrado';
  end if;

  if v_status = 'approved' then
    select keys into v_keys from public.key_orders where id = p_order_id;
    return v_keys;
  end if;

  select next_key_number into v_start
  from public.event_config
  where id = 'main'
  for update;

  select array_agg(g) into v_keys
  from generate_series(v_start, v_start + v_qty - 1) as g;

  update public.key_orders
  set status = 'approved', keys = v_keys
  where id = p_order_id;

  update public.event_config
  set next_key_number = v_start + v_qty,
      updated_at = now()
  where id = 'main';

  return v_keys;
end;
$$;

-- Função atômica para encerrar participações e sortear obrigatoriamente uma chave aleatória
create or replace function public.close_submissions_and_draw_key()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_picked integer;
begin
  select k into v_picked
  from public.key_orders, unnest(keys) as k
  where status = 'approved'
  order by random()
  limit 1;

  update public.event_config
  set submissions_closed = true,
      winning_key = v_picked,
      tested_keys = '{}',
      current_testing_key = null,
      last_result = null,
      winner_revealed = false,
      updated_at = now()
  where id = 'main';

  return v_picked;
end;
$$;

-- Row Level Security (RLS)
alter table public.event_config enable row level security;
alter table public.key_orders enable row level security;
alter table public.pasta_guesses enable row level security;

-- Políticas para o app da festa (leitura e escrita públicas para funcionamento imediato)
drop policy if exists "public_all_event_config" on public.event_config;
create policy "public_all_event_config" on public.event_config
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "public_all_key_orders" on public.key_orders;
create policy "public_all_key_orders" on public.key_orders
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "public_all_pasta_guesses" on public.pasta_guesses;
create policy "public_all_pasta_guesses" on public.pasta_guesses
  for all to anon, authenticated using (true) with check (true);

-- Habilita Realtime nas 3 tabelas para TV, Admin e Celulares sincronizarem ao vivo
alter publication supabase_realtime add table public.event_config;
alter publication supabase_realtime add table public.key_orders;
alter publication supabase_realtime add table public.pasta_guesses;

-- RotaCerta — Schema inicial
-- Rodar no SQL Editor do Supabase

-- =====================
-- EXTENSIONS
-- =====================
create extension if not exists "uuid-ossp";

-- =====================
-- USERS (espelha auth.users do Supabase)
-- =====================
create table public.users (
  id                       uuid primary key references auth.users(id) on delete cascade,
  email                    text not null,
  name                     text,
  avatar_url               text,
  is_premium               boolean not null default false,
  ai_generations_count     integer not null default 0,
  ai_generations_reset_at  timestamptz not null default (now() + interval '1 month'),
  created_at               timestamptz not null default now()
);

alter table public.users enable row level security;

create policy "users: own row" on public.users
  for all using (auth.uid() = id);

-- auto-criar perfil ao cadastrar
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, email, name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- =====================
-- TRIPS
-- =====================
create table public.trips (
  id               uuid primary key default uuid_generate_v4(),
  user_id          uuid not null references public.users(id) on delete cascade,
  title            text not null,
  start_date       date,
  end_date         date,
  transport_prefs  text[] default '{}',
  budget_total     numeric,
  currency         text not null default 'BRL',
  created_at       timestamptz not null default now()
);

alter table public.trips enable row level security;

create policy "trips: own rows" on public.trips
  for all using (auth.uid() = user_id);

-- =====================
-- TRIP SHARES
-- =====================
create table public.trip_shares (
  id          uuid primary key default uuid_generate_v4(),
  trip_id     uuid not null references public.trips(id) on delete cascade,
  token       text not null unique default encode(gen_random_bytes(16), 'hex'),
  permission  text not null default 'view' check (permission in ('view', 'edit')),
  expires_at  timestamptz,
  created_at  timestamptz not null default now()
);

alter table public.trip_shares enable row level security;

create policy "trip_shares: owner manage" on public.trip_shares
  for all using (
    auth.uid() = (select user_id from public.trips where id = trip_id)
  );

create policy "trip_shares: public read by token" on public.trip_shares
  for select using (true);

-- =====================
-- TRIP DAYS
-- =====================
create table public.trip_days (
  id          uuid primary key default uuid_generate_v4(),
  trip_id     uuid not null references public.trips(id) on delete cascade,
  date        date not null,
  label       text,
  color       text not null default '#4a9eff',
  sort_order  integer not null default 0
);

alter table public.trip_days enable row level security;

create policy "trip_days: own rows" on public.trip_days
  for all using (
    auth.uid() = (select user_id from public.trips where id = trip_id)
  );

-- =====================
-- STOPS
-- =====================
create table public.stops (
  id            uuid primary key default uuid_generate_v4(),
  trip_id       uuid not null references public.trips(id) on delete cascade,
  day_id        uuid not null references public.trip_days(id) on delete cascade,
  place_id      text,
  name          text not null,
  lat           numeric,
  lng           numeric,
  arrival_time  time,
  duration_min  integer,
  category      text not null default 'other'
                check (category in ('attraction','restaurant','hotel','airport','transport','other')),
  notes         text,
  sort_order    integer not null default 0
);

alter table public.stops enable row level security;

create policy "stops: own rows" on public.stops
  for all using (
    auth.uid() = (select user_id from public.trips where id = trip_id)
  );

-- =====================
-- SEGMENTS
-- =====================
create table public.segments (
  id            uuid primary key default uuid_generate_v4(),
  trip_id       uuid not null references public.trips(id) on delete cascade,
  day_id        uuid not null references public.trip_days(id) on delete cascade,
  from_stop_id  uuid not null references public.stops(id) on delete cascade,
  to_stop_id    uuid not null references public.stops(id) on delete cascade,
  mode          text not null default 'walk'
                check (mode in ('metro','bus','walk','uber','rer','bike')),
  duration_min  integer,
  distance_km   numeric,
  cost          numeric,
  line_ref      text
);

alter table public.segments enable row level security;

create policy "segments: own rows" on public.segments
  for all using (
    auth.uid() = (select user_id from public.trips where id = trip_id)
  );

-- =====================
-- FLIGHTS
-- =====================
create table public.flights (
  id                  uuid primary key default uuid_generate_v4(),
  trip_id             uuid not null references public.trips(id) on delete cascade,
  flight_number       text not null,
  airline             text,
  origin_iata         text,
  destination_iata    text,
  departure_time      timestamptz,
  arrival_time        timestamptz,
  status              text not null default 'scheduled'
                      check (status in ('scheduled','delayed','landed','cancelled')),
  delay_min           integer default 0,
  gate                text,
  terminal            text,
  departure_stop_id   uuid references public.stops(id) on delete set null,
  arrival_stop_id     uuid references public.stops(id) on delete set null
);

alter table public.flights enable row level security;

create policy "flights: own rows" on public.flights
  for all using (
    auth.uid() = (select user_id from public.trips where id = trip_id)
  );

-- =====================
-- EXPENSES
-- =====================
create table public.expenses (
  id                uuid primary key default uuid_generate_v4(),
  trip_id           uuid not null references public.trips(id) on delete cascade,
  stop_id           uuid references public.stops(id) on delete set null,
  category          text not null default 'other'
                    check (category in ('transport','food','attraction','shopping','accommodation','other')),
  description       text,
  amount            numeric not null,
  currency          text not null default 'BRL',
  exchange_rate     numeric not null default 1,
  amount_converted  numeric not null,
  date              date,
  type              text not null default 'expense' check (type in ('expense','income'))
);

alter table public.expenses enable row level security;

create policy "expenses: own rows" on public.expenses
  for all using (
    auth.uid() = (select user_id from public.trips where id = trip_id)
  );

-- =====================
-- DOCUMENTS
-- =====================
create table public.documents (
  id            uuid primary key default uuid_generate_v4(),
  trip_id       uuid not null references public.trips(id) on delete cascade,
  stop_id       uuid references public.stops(id) on delete set null,
  flight_id     uuid references public.flights(id) on delete set null,
  type          text not null default 'other'
                check (type in ('ticket','boarding_pass','reservation','other')),
  name          text not null,
  storage_path  text not null,
  valid_date    date,
  amount        numeric
);

alter table public.documents enable row level security;

create policy "documents: own rows" on public.documents
  for all using (
    auth.uid() = (select user_id from public.trips where id = trip_id)
  );

-- =====================
-- ADVERTISERS
-- =====================
create table public.advertisers (
  id             uuid primary key default uuid_generate_v4(),
  place_id       text unique not null,
  name           text not null,
  category       text not null check (category in ('restaurant','hotel','attraction','tour')),
  budget_tier    text not null default 'bronze' check (budget_tier in ('bronze','silver','gold')),
  active         boolean not null default true,
  contact_email  text,
  created_at     timestamptz not null default now()
);

alter table public.advertisers enable row level security;

-- anunciantes são lidos por qualquer usuário autenticado (para a busca)
create policy "advertisers: authenticated read" on public.advertisers
  for select using (auth.role() = 'authenticated');

-- =====================
-- AD EVENTS
-- =====================
create table public.ad_events (
  id              uuid primary key default uuid_generate_v4(),
  advertiser_id   uuid not null references public.advertisers(id) on delete cascade,
  trip_id         uuid references public.trips(id) on delete set null,
  event_type      text not null check (event_type in ('impression','click')),
  created_at      timestamptz not null default now()
);

alter table public.ad_events enable row level security;

create policy "ad_events: insert authenticated" on public.ad_events
  for insert with check (auth.role() = 'authenticated');

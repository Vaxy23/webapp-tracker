-- YT Premium Tracker schema (Supabase / Postgres)

create extension if not exists "pgcrypto";

-- SETTINGS (singleton)
create table if not exists public.settings (
  id uuid primary key default gen_random_uuid(),
  billing_day_of_month int not null default 1 check (billing_day_of_month between 1 and 28),
  seat_limit int not null default 6 check (seat_limit between 1 and 100),
  price_per_person int not null default 59 check (price_per_person > 0),
  currency text not null default 'THB',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists settings_singleton_idx on public.settings ((true));

-- MEMBERS: 1 row per auth user
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- SUBSCRIPTIONS: entitlement per member
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null unique references public.members(id) on delete cascade,
  active_until date,
  updated_at timestamptz not null default now()
);

-- PAYMENTS
do $$
begin
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace
                 where t.typname = 'payment_status' and n.nspname = 'public') then
    create type public.payment_status as enum ('pending', 'approved', 'rejected');
  end if;
end $$;

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  reference_code text not null unique,
  months_paid int not null check (months_paid between 1 and 24),
  amount int not null check (amount > 0),
  paid_at timestamptz,
  slip_path text,
  status public.payment_status not null default 'pending',
  admin_note text,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists payments_member_created_idx on public.payments (member_id, created_at desc);
create index if not exists payments_status_created_idx on public.payments (status, created_at desc);

-- updated_at trigger helper
create or replace function public.set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_settings_updated_at on public.settings;
create trigger trg_settings_updated_at
before update on public.settings
for each row execute function public.set_updated_at();

drop trigger if exists trg_members_updated_at on public.members;
create trigger trg_members_updated_at
before update on public.members
for each row execute function public.set_updated_at();

-- Seed settings row
insert into public.settings (billing_day_of_month, seat_limit, price_per_person)
select 1, 6, 59
where not exists (select 1 from public.settings);

-- RLS
alter table public.settings enable row level security;
alter table public.members enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;

-- POLICIES
-- Supabase/Postgres doesn't support "create policy if not exists".
-- So we drop then create (idempotent).

-- members
drop policy if exists members_select_own on public.members;
create policy members_select_own
on public.members for select
to authenticated
using (user_id = auth.uid());

drop policy if exists members_insert_own on public.members;
create policy members_insert_own
on public.members for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists members_update_own on public.members;
create policy members_update_own
on public.members for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- subscriptions
drop policy if exists subscriptions_select_own on public.subscriptions;
create policy subscriptions_select_own
on public.subscriptions for select
to authenticated
using (
  exists (
    select 1 from public.members m
    where m.id = subscriptions.member_id
      and m.user_id = auth.uid()
  )
);

-- payments
drop policy if exists payments_select_own on public.payments;
create policy payments_select_own
on public.payments for select
to authenticated
using (
  exists (
    select 1 from public.members m
    where m.id = payments.member_id
      and m.user_id = auth.uid()
  )
);

drop policy if exists payments_insert_own on public.payments;
create policy payments_insert_own
on public.payments for insert
to authenticated
with check (
  exists (
    select 1 from public.members m
    where m.id = payments.member_id
      and m.user_id = auth.uid()
  )
);

-- settings
drop policy if exists settings_select_authenticated on public.settings;
create policy settings_select_authenticated
on public.settings for select
to authenticated
using (true);

-- Note: admin write actions (approve/reject, subscriptions updates) should be done server-side with service role.
-- Storage:
-- Create bucket 'slips' in Supabase Storage.

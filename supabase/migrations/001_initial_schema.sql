-- Picnic Board — Initial Supabase Schema (PostgreSQL + RLS)
-- Run this in your Supabase Dashboard -> SQL Editor

create extension if not exists "pgcrypto";

-- 1. Annual Picnic Editions ("Sheets")
create table if not exists public.editions (
  id uuid primary key default gen_random_uuid(),
  year integer not null,
  title text not null,
  key_prefix text not null,
  venue text,
  event_date date,
  per_head_fee numeric(10, 2) not null default 1500,
  carry_forward_amount numeric(10, 2) not null default 0,
  carry_forward_note text,
  headcount_basis text not null default 'confirmed_and_paid'
    check (headcount_basis in ('confirmed_and_paid', 'paid_only')),
  archived boolean not null default false,
  is_public_readonly boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 2. Participants (Collection Workflow)
create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.editions(id) on delete cascade,
  issue_number integer not null,
  name text not null,
  phone text,
  headcount integer not null default 1 check (headcount >= 1),
  is_veg boolean not null default false,
  food_preference text not null default 'non_veg'
    check (food_preference in ('non_veg', 'chicken_only', 'veg')),
  status text not null default 'informed'
    check (status in ('informed', 'tentative', 'confirmed', 'paid', 'cancelled')),
  paid_amount numeric(10, 2) not null default 0 check (paid_amount >= 0),
  payment_method text
    check (payment_method is null or payment_method in ('UPI', 'Cash', 'Bank Transfer', 'Card', 'Other')),
  paid_at timestamptz,
  notes text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_participants_edition on public.participants(edition_id);

-- 3. Expenses (Dual-Mode: Per-Person & Aggregated)
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.editions(id) on delete cascade,
  issue_number integer not null,
  title text not null,
  category text not null default 'Misc'
    check (category in ('Transport', 'Venue', 'Food & Drinks', 'Activities', 'Supplies', 'Misc')),
  mode text not null
    check (mode in ('aggregated', 'per_person')),
  total_amount numeric(10, 2) not null default 0 check (total_amount >= 0),
  unit_cost numeric(10, 2) not null default 0 check (unit_cost >= 0),
  quantity_mode text not null default 'auto_active'
    check (quantity_mode in ('auto_active', 'custom')),
  custom_quantity integer check (custom_quantity is null or custom_quantity >= 0),
  advance_paid numeric(10, 2) not null default 0 check (advance_paid >= 0),
  meal_breakdown jsonb,
  paid_by text not null default 'Common Pool',
  expense_date date,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_expenses_edition on public.expenses(edition_id);

-- 4. Participant Activity Logs
create table if not exists public.participant_logs (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_participant_logs_pid on public.participant_logs(participant_id);

-- Enable Row Level Security
alter table public.editions enable row level security;
alter table public.participants enable row level security;
alter table public.expenses enable row level security;
alter table public.participant_logs enable row level security;

-- Policies:
-- Authenticated organizers have full read/write access across editions.
-- Unauthenticated visitors can only read editions marked is_public_readonly = true.

create policy "Authenticated full access on editions"
  on public.editions for all
  to authenticated
  using (true)
  with check (true);

create policy "Public readonly access on shared editions"
  on public.editions for select
  to anon
  using (is_public_readonly = true);

create policy "Authenticated full access on participants"
  on public.participants for all
  to authenticated
  using (true)
  with check (true);

create policy "Public readonly access on shared participants"
  on public.participants for select
  to anon
  using (
    exists (
      select 1 from public.editions e
      where e.id = participants.edition_id and e.is_public_readonly = true
    )
  );

create policy "Authenticated full access on expenses"
  on public.expenses for all
  to authenticated
  using (true)
  with check (true);

create policy "Public readonly access on shared expenses"
  on public.expenses for select
  to anon
  using (
    exists (
      select 1 from public.editions e
      where e.id = expenses.edition_id and e.is_public_readonly = true
    )
  );

create policy "Authenticated full access on participant_logs"
  on public.participant_logs for all
  to authenticated
  using (true)
  with check (true);

create policy "Public readonly access on shared logs"
  on public.participant_logs for select
  to anon
  using (
    exists (
      select 1 from public.participants p
      join public.editions e on e.id = p.edition_id
      where p.id = participant_logs.participant_id and e.is_public_readonly = true
    )
  );

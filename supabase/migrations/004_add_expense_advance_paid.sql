-- Picnic Board — Add advance_paid tracking on expenses
-- Run this in your Supabase Dashboard -> SQL Editor

alter table public.expenses
  add column if not exists advance_paid numeric(10, 2) not null default 0 check (advance_paid >= 0);

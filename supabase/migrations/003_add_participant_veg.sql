-- Picnic Board — Add vegetarian preference flag on participants
-- Run this in your Supabase Dashboard -> SQL Editor

alter table public.participants
  add column if not exists is_veg boolean not null default false;

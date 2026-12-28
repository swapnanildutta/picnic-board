-- Picnic Board — Add 3-way food preference on participants ('non_veg', 'chicken_only', 'veg')
-- Run this in your Supabase Dashboard -> SQL Editor

alter table public.participants
  add column if not exists food_preference text not null default 'non_veg'
  check (food_preference in ('non_veg', 'chicken_only', 'veg'));

update public.participants
  set food_preference = 'veg'
  where is_veg = true and food_preference = 'non_veg';

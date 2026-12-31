-- Picnic Board — Add meal-wise denomination breakdown (Non-Veg / Chicken Only / Veg) on expenses
-- Run this in your Supabase Dashboard -> SQL Editor

alter table public.expenses
  add column if not exists meal_breakdown jsonb;

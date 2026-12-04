-- Picnic Board — Open Access RLS Migration (when sign-in is disabled)
-- Run this in your Supabase Dashboard -> SQL Editor if sign-in is disabled in the frontend.
-- Note: Anyone with the site URL and anon key can read and edit sheets while these policies are active.

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.editions, public.participants, public.expenses, public.participant_logs to anon, authenticated;

drop policy if exists "Open access on editions" on public.editions;
create policy "Open access on editions"
  on public.editions for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Open access on participants" on public.participants;
create policy "Open access on participants"
  on public.participants for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Open access on expenses" on public.expenses;
create policy "Open access on expenses"
  on public.expenses for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Open access on participant_logs" on public.participant_logs;
create policy "Open access on participant_logs"
  on public.participant_logs for all
  to anon, authenticated
  using (true)
  with check (true);

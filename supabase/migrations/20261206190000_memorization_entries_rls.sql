alter table public.memorization_entries
  alter column user_id set default auth.uid();

alter table public.memorization_entries enable row level security;

create policy "Users read own memorization entries"
on public.memorization_entries
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users insert own memorization entries"
on public.memorization_entries
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users update own memorization entries"
on public.memorization_entries
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users delete own memorization entries"
on public.memorization_entries
for delete
to authenticated
using ((select auth.uid()) = user_id);

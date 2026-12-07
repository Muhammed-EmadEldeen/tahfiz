-- Admin/viewer role model with backward-compatible profile creation.
-- Existing auth users and memorization entries are preserved.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'viewer',
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.profiles
  drop constraint if exists profiles_role_check;

update public.profiles
set role = case
  when role = 'admin' then 'admin'
  when role in ('viewer', 'regular', 'user') then 'viewer'
  else 'viewer'
end
where role is null or role not in ('admin', 'viewer');

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('admin', 'viewer'));

alter table public.profiles enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Backfill every existing authenticated account as a viewer.
insert into public.profiles (id, full_name, role)
select
  u.id,
  coalesce(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1)),
  'viewer'
from auth.users u
on conflict (id) do nothing;

-- Create a profile automatically for every new authenticated account.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    'viewer'
  )
  on conflict (id) do update
    set full_name = excluded.full_name
    where public.profiles.full_name is distinct from excluded.full_name;
  return new;
end;
$$;

revoke all on function public.handle_new_auth_user() from public;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

-- Prevent viewers and privileged API clients with normal auth from changing roles.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role is distinct from new.role and not public.is_admin() then
    raise exception 'Only admins can change profile roles';
  end;
  return new;
end;
$$;

drop trigger if exists protect_profile_role_trigger on public.profiles;
create trigger protect_profile_role_trigger
before update on public.profiles
for each row execute function public.protect_profile_role();

-- Replace every existing memorization_entries policy with the role model.
alter table public.memorization_entries enable row level security;

alter table public.memorization_entries
  alter column user_id set default auth.uid();

alter table public.memorization_entries
  alter column review_status set default 'غير مراجع';

alter table public.memorization_entries
  alter column review_status set not null;

-- Supabase/PostgreSQL does not offer a command to drop policies by table alone;
-- list and remove the known old policies plus likely names from prior setup.
drop policy if exists "Users read own memorization entries" on public.memorization_entries;
drop policy if exists "Users insert own memorization entries" on public.memorization_entries;
drop policy if exists "Users update own memorization entries" on public.memorization_entries;
drop policy if exists "Users delete own memorization entries" on public.memorization_entries;
drop policy if exists "memorizations_select_own" on public.memorization_entries;
drop policy if exists "memorizations_insert_own" on public.memorization_entries;
drop policy if exists "memorizations_update_own" on public.memorization_entries;
drop policy if exists "memorizations_delete_own" on public.memorization_entries;

create policy "Admin select all memorization entries"
on public.memorization_entries for select to authenticated
using (public.is_admin());

create policy "Viewer select own memorization entries"
on public.memorization_entries for select to authenticated
using ((select auth.uid()) = user_id);

create policy "Admin insert memorization entries"
on public.memorization_entries for insert to authenticated
with check (
  public.is_admin()
  and exists (select 1 from auth.users u where u.id = user_id)
);

create policy "Admin update memorization entries"
on public.memorization_entries for update to authenticated
using (public.is_admin())
with check (
  public.is_admin()
  and exists (select 1 from auth.users u where u.id = user_id)
);

create policy "Admin delete memorization entries"
on public.memorization_entries for delete to authenticated
using (public.is_admin());

-- Replace profile policies.
drop policy if exists "Users view own profile" on public.profiles;
drop policy if exists "Users update own profile" on public.profiles;
drop policy if exists "Admins view all profiles" on public.profiles;
drop policy if exists "Admins update profiles" on public.profiles;

create policy "Admins view all profiles"
on public.profiles for select to authenticated
using (public.is_admin());

create policy "Viewers view own profile"
on public.profiles for select to authenticated
using ((select auth.uid()) = id);

create policy "Viewers update own profile name"
on public.profiles for update to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy "Admins update profiles"
on public.profiles for update to authenticated
using (public.is_admin())
with check (public.is_admin());

revoke insert, delete on public.profiles from authenticated;
grant update (full_name, role) on public.profiles to authenticated;

alter table public.memorization_entries
  drop constraint if exists memorization_entries_review_status_check;

update public.memorization_entries
set review_status = case
  when review_status in ('pending', 'not_started', 'not_reviewed', 'غير مراجع') then 'غير مراجع'
  when review_status in ('in_progress', 'reviewing', 'review', 'قيد المراجعة') then 'قيد المراجعة'
  when review_status in ('completed', 'reviewed', 'تمت المراجعة') then 'تمت المراجعة'
  when review_status in ('mastered', 'excellent', 'ممتاز') then 'ممتاز'
  else 'غير مراجع'
end
where review_status is not null;

alter table public.memorization_entries
  alter column review_status set default 'غير مراجع';

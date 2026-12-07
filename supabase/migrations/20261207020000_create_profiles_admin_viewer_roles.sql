-- Admin / Viewer role system migration
-- Safe behavior: preserves auth.users and memorization_entries rows.
-- Apply this file in Supabase SQL Editor or through Supabase CLI.

begin;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'viewer',
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.profiles
  add column if not exists full_name text;

alter table public.profiles
  add column if not exists role text;

alter table public.profiles
  add column if not exists created_at timestamptz;

alter table public.profiles
  alter column role set default 'viewer';

alter table public.profiles
  alter column created_at set default timezone('utc', now());

alter table public.profiles
  alter column created_at set not null;

update public.profiles
set role = 'viewer'
where role is null or role not in ('admin', 'viewer');

alter table public.profiles
  alter column role set not null;

alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('admin', 'viewer'));

alter table public.profiles enable row level security;

-- Backfill profiles for every existing authenticated account.
-- Existing accounts retain their authentication and memorization entries.
insert into public.profiles (id, full_name, role)
select
  u.id,
  coalesce(u.raw_user_meta_data->>'full_name', split_part(coalesce(u.email, ''), '@', 1)),
  'viewer'
from auth.users u
on conflict (id) do update
set full_name = coalesce(public.profiles.full_name, excluded.full_name);

-- Reusable, non-recursive admin check.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Automatically create a viewer profile for every new auth user.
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
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    'viewer'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_auth_user() from public;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

-- Prevent authenticated users from changing roles, including promotion to admin.
-- The service role used only by an authorized Edge Function may manage roles.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role is distinct from new.role then
    if coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role' then
      return new;
    end if;

    if auth.uid() = old.id then
      raise exception 'Users cannot change their own role';
    end if;

    if not public.is_admin() then
      raise exception 'Only admins can change user roles';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists protect_profile_role_trigger on public.profiles;
create trigger protect_profile_role_trigger
before update on public.profiles
for each row execute function public.protect_profile_role();

-- Remove every existing policy on the relevant tables before recreating policies.
do $$
declare policy_record record;
begin
  for policy_record in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'memorization_entries'
  loop
    execute format(
      'drop policy if exists %I on public.memorization_entries',
      policy_record.policyname
    );
  end loop;

  for policy_record in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
  loop
    execute format(
      'drop policy if exists %I on public.profiles',
      policy_record.policyname
    );
  end loop;
end;
$$;

alter table public.memorization_entries enable row level security;

-- Keep the existing auth.users foreign key and user_id column unchanged.
alter table public.memorization_entries
  alter column user_id set default auth.uid();

create policy "admin_select_all_memorization_entries"
on public.memorization_entries
for select
to authenticated
using (public.is_admin());

create policy "viewer_select_own_memorization_entries"
on public.memorization_entries
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "admin_insert_memorization_entries"
on public.memorization_entries
for insert
to authenticated
with check (public.is_admin() and user_id is not null);

create policy "admin_update_memorization_entries"
on public.memorization_entries
for update
to authenticated
using (public.is_admin())
with check (public.is_admin() and user_id is not null);

create policy "admin_delete_memorization_entries"
on public.memorization_entries
for delete
to authenticated
using (public.is_admin());

create policy "admin_select_all_profiles"
on public.profiles
for select
to authenticated
using (public.is_admin());

create policy "viewer_select_own_profile"
on public.profiles
for select
to authenticated
using ((select auth.uid()) = id);

create policy "viewer_update_own_full_name"
on public.profiles
for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy "admin_update_profiles"
  on public.profiles
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Public and authenticated API exposure remains minimal.
revoke all on table public.profiles from public;
revoke insert, delete on public.profiles from authenticated;
grant select on table public.profiles to authenticated;
grant update (full_name, role) on table public.profiles to authenticated;

revoke all on table public.memorization_entries from public;
grant select, insert, update, delete on table public.memorization_entries to authenticated;

commit;

-- Bootstrap the first administrator only after this migration is applied:
-- update public.profiles set role = 'admin' where id = 'AUTH_USER_UUID';

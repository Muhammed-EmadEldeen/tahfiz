-- Definitive admin-access repair.
-- Fixes: admin RLS checks failing for real admins (now and future).
-- IMPORTANT: run this in Supabase SQL Editor, then promote admins (see bootstrap_admin.sql).
-- Preserves auth.users and memorization_entries data.

begin;

-- Ensure profiles exist for every auth user (future users are handled by trigger below).
insert into public.profiles (id, full_name, role)
select
  u.id,
  coalesce(u.raw_user_meta_data->>'full_name', split_part(coalesce(u.email, ''), '@', 1)),
  'viewer'
from auth.users u
on conflict (id) do update
set full_name = coalesce(public.profiles.full_name, excluded.full_name);

alter table public.profiles enable row level security;

-- Reliable admin check. SECURITY DEFINER so it can read profiles regardless of RLS.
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
    where p.id = (select auth.uid())
      and p.role = 'admin'
  );
$$;

-- Ensure function owner can bypass RLS (Supabase: postgres).
do $$
begin
  execute 'alter function public.is_admin() owner to postgres';
exception when others then
  -- Ignore if current role cannot change owner; function still works when owned by a bypassrls role.
  null;
end;
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Future users always get a profile row.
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
    coalesce(new.raw_user_meta_data->>'role', 'viewer')
  )
  on conflict (id) do nothing;

  -- Normalize invalid roles to viewer (safety).
  update public.profiles
  set role = 'viewer'
  where id = new.id and role not in ('admin', 'viewer');

  return new;
end;
$$;

revoke all on function public.handle_new_auth_user() from public;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

-- Role changes only via service_role (Edge Functions / SQL admin tasks).
revoke update (role) on table public.profiles from authenticated;
grant update (full_name) on table public.profiles to authenticated;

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
    raise exception 'Only administrators can change user roles';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_role_trigger on public.profiles;
create trigger protect_profile_role_trigger
before update on public.profiles
for each row execute function public.protect_profile_role();

-- Recreate policies cleanly.
do $$
declare policy_record record;
begin
  for policy_record in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
  loop
    execute format('drop policy if exists %I on public.profiles', policy_record.policyname);
  end loop;

  for policy_record in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'memorization_entries'
  loop
    execute format('drop policy if exists %I on public.memorization_entries', policy_record.policyname);
  end loop;
end;
$$;

alter table public.memorization_entries enable row level security;
alter table public.memorization_entries alter column user_id set default auth.uid();

create policy "profiles_admin_select_all"
  on public.profiles for select to authenticated
  using (public.is_admin());

create policy "profiles_self_select"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_self_update_name"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "profiles_admin_update"
  on public.profiles for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "memorization_admin_select_all"
  on public.memorization_entries for select to authenticated
  using (public.is_admin());

create policy "memorization_viewer_select_own"
  on public.memorization_entries for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "memorization_admin_insert"
  on public.memorization_entries for insert to authenticated
  with check (public.is_admin() and user_id is not null);

create policy "memorization_admin_update"
  on public.memorization_entries for update to authenticated
  using (public.is_admin())
  with check (public.is_admin() and user_id is not null);

create policy "memorization_admin_delete"
  on public.memorization_entries for delete to authenticated
  using (public.is_admin());

grant select, insert, update, delete on table public.memorization_entries to authenticated;
grant select on table public.profiles to authenticated;
grant all on table public.memorization_entries to service_role;
grant all on table public.profiles to service_role;

commit;

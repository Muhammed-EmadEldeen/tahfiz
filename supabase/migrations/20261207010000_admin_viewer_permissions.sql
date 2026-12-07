-- Complete admin/viewer role model.
-- Preserves existing auth users and memorization entries.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'viewer',
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.profiles
  drop constraint if exists profiles_role_check;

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
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

insert into public.profiles (id, full_name, role)
select
  u.id,
  coalesce(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1)),
  'viewer'
from auth.users u
on conflict (id) do nothing;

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
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_auth_user() from public;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role is distinct from new.role
    and coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
    and not public.is_admin()
  then
    raise exception 'Only admins can change profile roles';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_role_trigger on public.profiles;
create trigger protect_profile_role_trigger
before update on public.profiles
for each row execute function public.protect_profile_role();

-- Remove every existing policy on both relevant tables before recreating it.
do $$
declare policy_record record;
begin
  for policy_record in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'memorization_entries'
  loop
    execute format('drop policy if exists %I on public.memorization_entries', policy_record.policyname);
  end loop;

  for policy_record in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
  loop
    execute format('drop policy if exists %I on public.profiles', policy_record.policyname);
  end loop;
end;
$$;

alter table public.memorization_entries enable row level security;
alter table public.memorization_entries alter column user_id set default auth.uid();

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

alter table public.memorization_entries
  alter column review_status set not null;

alter table public.memorization_entries
  add constraint memorization_entries_review_status_check
  check (review_status in ('غير مراجع', 'قيد المراجعة', 'تمت المراجعة', 'ممتاز'));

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
  and exists (select 1 from auth.users where auth.users.id = user_id)
);

create policy "Admin update memorization entries"
on public.memorization_entries for update to authenticated
using (public.is_admin())
with check (
  public.is_admin()
  and exists (select 1 from auth.users where auth.users.id = user_id)
);

create policy "Admin delete memorization entries"
on public.memorization_entries for delete to authenticated
using (public.is_admin());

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

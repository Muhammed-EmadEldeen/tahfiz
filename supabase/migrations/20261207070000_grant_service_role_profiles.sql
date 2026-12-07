-- Ensure service_role (used by Edge Functions) can access profiles.
-- Fixes "permission denied for table profiles" in manage-users.
begin;

grant usage on schema public to service_role;
grant all on table public.profiles to service_role;

commit;

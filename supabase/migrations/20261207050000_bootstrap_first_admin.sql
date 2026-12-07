-- Safe bootstrap: if no admin exists, promote the oldest profile to admin.
-- Preserves all existing data. No-op when an admin already exists.
do $$
declare
  target_id uuid;
begin
  if exists (select 1 from public.profiles where role = 'admin') then
    return;
  end if;

  select id into target_id
  from public.profiles
  order by created_at asc
  limit 1;

  if target_id is not null then
    update public.profiles
    set role = 'admin'
    where id = target_id;
  end if;
end;
$$;

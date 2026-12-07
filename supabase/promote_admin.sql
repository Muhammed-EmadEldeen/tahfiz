-- Run this in Supabase Dashboard > SQL Editor.
-- Prerequisite: apply supabase/migrations/*.sql in filename order first (they create profiles/RLS/grants).

-- Promote the seeded auth user to admin
insert into public.profiles (id, full_name, role)
select u.id, coalesce(u.raw_user_meta_data->>'full_name', 'Admin'), 'admin'
from auth.users u
where lower(u.email) = lower('admin@tahfiz.app')
on conflict (id) do update
set full_name = excluded.full_name,
    role = 'admin';

-- If you still get 403 after applying migrations, re-apply the latest migration:
-- supabase/migrations/20261207040000_repair_admin_role_detection.sql
-- then run this file again.

-- Seed/promote an admin account.
-- 1) Create the auth user in Supabase Dashboard (Authentication > Users) or via Admin API:
--    email: admin@tahfiz.app
--    password: Admin@12345
-- 2) Run this SQL in Supabase SQL Editor:

insert into public.profiles (id, full_name, role)
select u.id, 'Admin', 'admin'
from auth.users u
where lower(u.email) = lower('admin@tahfiz.app')
on conflict (id) do update
set full_name = excluded.full_name,
    role = 'admin';

-- Run in Supabase SQL Editor after the user has logged in at least once.

-- 1) Find the account
select id, email, raw_user_meta_data->>'full_name' as full_name, created_at
from auth.users
order by created_at;

-- 2) Promote by email (recommended)
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users where lower(email) = lower('YOUR_EMAIL@example.com')
);

-- OR promote by UUID
-- update public.profiles set role = 'admin' where id = 'AUTH_USER_UUID';

-- 3) Verify
select p.id, u.email, p.full_name, p.role, p.created_at
from public.profiles p
join auth.users u on u.id = p.id
order by p.created_at;

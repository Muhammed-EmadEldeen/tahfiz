-- Add profile fields and convert review_status to 1-10 score.
begin;

alter table public.profiles add column if not exists age integer;
alter table public.profiles add column if not exists gender text;
alter table public.profiles drop constraint if exists profiles_gender_check;
alter table public.profiles add constraint profiles_gender_check check (gender in ('male','female') or gender is null);
alter table public.profiles drop constraint if exists profiles_age_check;
alter table public.profiles add constraint profiles_age_check check (age >= 1 and age <= 120);

grant update (full_name, age, gender) on table public.profiles to authenticated;
grant usage on schema public to service_role;
grant all on table public.profiles to service_role;

alter table public.memorization_entries drop constraint if exists memorization_entries_review_status_check;
alter table public.memorization_entries alter column review_status type text using review_status::text;
alter table public.memorization_entries alter column review_status set default '5';
update public.memorization_entries
set review_status = case
  when review_status ~ '^[0-9]+$' then least(greatest(review_status::int,1),10)::text
  when review_status in ('غير مراجع') then '1'
  when review_status in ('قيد المراجعة') then '5'
  when review_status in ('تمت المراجعة') then '8'
  when review_status in ('ممتاز') then '10'
  else '5'
end;
alter table public.memorization_entries
  add constraint memorization_entries_review_status_check
  check (review_status in ('1','2','3','4','5','6','7','8','9','10'));

commit;

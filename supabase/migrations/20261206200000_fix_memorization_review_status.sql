-- Store canonical ASCII status codes and optionally accept existing Arabic values.
-- Run this migration in Supabase before using the recording and review pages.

alter table public.memorization_entries
  drop constraint if exists memorization_entries_review_status_check;

update public.memorization_entries
set review_status = case
  when review_status in ('pendinggg', 'not_started', 'not_reviewed', 'غير مراجع') then 'غير مراجع'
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

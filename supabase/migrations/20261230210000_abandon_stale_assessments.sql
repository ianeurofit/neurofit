-- HU018 CA-04: once a day, an assessment in progress without activity for 30 days becomes
-- abandoned. Activity is a change of the assessment, an answer or a message.
create extension if not exists pg_cron with schema pg_catalog;

create or replace function private.abandon_stale_assessments (days integer default 30)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  changed integer;
begin
  update public.assessments a
  set status = 'abandoned'
  where a.status = 'in_progress'
    and greatest(
      a.updated_at,
      (select max(answered_at) from public.answers where assessment_id = a.id),
      (select max(m.created_at) from public.messages m
        join public.conversations c on c.id = m.conversation_id
        where c.assessment_id = a.id)
    ) < now() - make_interval(days => days);
  get diagnostics changed = row_count;
  return changed;
end;
$$;

revoke execute on function private.abandon_stale_assessments (integer) from public, anon, authenticated;

-- 08:00 UTC, 3 a.m. in Colombia. Scheduling again under the same name replaces the job.
select cron.schedule('abandon-stale-assessments', '0 8 * * *', $$select private.abandon_stale_assessments()$$);

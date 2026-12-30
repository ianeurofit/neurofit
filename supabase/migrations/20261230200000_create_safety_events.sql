-- HU019: an alert each time the assistant sees a risk. The assigned evaluator and the
-- superuser read them and mark them reviewed; only the server creates them.
create table public.safety_events (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  message_id uuid references public.messages (id) on delete cascade,
  reason text not null check (reason in ('self_harm', 'acute_neuro', 'other')),
  created_at timestamptz not null default now(),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  -- The patterns and the model may both see the same message.
  constraint safety_events_message_reason_key unique (message_id, reason)
);

comment on table public.safety_events is 'HU019: alertas de seguridad de la conversación. Solo se ven en el panel: no llaman ni avisan a nadie.';

create index safety_events_assessment_id_idx on public.safety_events (assessment_id);
create index safety_events_created_at_idx on public.safety_events (created_at desc);
create index safety_events_reviewed_by_idx on public.safety_events (reviewed_by);

create trigger safety_events_audit
after insert or update or delete on public.safety_events
for each row execute function private.audit ();

alter table public.safety_events enable row level security;

revoke all on public.safety_events from anon, authenticated;
grant select on public.safety_events to authenticated;
grant update (reviewed_by, reviewed_at) on public.safety_events to authenticated;
grant select, insert, update, delete on public.safety_events to service_role;

create policy "safety_events_select"
on public.safety_events for select to authenticated
using ((select private.is_superuser()) or exists (
  select 1 from public.assessments a
  where a.id = assessment_id and private.is_evaluator_of (a.patient_id)
));

create policy "safety_events_review"
on public.safety_events for update to authenticated
using ((select private.is_superuser()) or exists (
  select 1 from public.assessments a
  where a.id = assessment_id and private.is_evaluator_of (a.patient_id)
))
with check (reviewed_by = (select auth.uid()));

-- HU025: the audit trail of the alerts says why, so it is emptied too.
create or replace function public.anonymize_patient (patient uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  mine uuid[];
  related uuid[];
begin
  select coalesce(array_agg(id), '{}') into mine from public.assessments where patient_id = patient;

  update public.answers a
  set evidence = null,
      answered_by = null,
      value = case when q.type = 'open_text' and a.value is not null then '{"v": null}'::jsonb else a.value end
  from public.questions q
  where q.id = a.question_id and a.assessment_id = any (mine);

  -- The update above just copied the old values here.
  update public.answer_history h
  set evidence = null,
      answered_by = null,
      value = case when q.type = 'open_text' and h.value is not null then '{"v": null}'::jsonb else h.value end
  from public.questions q
  where q.id = h.question_id and h.assessment_id = any (mine);

  update public.assessment_results set recommendation_plan = null where assessment_id = any (mine);

  select mine || coalesce(array_agg(id), '{}') into related from (
    select id from public.consents where patient_id = patient
    union all select id from public.section_notes where assessment_id = any (mine)
    union all select id from public.safety_events where assessment_id = any (mine)
  ) as rows;

  delete from public.section_notes where assessment_id = any (mine);
  -- HU016: their words and the quotes taken from them.
  delete from public.extraction_events where assessment_id = any (mine);
  delete from public.conversations where assessment_id = any (mine);
  delete from public.reminders where patient_id = patient;
  update public.assessments set patient_id = null, consent_id = null, evaluator_id = null where id = any (mine);
  delete from public.consents where patient_id = patient;
  delete from public.evaluator_patients where patient_id = patient;

  update public.audit_log set diff = '{}'::jsonb
  where entity_id = any (related) or position (patient::text in diff::text) > 0;
end;
$$;

-- HU025: the requests of a patient about their data, and what deleting them means.
create table public.data_requests (
  id uuid primary key default gen_random_uuid(),
  -- The request outlives the account, as proof that it was served, but no longer says whose.
  patient_id uuid references public.profiles (id) on delete set null,
  kind text not null check (kind in ('export', 'delete')),
  status text not null default 'pending' check (status in ('pending', 'completed')),
  requested_at timestamptz not null default now(),
  completed_at timestamptz
);

comment on table public.data_requests is 'HU025: solicitudes del titular sobre sus datos. El paciente ve las suyas; el servidor las crea y completa.';

create index data_requests_patient_id_idx on public.data_requests (patient_id);

alter table public.data_requests enable row level security;

revoke all on public.data_requests from anon, authenticated;
grant select on public.data_requests to authenticated;
grant select, insert, update, delete on public.data_requests to service_role;

create policy "data_requests_select"
on public.data_requests for select to authenticated
using (patient_id = (select auth.uid ()) or (select private.is_superuser()));

-- An anonymised assessment belongs to nobody: its choices and scores stay for statistics.
alter table public.assessments alter column patient_id drop not null;
alter table public.assessments drop constraint assessments_consent_to_start;
alter table public.assessments add constraint assessments_consent_to_start
  check (status in ('not_started', 'abandoned') or consent_id is not null or patient_id is null);

-- HU025 RF-02 / HU014 RF-07: free text, evidence, notes, plan texts, consents and reminders
-- go, the assessments are unlinked and the audit trail keeps no content about the person.
create function public.anonymize_patient (patient uuid)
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
  ) as rows;

  delete from public.section_notes where assessment_id = any (mine);
  delete from public.reminders where patient_id = patient;
  update public.assessments set patient_id = null, consent_id = null, evaluator_id = null where id = any (mine);
  delete from public.consents where patient_id = patient;
  delete from public.evaluator_patients where patient_id = patient;

  update public.audit_log set diff = '{}'::jsonb
  where entity_id = any (related) or position (patient::text in diff::text) > 0;
end;
$$;

revoke execute on function public.anonymize_patient (uuid) from public, anon, authenticated;
grant execute on function public.anonymize_patient (uuid) to service_role;

-- HU046 RF-06: the patient accepts that their voice goes to the AI provider. The audio itself
-- is never stored.
create table public.voice_consents (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete cascade,
  version text not null check (version ~ '^[0-9]+\.[0-9]+\.[0-9]+$'),
  accepted_at timestamptz not null default now(),
  constraint voice_consents_patient_version_key unique (patient_id, version)
);

comment on table public.voice_consents is 'HU046: aceptación del envío de la voz al proveedor de IA. Inmutable.';

create trigger voice_consents_audit
after insert or update or delete on public.voice_consents
for each row execute function private.audit ();

alter table public.voice_consents enable row level security;

revoke all on public.voice_consents from anon, authenticated;
grant select on public.voice_consents to authenticated;
grant insert (patient_id, version) on public.voice_consents to authenticated;
grant select, insert, update, delete on public.voice_consents to service_role;

create policy "voice_consents_select"
on public.voice_consents for select to authenticated
using (patient_id = (select auth.uid()) or (select private.is_superuser()));

create policy "voice_consents_insert_own"
on public.voice_consents for insert to authenticated
with check (patient_id = (select auth.uid()));

-- HU025: the voice consent goes with the rest; its audit rows name the patient, so they are emptied.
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
  delete from public.voice_consents where patient_id = patient;
  update public.assessments set patient_id = null, consent_id = null, evaluator_id = null where id = any (mine);
  delete from public.consents where patient_id = patient;
  delete from public.evaluator_patients where patient_id = patient;

  update public.audit_log set diff = '{}'::jsonb
  where entity_id = any (related) or position (patient::text in diff::text) > 0;
end;
$$;

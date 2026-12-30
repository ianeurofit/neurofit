-- TK-S2-02 / TK-S2-03 (HU011, HU002, HU012): an assessment is one patient answering one
-- published version of a test. It needs a consent of the patient to go in progress (HU002
-- CA-05). The patient who owns it, the evaluator assigned to the patient and a superuser
-- read it; only the owner and the assigned evaluator write it, and never once completed.
-- `is_baseline` comes with the longitudinal migration (HU026).
create type public.assessment_status as enum ('not_started', 'in_progress', 'completed', 'abandoned');
create type public.assessment_mode as enum ('form', 'conversation', 'mixed');

create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.tests (id) on delete restrict,
  test_version integer not null,
  patient_id uuid not null references public.profiles (id) on delete cascade,
  evaluator_id uuid references public.profiles (id) on delete set null,
  mode public.assessment_mode not null default 'form',
  status public.assessment_status not null default 'not_started',
  consent_id uuid references public.consents (id) on delete restrict,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint assessments_consent_to_start check (status in ('not_started', 'abandoned') or consent_id is not null),
  constraint assessments_completed_at check ((status = 'completed') = (completed_at is not null))
);

comment on table public.assessments is 'HU011: evaluaciones (paciente, test y versión, modo, estado, consentimiento). RLS por dueño, evaluador asignado y superusuario.';

create index assessments_patient_id_idx on public.assessments (patient_id);
create index assessments_evaluator_id_idx on public.assessments (evaluator_id);
create index assessments_test_id_idx on public.assessments (test_id);
create index assessments_consent_id_idx on public.assessments (consent_id);

-- Keeps an assessment honest: a published test and its version, a consent of the same
-- patient, start/end stamps, and who it belongs to never changes.
create or replace function private.guard_assessment ()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  test_row public.tests%rowtype;
begin
  if tg_op = 'INSERT' then
    select * into test_row from public.tests where id = new.test_id;
    if test_row.status is distinct from 'published' then
      raise exception 'test_not_published' using errcode = 'P0001';
    end if;
    new.test_version := test_row.version;
  else
    if new.test_id <> old.test_id or new.test_version <> old.test_version or new.patient_id <> old.patient_id then
      raise exception 'assessment_identity_locked' using errcode = 'P0001';
    end if;
  end if;

  if new.consent_id is not null and not exists (
    select 1 from public.consents c where c.id = new.consent_id and c.patient_id = new.patient_id
  ) then
    raise exception 'consent_of_another_patient' using errcode = 'P0001';
  end if;

  if new.status = 'in_progress' and new.started_at is null then new.started_at := now(); end if;
  if new.status = 'completed' and new.completed_at is null then new.completed_at := now(); end if;
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function private.guard_assessment () from public, anon, authenticated;

create trigger assessments_guard
before insert or update on public.assessments
for each row execute function private.guard_assessment ();

create trigger assessments_audit
after insert or update or delete on public.assessments
for each row execute function private.audit ();

-- TK-S2-03: who may read an assessment and what hangs from it (answers, notes…).
create or replace function private.can_access_assessment (assessment uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.assessments a
    where a.id = assessment
      and (
        a.patient_id = (select auth.uid())
        or private.is_evaluator_of(a.patient_id)
        or private.is_superuser()
      )
  );
$$;

grant execute on function private.can_access_assessment (uuid) to authenticated, service_role;

alter table public.assessments enable row level security;

revoke all on public.assessments from anon;

create policy "assessments_select"
on public.assessments for select to authenticated
using (
  patient_id = (select auth.uid())
  or (select private.is_evaluator_of(patient_id))
  or (select private.is_superuser())
);

create policy "assessments_insert_owner_or_evaluator"
on public.assessments for insert to authenticated
with check (
  status <> 'completed'
  and (patient_id = (select auth.uid()) or (select private.is_evaluator_of(patient_id)))
);

create policy "assessments_update_owner_or_evaluator"
on public.assessments for update to authenticated
using (
  status <> 'completed'
  and (patient_id = (select auth.uid()) or (select private.is_evaluator_of(patient_id)))
)
with check (patient_id = (select auth.uid()) or (select private.is_evaluator_of(patient_id)));

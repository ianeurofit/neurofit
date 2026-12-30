-- HU012 RF-05: a clinical observation per section of an assessment, by its evaluator. Only the
-- evaluator assigned to the patient writes it; that evaluator and the superuser read it. The
-- patient never reads it (no policy for them), nor does any API answer for `user` include it.
create table public.section_notes (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  section_id uuid not null references public.test_sections (id) on delete restrict,
  evaluator_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  note text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint section_notes_one_per_evaluator unique (assessment_id, section_id, evaluator_id),
  constraint section_notes_note_length check (char_length(note) between 1 and 2000)
);

comment on table public.section_notes is 'HU012: observación clínica por sección y evaluador; nunca visible para el paciente.';

create index section_notes_section_id_idx on public.section_notes (section_id);
create index section_notes_evaluator_id_idx on public.section_notes (evaluator_id);

-- The section belongs to the test of the assessment; a note never moves.
create or replace function private.guard_section_note ()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.assessment_id <> old.assessment_id or new.section_id <> old.section_id or new.evaluator_id <> old.evaluator_id then
      raise exception 'section_note_identity_locked' using errcode = 'P0001';
    end if;
    new.updated_at = now();
    return new;
  end if;

  if not exists (
    select 1 from public.assessments a join public.test_sections s on s.test_id = a.test_id
    where a.id = new.assessment_id and s.id = new.section_id
  ) then
    raise exception 'section_not_in_test' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke execute on function private.guard_section_note () from public, anon, authenticated;

create trigger section_notes_guard
before insert or update on public.section_notes
for each row execute function private.guard_section_note ();

create trigger section_notes_audit
after insert or update or delete on public.section_notes
for each row execute function private.audit ();

alter table public.section_notes enable row level security;

revoke all on public.section_notes from anon;

-- Whether the current user is the evaluator assigned to the patient of the assessment.
create or replace function private.is_evaluator_of_assessment (assessment uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.assessments a
    where a.id = assessment and private.is_evaluator_of(a.patient_id)
  );
$$;

grant execute on function private.is_evaluator_of_assessment (uuid) to authenticated, service_role;

create policy "section_notes_select"
on public.section_notes for select to authenticated
using (
  (evaluator_id = (select auth.uid()) and (select private.is_evaluator_of_assessment(assessment_id)))
  or (select private.is_superuser())
);

create policy "section_notes_insert"
on public.section_notes for insert to authenticated
with check (evaluator_id = (select auth.uid()) and (select private.is_evaluator_of_assessment(assessment_id)));

create policy "section_notes_update"
on public.section_notes for update to authenticated
using (evaluator_id = (select auth.uid()) and (select private.is_evaluator_of_assessment(assessment_id)))
with check (evaluator_id = (select auth.uid()) and (select private.is_evaluator_of_assessment(assessment_id)));

create policy "section_notes_delete"
on public.section_notes for delete to authenticated
using (evaluator_id = (select auth.uid()) and (select private.is_evaluator_of_assessment(assessment_id)));

-- HU014: answers, with traceability. One answer per question and assessment; every change
-- keeps the previous version in answer_history. Read: patient owner, assigned evaluator or
-- superuser (private.can_access_assessment). Write: owner or assigned evaluator while the
-- assessment is not completed. The AI writes with the service role on the server (HU016).
create type public.answer_source as enum ('form', 'conversation', 'evaluator');
create type public.answer_state as enum ('answered', 'declined', 'not_applicable');

create table public.answers (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete restrict,
  value jsonb,
  state public.answer_state not null default 'answered',
  score numeric,
  source public.answer_source not null default 'form',
  confidence numeric,
  evidence text,
  needs_confirmation boolean not null default false,
  answered_by uuid references public.profiles (id) on delete set null default auth.uid(),
  answered_at timestamptz not null default now(),
  constraint answers_assessment_question_key unique (assessment_id, question_id),
  -- specs §5: the value is stored as { "v": … }.
  constraint answers_value_shape check (value is null or (jsonb_typeof(value) = 'object' and value ? 'v')),
  constraint answers_answered_has_value check (state <> 'answered' or value is not null),
  constraint answers_confidence_range check (confidence is null or confidence between 0 and 1)
);

comment on table public.answers is 'HU014: respuestas (valor {v}, estado, puntaje, fuente, confianza, evidencia). RLS por private.can_access_assessment.';

create index answers_question_id_idx on public.answers (question_id);
create index answers_answered_by_idx on public.answers (answered_by);

create table public.answer_history (
  id bigint generated always as identity primary key,
  answer_id uuid not null,
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete restrict,
  value jsonb,
  state public.answer_state not null,
  score numeric,
  source public.answer_source not null,
  confidence numeric,
  evidence text,
  needs_confirmation boolean not null default false,
  answered_by uuid references public.profiles (id) on delete set null,
  answered_at timestamptz,
  replaced_at timestamptz not null default now()
);

comment on table public.answer_history is 'HU014: cada versión anterior de una respuesta (trigger before update de answers). Nadie la escribe a mano.';

create index answer_history_answer_id_idx on public.answer_history (answer_id);
create index answer_history_assessment_id_idx on public.answer_history (assessment_id);

-- Who may write the answers of an assessment: its owner or the assigned evaluator, while
-- it is not completed.
create or replace function private.can_write_assessment (assessment uuid)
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
      and a.status <> 'completed'
      and (a.patient_id = (select auth.uid()) or private.is_evaluator_of(a.patient_id))
  );
$$;

grant execute on function private.can_write_assessment (uuid) to authenticated, service_role;

-- The question belongs to the test of the assessment, and the answer never moves to another
-- assessment or question. On update, the previous version goes to answer_history.
create or replace function private.guard_answer ()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.assessment_id <> old.assessment_id or new.question_id <> old.question_id then
      raise exception 'answer_identity_locked' using errcode = 'P0001';
    end if;
    insert into public.answer_history
      (answer_id, assessment_id, question_id, value, state, score, source, confidence, evidence, needs_confirmation, answered_by, answered_at)
    values
      (old.id, old.assessment_id, old.question_id, old.value, old.state, old.score, old.source, old.confidence, old.evidence, old.needs_confirmation, old.answered_by, old.answered_at);
    return new;
  end if;

  if not exists (
    select 1 from public.assessments a join public.questions q on q.test_id = a.test_id
    where a.id = new.assessment_id and q.id = new.question_id
  ) then
    raise exception 'question_not_in_test' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke execute on function private.guard_answer () from public, anon, authenticated;

create trigger answers_guard
before insert or update on public.answers
for each row execute function private.guard_answer ();

alter table public.answers enable row level security;
alter table public.answer_history enable row level security;

revoke all on public.answers, public.answer_history from anon;

create policy "answers_select"
on public.answers for select to authenticated
using ((select private.can_access_assessment(assessment_id)));

create policy "answers_insert"
on public.answers for insert to authenticated
with check ((select private.can_write_assessment(assessment_id)));

create policy "answers_update"
on public.answers for update to authenticated
using ((select private.can_write_assessment(assessment_id)))
with check ((select private.can_write_assessment(assessment_id)));

-- Read like the answers; only the trigger (security definer) writes.
create policy "answer_history_select"
on public.answer_history for select to authenticated
using ((select private.can_access_assessment(assessment_id)));

-- HU016: the conversation of an assessment, its messages and what the assistant did with them.
-- The patient or the assigned evaluator open a conversation and write their own messages;
-- the state, the assistant's messages and the events are written only by the server.
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null unique references public.assessments (id) on delete cascade,
  state jsonb not null default '{}'::jsonb check (jsonb_typeof(state) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.conversations is 'HU016: una conversación por evaluación, con su estado para retomarla.';

create trigger conversations_touch_updated_at
before update on public.conversations
for each row execute function private.touch_updated_at ();

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'tool')),
  content text not null default '',
  tool_calls jsonb,
  created_at timestamptz not null default now()
);

comment on table public.messages is 'HU016: mensajes de la conversación.';

create index messages_conversation_id_idx on public.messages (conversation_id, created_at);

create table public.extraction_events (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  message_id uuid references public.messages (id) on delete cascade,
  question_id uuid references public.questions (id) on delete restrict,
  action text not null check (action in
    ('saved', 'updated', 'needs_confirmation', 'not_answered', 'rejected', 'escalated', 'finished', 'finish_rejected')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

comment on table public.extraction_events is 'HU016: cada guardado, corrección o rechazo del asistente, con el mensaje de origen.';

create index extraction_events_assessment_id_idx on public.extraction_events (assessment_id, created_at);
create index extraction_events_message_id_idx on public.extraction_events (message_id);
create index extraction_events_question_id_idx on public.extraction_events (question_id);

alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.extraction_events enable row level security;

revoke all on public.conversations, public.messages, public.extraction_events from anon, authenticated;
grant select on public.conversations, public.messages, public.extraction_events to authenticated;
grant insert (assessment_id) on public.conversations to authenticated;
grant insert (conversation_id, role, content) on public.messages to authenticated;
grant select, insert, update, delete on public.conversations, public.messages, public.extraction_events to service_role;

create policy "conversations_select"
on public.conversations for select to authenticated
using (private.can_access_assessment (assessment_id));

create policy "conversations_insert_owner_or_evaluator"
on public.conversations for insert to authenticated
with check (private.can_write_assessment (assessment_id));

create policy "messages_select"
on public.messages for select to authenticated
using (exists (
  select 1 from public.conversations c
  where c.id = conversation_id and private.can_access_assessment (c.assessment_id)
));

create policy "messages_insert_own_words"
on public.messages for insert to authenticated
with check (role = 'user' and exists (
  select 1 from public.conversations c
  where c.id = conversation_id and private.can_write_assessment (c.assessment_id)
));

-- specs: the events are for the assigned evaluator and the superuser, not for the patient.
create policy "extraction_events_select"
on public.extraction_events for select to authenticated
using ((select private.is_superuser()) or exists (
  select 1 from public.assessments a
  where a.id = assessment_id and private.is_evaluator_of (a.patient_id)
));

-- HU025: deleting the data of a patient also deletes their conversations.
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

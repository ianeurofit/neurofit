-- HU016: who reads and writes conversations, messages and extraction events, and that
-- deleting the data of a patient (HU025) takes their words with it.
begin;

select plan(13);

select has_table('public', 'conversations', 'conversations exists');
select has_table('public', 'messages', 'messages exists');
select has_table('public', 'extraction_events', 'extraction_events exists');

insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-0000000016a1', 'patient16@test.local'),
  ('c0000000-0000-0000-0000-0000000016a2', 'other16@test.local'),
  ('c0000000-0000-0000-0000-0000000016b1', 'evaluator16@test.local');
update public.profiles set role = 'evaluator' where id = 'c0000000-0000-0000-0000-0000000016b1';
insert into public.evaluator_patients (evaluator_id, patient_id)
values ('c0000000-0000-0000-0000-0000000016b1', 'c0000000-0000-0000-0000-0000000016a1');
insert into public.tests (id, code, title, version, status)
values ('c0000000-0000-0000-0000-000000001601', 'PGTAP16', '{"es":"Prueba"}', 1, 'published');
insert into public.consents (id, patient_id, version)
values ('c0000000-0000-0000-0000-000000001602', 'c0000000-0000-0000-0000-0000000016a1', '1.0.0');
insert into public.assessments (id, test_id, patient_id, status, consent_id)
values ('c0000000-0000-0000-0000-000000001603', 'c0000000-0000-0000-0000-000000001601', 'c0000000-0000-0000-0000-0000000016a1', 'in_progress', 'c0000000-0000-0000-0000-000000001602');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000016a1","role":"authenticated"}', true);
select lives_ok($$insert into public.conversations (assessment_id) values ('c0000000-0000-0000-0000-000000001603')$$, 'the patient opens the conversation');
select lives_ok($$insert into public.messages (conversation_id, role, content) select id, 'user', 'duermo poco' from public.conversations$$, 'and writes a message');
select throws_ok($$insert into public.messages (conversation_id, role, content) select id, 'assistant', 'soy el asistente' from public.conversations$$, '42501', null, 'nobody speaks for the assistant');
select throws_ok($$update public.conversations set state = '{"retries":0}'$$, '42501', null, 'nobody changes the state by hand');
select throws_ok($$insert into public.extraction_events (assessment_id, action) values ('c0000000-0000-0000-0000-000000001603', 'saved')$$, '42501', null, 'only the server writes events');

select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000016a2","role":"authenticated"}', true);
select is((select count(*)::int from public.messages), 0, 'another patient reads nothing');

reset role;
set local role service_role;
insert into public.extraction_events (assessment_id, message_id, action, payload)
select 'c0000000-0000-0000-0000-000000001603', id, 'saved', '{"evidence":"duermo poco"}' from public.messages where content = 'duermo poco';
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000016a1","role":"authenticated"}', true);
select is((select count(*)::int from public.extraction_events), 0, 'the patient does not read the events');
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000016b1","role":"authenticated"}', true);
select is((select count(*)::int from public.extraction_events where assessment_id = 'c0000000-0000-0000-0000-000000001603'), 1, 'the assigned evaluator does');
reset role;

select public.anonymize_patient('c0000000-0000-0000-0000-0000000016a1');
select is((select count(*)::int from public.conversations where assessment_id = 'c0000000-0000-0000-0000-000000001603'), 0, 'deleting the data removes the conversation');
select is((select count(*)::int from public.extraction_events where assessment_id = 'c0000000-0000-0000-0000-000000001603'), 0, 'and the events that quote it');

select * from finish();
rollback;

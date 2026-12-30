-- HU019: the alerts are for the assigned evaluator and the superuser; the server writes them.
begin;

select plan(9);

select has_table('public', 'safety_events', 'safety_events exists');

insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-0000000019a1', 'patient19@test.local'),
  ('c0000000-0000-0000-0000-0000000019b1', 'evaluator19@test.local'),
  ('c0000000-0000-0000-0000-0000000019b2', 'stranger19@test.local');
update public.profiles set role = 'evaluator' where id in ('c0000000-0000-0000-0000-0000000019b1', 'c0000000-0000-0000-0000-0000000019b2');
insert into public.evaluator_patients (evaluator_id, patient_id)
values ('c0000000-0000-0000-0000-0000000019b1', 'c0000000-0000-0000-0000-0000000019a1');
insert into public.tests (id, code, title, version, status)
values ('c0000000-0000-0000-0000-000000001901', 'PGTAP19', '{"es":"Prueba"}', 1, 'published');
insert into public.consents (id, patient_id, version)
values ('c0000000-0000-0000-0000-000000001902', 'c0000000-0000-0000-0000-0000000019a1', '1.0.0');
insert into public.assessments (id, test_id, patient_id, status, consent_id)
values ('c0000000-0000-0000-0000-000000001903', 'c0000000-0000-0000-0000-000000001901', 'c0000000-0000-0000-0000-0000000019a1', 'in_progress', 'c0000000-0000-0000-0000-000000001902');
insert into public.conversations (id, assessment_id) values ('c0000000-0000-0000-0000-000000001904', 'c0000000-0000-0000-0000-000000001903');
insert into public.messages (id, conversation_id, role, content) values ('c0000000-0000-0000-0000-000000001905', 'c0000000-0000-0000-0000-000000001904', 'user', 'x');

set local role service_role;
insert into public.safety_events (assessment_id, message_id, reason) values ('c0000000-0000-0000-0000-000000001903', 'c0000000-0000-0000-0000-000000001905', 'self_harm');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000019a1","role":"authenticated"}', true);
select is((select count(*)::int from public.safety_events), 0, 'the patient does not read the alerts');
select throws_ok($$insert into public.safety_events (assessment_id, reason) values ('c0000000-0000-0000-0000-000000001903', 'other')$$, '42501', null, 'only the server creates them');

select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000019b2","role":"authenticated"}', true);
select is((select count(*)::int from public.safety_events), 0, 'another evaluator reads nothing');

select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000019b1","role":"authenticated"}', true);
select is((select count(*)::int from public.safety_events), 1, 'the assigned evaluator reads it');
select throws_ok($$update public.safety_events set reason = 'other'$$, '42501', null, 'the alert itself is not editable');
select throws_ok($$update public.safety_events set reviewed_at = now(), reviewed_by = 'c0000000-0000-0000-0000-0000000019b2'$$, '42501', null, 'nobody signs a review for someone else');
select lives_ok($$update public.safety_events set reviewed_at = now(), reviewed_by = 'c0000000-0000-0000-0000-0000000019b1'$$, 'and marks it reviewed');
reset role;

select public.anonymize_patient('c0000000-0000-0000-0000-0000000019a1');
select is((select count(*)::int from public.safety_events where assessment_id = 'c0000000-0000-0000-0000-000000001903'), 0, 'deleting the data removes the alerts');

select * from finish();
rollback;

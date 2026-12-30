-- HU019 CA-05: the conversations stay for the review of the authorised team.
begin;

select plan(2);

insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-0000000119a1', 'patient119@test.local'),
  ('c0000000-0000-0000-0000-0000000119b1', 'evaluator119@test.local'),
  ('c0000000-0000-0000-0000-0000000119b2', 'stranger119@test.local');
update public.profiles set role = 'evaluator' where id in ('c0000000-0000-0000-0000-0000000119b1', 'c0000000-0000-0000-0000-0000000119b2');
insert into public.evaluator_patients (evaluator_id, patient_id)
values ('c0000000-0000-0000-0000-0000000119b1', 'c0000000-0000-0000-0000-0000000119a1');
insert into public.tests (id, code, title, version, status)
values ('c0000000-0000-0000-0000-000000011901', 'PGTAP119', '{"es":"Prueba"}', 1, 'published');
insert into public.consents (id, patient_id, version)
values ('c0000000-0000-0000-0000-000000011902', 'c0000000-0000-0000-0000-0000000119a1', '1.0.0');
insert into public.assessments (id, test_id, patient_id, status, consent_id)
values ('c0000000-0000-0000-0000-000000011903', 'c0000000-0000-0000-0000-000000011901', 'c0000000-0000-0000-0000-0000000119a1', 'in_progress', 'c0000000-0000-0000-0000-000000011902');
insert into public.conversations (id, assessment_id) values ('c0000000-0000-0000-0000-000000011904', 'c0000000-0000-0000-0000-000000011903');
insert into public.messages (id, conversation_id, role, content) values ('c0000000-0000-0000-0000-000000011905', 'c0000000-0000-0000-0000-000000011904', 'user', 'x');

insert into auth.users (id, email) values ('c0000000-0000-0000-0000-0000000119c1', 'super119@test.local');
update public.profiles set role = 'superuser' where id = 'c0000000-0000-0000-0000-0000000119c1';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000119c1","role":"authenticated"}', true);
select is((select count(*)::int from public.messages where conversation_id = 'c0000000-0000-0000-0000-000000011904'), 1, 'T-HU019-06 the superuser reads the messages of any assessment');
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000119b2","role":"authenticated"}', true);
select is((select count(*)::int from public.messages where conversation_id = 'c0000000-0000-0000-0000-000000011904'), 0, 'an evaluator without the patient does not');

select * from finish();
rollback;

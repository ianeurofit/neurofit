-- HU023: approved templates are clinical configuration; reminders belong to their patient.
begin;

select plan(11);

select has_table('public', 'recommendation_templates', 'recommendation_templates exists');
select has_table('public', 'reminders', 'reminders exists');
select is(
  (select count(*)::int from public.recommendation_templates where status = 'approved'), 24,
  'the 8 modifiable factors have a template at 30, 60 and 90 days'
);

insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-0000000023b1', 'patient23@test.local'),
  ('c0000000-0000-0000-0000-0000000023b2', 'patient23-other@test.local');
insert into public.tests (id, code, title) values ('95000000-0000-0000-0000-000000000023', 'HU023_PLAN', '{"es":"Plan"}');
update public.tests set status = 'published' where id = '95000000-0000-0000-0000-000000000023';
insert into public.consents (id, patient_id, version) values ('97000000-0000-0000-0000-000000000023', 'c0000000-0000-0000-0000-0000000023b1', '1.0.0');
insert into public.assessments (id, test_id, patient_id, consent_id, status) values
  ('98000000-0000-0000-0000-000000000023', '95000000-0000-0000-0000-000000000023', 'c0000000-0000-0000-0000-0000000023b1', '97000000-0000-0000-0000-000000000023', 'completed');

set local role service_role;
select lives_ok(
  $$insert into public.reminders (patient_id, assessment_id, due_at) values ('c0000000-0000-0000-0000-0000000023b1', '98000000-0000-0000-0000-000000000023', now() + interval '30 days')$$,
  'service_role schedules a reminder'
);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000023b1","role":"authenticated"}', true);
select is((select count(*)::int from public.reminders), 1, 'the patient reads their reminders');
select lives_ok($$update public.reminders set enabled = false$$, 'the patient turns a reminder off');
select is((select enabled from public.reminders), false, 'it stays off');
select throws_ok($$update public.reminders set due_at = now()$$, '42501', null, 'the patient cannot move it');
select is((select count(*)::int from public.recommendation_templates), 0, 'a patient does not read the templates');

select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000023b2","role":"authenticated"}', true);
select is((select count(*)::int from public.reminders), 0, 'another patient reads 0 reminders');
update public.reminders set enabled = true;
reset role;
select is((select enabled from public.reminders), false, 'and cannot change them');

select * from finish();
rollback;

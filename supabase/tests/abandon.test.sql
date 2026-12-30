-- HU018 CA-04: an assessment in progress without activity for 30 days is marked abandoned.
begin;

select plan(6);

insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-0000000018a1', 'idle18@test.local'),
  ('c0000000-0000-0000-0000-0000000018a2', 'answers18@test.local'),
  ('c0000000-0000-0000-0000-0000000018a3', 'talks18@test.local');
insert into public.tests (id, code, title, version, status)
values ('c0000000-0000-0000-0000-000000001801', 'PGTAP18', '{"es":"Prueba"}', 1, 'draft');
insert into public.test_sections (id, test_id, code, title, domain, position)
values ('c0000000-0000-0000-0000-0000000018e1', 'c0000000-0000-0000-0000-000000001801', 'S1', '{"es":"Sección"}', 'dat', 1);
insert into public.questions (id, test_id, section_id, code, prompt, type, position)
values ('c0000000-0000-0000-0000-0000000018f1', 'c0000000-0000-0000-0000-000000001801', 'c0000000-0000-0000-0000-0000000018e1', 'Q_001', '{"es":"¿?"}', 'open_text', 1);
update public.tests set status = 'published' where id = 'c0000000-0000-0000-0000-000000001801';
insert into public.consents (id, patient_id, version) values
  ('c0000000-0000-0000-0000-0000000018c1', 'c0000000-0000-0000-0000-0000000018a1', '1.0.0'),
  ('c0000000-0000-0000-0000-0000000018c2', 'c0000000-0000-0000-0000-0000000018a2', '1.0.0'),
  ('c0000000-0000-0000-0000-0000000018c3', 'c0000000-0000-0000-0000-0000000018a3', '1.0.0');
insert into public.assessments (id, test_id, patient_id, status, consent_id)
select ('c0000000-0000-0000-0000-00000000180' || n)::uuid, 'c0000000-0000-0000-0000-000000001801',
  ('c0000000-0000-0000-0000-0000000018a' || n)::uuid, 'in_progress', ('c0000000-0000-0000-0000-0000000018c' || n)::uuid
from generate_series(2, 3) n;
insert into public.assessments (id, test_id, patient_id, status, consent_id)
values ('c0000000-0000-0000-0000-000000001811', 'c0000000-0000-0000-0000-000000001801', 'c0000000-0000-0000-0000-0000000018a1', 'in_progress', 'c0000000-0000-0000-0000-0000000018c1');

-- All three were last touched 31 days ago (the guard would stamp today).
alter table public.assessments disable trigger assessments_guard;
update public.assessments set updated_at = now() - interval '31 days' where test_id = 'c0000000-0000-0000-0000-000000001801';
alter table public.assessments enable trigger assessments_guard;

-- One has a recent message.
insert into public.conversations (id, assessment_id) values ('c0000000-0000-0000-0000-0000000018d3', 'c0000000-0000-0000-0000-000000001803');
insert into public.messages (conversation_id, role, content) values ('c0000000-0000-0000-0000-0000000018d3', 'user', 'x');

-- Another has a recent answer.
insert into public.answers (assessment_id, question_id, value, state, source)
values ('c0000000-0000-0000-0000-000000001802', 'c0000000-0000-0000-0000-0000000018f1', '{"v":"x"}', 'answered', 'form');

set local role authenticated;
select throws_ok($$select private.abandon_stale_assessments()$$, '42501', null, 'nobody signed in may run it');
reset role;

select ok(private.abandon_stale_assessments() >= 1, 'it marks the stale ones');
select is((select status::text from public.assessments where id = 'c0000000-0000-0000-0000-000000001811'), 'abandoned', 'without activity: abandoned');
select is((select status::text from public.assessments where id = 'c0000000-0000-0000-0000-000000001802'), 'in_progress', 'a recent answer keeps it open');
select is((select status::text from public.assessments where id = 'c0000000-0000-0000-0000-000000001803'), 'in_progress', 'a recent message keeps it open');
select is((select count(*)::int from cron.job where jobname = 'abandon-stale-assessments'), 1, 'it runs every day');

select * from finish();
rollback;

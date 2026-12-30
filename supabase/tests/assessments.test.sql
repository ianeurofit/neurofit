-- HU012: an evaluator answers on behalf of an assigned patient only. One not assigned reads
-- nothing of the assessment and cannot write in it (T-HU012-03); RLS is the last word.
begin;

select plan(7);

insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-0000000012a1', 'patient12@test.local'),
  ('a0000000-0000-0000-0000-0000000012e1', 'evaluator12-in@test.local'),
  ('a0000000-0000-0000-0000-0000000012e2', 'evaluator12-out@test.local');
update public.profiles set role = 'user' where id = 'c0000000-0000-0000-0000-0000000012a1';
update public.profiles set role = 'evaluator' where id in ('a0000000-0000-0000-0000-0000000012e1', 'a0000000-0000-0000-0000-0000000012e2');
insert into public.evaluator_patients (evaluator_id, patient_id) values ('a0000000-0000-0000-0000-0000000012e1', 'c0000000-0000-0000-0000-0000000012a1');
insert into public.tests (id, code, title) values ('90000000-0000-0000-0000-000000000012', 'HU012_TEST', '{"es":"Evaluador"}');
insert into public.test_sections (id, test_id, code, title, domain, position) values
  ('91000000-0000-0000-0000-000000000012', '90000000-0000-0000-0000-000000000012', 'MEM', '{"es":"Memoria"}', 'memory', 1);
insert into public.questions (id, test_id, section_id, code, prompt, type, position) values
  ('92000000-0000-0000-0000-000000000001', '90000000-0000-0000-0000-000000000012', '91000000-0000-0000-0000-000000000012', 'MEM_001', '{"es":"¿Olvidas?"}', 'true_false', 1),
  ('92000000-0000-0000-0000-000000000002', '90000000-0000-0000-0000-000000000012', '91000000-0000-0000-0000-000000000012', 'MEM_002', '{"es":"¿Repites?"}', 'true_false', 2);
update public.tests set status = 'published' where id = '90000000-0000-0000-0000-000000000012';
insert into public.consents (id, patient_id, version) values ('93000000-0000-0000-0000-000000000012', 'c0000000-0000-0000-0000-0000000012a1', '1.0.0');
insert into public.assessments (id, test_id, patient_id, consent_id, status) values
  ('94000000-0000-0000-0000-000000000012', '90000000-0000-0000-0000-000000000012', 'c0000000-0000-0000-0000-0000000012a1', '93000000-0000-0000-0000-000000000012', 'in_progress');
insert into public.answers (assessment_id, question_id, value, state, source, answered_by) values
  ('94000000-0000-0000-0000-000000000012', '92000000-0000-0000-0000-000000000001', '{"v":true}', 'answered', 'form', 'c0000000-0000-0000-0000-0000000012a1');

set local role authenticated;

-- T-HU012-03: an evaluator not assigned to the patient sees nothing and writes nothing.
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-0000000012e2","role":"authenticated"}', true);
select is((select count(*)::int from public.answers where assessment_id = '94000000-0000-0000-0000-000000000012'), 0, 'T-HU012-03 a not assigned evaluator reads 0 answers');
select is((select count(*)::int from public.assessments where id = '94000000-0000-0000-0000-000000000012'), 0, 'T-HU012-03 nor the assessment');
select throws_ok(
  $$insert into public.answers (assessment_id, question_id, value, state, source) values ('94000000-0000-0000-0000-000000000012', '92000000-0000-0000-0000-000000000002', '{"v":false}', 'answered', 'evaluator')$$,
  '42501', null, 'T-HU012-03 a not assigned evaluator cannot answer'
);

-- CA-01 / CA-03: the assigned evaluator reads the answers of the patient and answers as evaluator.
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-0000000012e1","role":"authenticated"}', true);
select is((select count(*)::int from public.answers where assessment_id = '94000000-0000-0000-0000-000000000012'), 1, 'the assigned evaluator reads the answers of the patient');
select lives_ok(
  $$insert into public.answers (assessment_id, question_id, value, state, source) values ('94000000-0000-0000-0000-000000000012', '92000000-0000-0000-0000-000000000002', '{"v":false}', 'answered', 'evaluator')$$,
  'the assigned evaluator answers on behalf of the patient'
);
select results_eq(
  $$select source::text, answered_by from public.answers where question_id = '92000000-0000-0000-0000-000000000002'$$,
  $$values ('evaluator'::text, 'a0000000-0000-0000-0000-0000000012e1'::uuid)$$,
  'RF-03 the answer keeps source evaluator and the evaluator as its author'
);

-- CA-04: the patient sees both answers, each with its source.
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000012a1","role":"authenticated"}', true);
select results_eq(
  $$select source::text from public.answers where assessment_id = '94000000-0000-0000-0000-000000000012' order by source::text$$,
  $$values ('evaluator'::text), ('form'::text)$$,
  'the answers of the patient and of the evaluator are told apart by their source'
);

select * from finish();
rollback;

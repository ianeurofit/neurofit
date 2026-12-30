-- HU020 / HU022: the results of an assessment. Its patient, the assigned evaluator and the
-- superuser read them; only service_role writes them; recalculating adds a row.
begin;

select plan(11);

select has_table('public', 'assessment_results', 'assessment_results exists');
select is((select relrowsecurity from pg_class where oid = 'public.assessment_results'::regclass), true, 'RLS is on for assessment_results');

insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-0000000022b1', 'patient22@test.local'),
  ('c0000000-0000-0000-0000-0000000022b2', 'patient22-other@test.local'),
  ('a0000000-0000-0000-0000-0000000022f1', 'evaluator22-in@test.local'),
  ('a0000000-0000-0000-0000-0000000022f2', 'evaluator22-out@test.local'),
  ('d0000000-0000-0000-0000-0000000022d1', 'admin22@test.local');
update public.profiles set role = 'evaluator' where id in ('a0000000-0000-0000-0000-0000000022f1', 'a0000000-0000-0000-0000-0000000022f2');
update public.profiles set role = 'superuser' where id = 'd0000000-0000-0000-0000-0000000022d1';
insert into public.evaluator_patients (evaluator_id, patient_id) values ('a0000000-0000-0000-0000-0000000022f1', 'c0000000-0000-0000-0000-0000000022b1');
insert into public.tests (id, code, title) values ('95000000-0000-0000-0000-000000000022', 'HU022_RESULTS', '{"es":"Resultados"}');
update public.tests set status = 'published' where id = '95000000-0000-0000-0000-000000000022';
insert into public.consents (id, patient_id, version) values ('97000000-0000-0000-0000-000000000022', 'c0000000-0000-0000-0000-0000000022b1', '1.0.0');
insert into public.assessments (id, test_id, patient_id, consent_id, status) values
  ('98000000-0000-0000-0000-000000000022', '95000000-0000-0000-0000-000000000022', 'c0000000-0000-0000-0000-0000000022b1', '97000000-0000-0000-0000-000000000022', 'completed');

set local role service_role;
select lives_ok(
  $$insert into public.assessment_results (assessment_id, brain_index, completeness, model_version, alert_level) values ('98000000-0000-0000-0000-000000000022', '{"overall":12}', 1, '1.0.0', 'green')$$,
  'service_role writes a result'
);
select lives_ok(
  $$insert into public.assessment_results (assessment_id, brain_index, completeness, model_version) values ('98000000-0000-0000-0000-000000000022', '{"overall":14}', 1, '1.1.0')$$,
  'recalculating adds another row'
);
select throws_ok(
  $$insert into public.assessment_results (assessment_id, completeness, model_version) values ('98000000-0000-0000-0000-000000000022', 1.2, '1.0.0')$$,
  '23514', null, 'completeness is between 0 and 1'
);

set local role authenticated;

select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000022b1","role":"authenticated"}', true);
select is((select count(*)::int from public.assessment_results), 2, 'the patient reads their results');
select throws_ok(
  $$insert into public.assessment_results (assessment_id, completeness, model_version) values ('98000000-0000-0000-0000-000000000022', 1, '9')$$,
  '42501', null, 'the patient cannot write a result'
);

select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000022b2","role":"authenticated"}', true);
select is((select count(*)::int from public.assessment_results), 0, 'another patient reads 0 results');

select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-0000000022f1","role":"authenticated"}', true);
select is((select count(*)::int from public.assessment_results), 2, 'the assigned evaluator reads them');

select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-0000000022f2","role":"authenticated"}', true);
select is((select count(*)::int from public.assessment_results), 0, 'a not assigned evaluator reads 0 results');

select set_config('request.jwt.claims', '{"sub":"d0000000-0000-0000-0000-0000000022d1","role":"authenticated"}', true);
select throws_ok(
  $$update public.assessment_results set model_version = 'x'$$,
  '42501', null, 'T-HU010-04 not even the superuser changes a stored result'
);

select * from finish();
rollback;

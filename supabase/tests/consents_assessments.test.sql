-- TK-S2-01…03: the shared migrations of consents and assessments (structure and guards).
-- The behaviour tests of each story are written in HU002 (consents) and HU012 (access).
begin;

select plan(26);

-- TK-S2-01 · consent_versions and consents
select has_table('public', 'consent_versions', 'consent_versions exists');
select has_table('public', 'consents', 'consents exists');
select col_is_pk('public', 'consent_versions', 'version', 'a consent version is identified by its version');
select fk_ok('public', 'consents', 'version', 'public', 'consent_versions', 'version', 'a consent points to its version');
select is(
  (select bool_and(relrowsecurity) from pg_class where oid in ('public.consent_versions'::regclass, 'public.consents'::regclass)),
  true, 'RLS is on for consent_versions and consents'
);

-- TK-S2-02 · enums and assessments
select enum_has_labels('public', 'assessment_status', array['not_started', 'in_progress', 'completed', 'abandoned'], 'assessment_status');
select enum_has_labels('public', 'assessment_mode', array['form', 'conversation', 'mixed'], 'assessment_mode');
select has_table('public', 'assessments', 'assessments exists');
select columns_are('public', 'assessments', array[
  'id', 'test_id', 'test_version', 'patient_id', 'evaluator_id', 'mode', 'status', 'consent_id',
  'started_at', 'completed_at', 'created_at', 'updated_at'
], 'assessments has the columns of specs §7.3');
select fk_ok('public', 'assessments', 'consent_id', 'public', 'consents', 'id', 'an assessment points to its consent');
select is((select relrowsecurity from pg_class where oid = 'public.assessments'::regclass), true, 'RLS is on for assessments');

-- TK-S2-03 · access helper
select has_function('private', 'can_access_assessment', array['uuid'], 'private.can_access_assessment exists');

-- Fixtures: a patient, their evaluator, another evaluator, a superuser and a published test.
insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-0000000000c1', 'patient-s2@test.local'),
  ('c0000000-0000-0000-0000-0000000000c2', 'other-patient-s2@test.local'),
  ('a0000000-0000-0000-0000-0000000000e1', 'evaluator-s2@test.local'),
  ('a0000000-0000-0000-0000-0000000000e2', 'stranger-s2@test.local'),
  ('d0000000-0000-0000-0000-0000000000f1', 'admin-s2@test.local');
update public.profiles set role = 'user' where id in ('c0000000-0000-0000-0000-0000000000c1', 'c0000000-0000-0000-0000-0000000000c2');
update public.profiles set role = 'evaluator' where id in ('a0000000-0000-0000-0000-0000000000e1', 'a0000000-0000-0000-0000-0000000000e2');
update public.profiles set role = 'superuser' where id = 'd0000000-0000-0000-0000-0000000000f1';
insert into public.evaluator_patients (evaluator_id, patient_id) values ('a0000000-0000-0000-0000-0000000000e1', 'c0000000-0000-0000-0000-0000000000c1');
insert into public.tests (id, code, title, status, version) values ('70000000-0000-0000-0000-000000000001', 'S2_TEST', '{"es":"Test S2"}', 'published', 3);
insert into public.tests (id, code, title) values ('70000000-0000-0000-0000-000000000002', 'S2_DRAFT', '{"es":"Borrador S2"}');
insert into public.consent_versions (version, body) values ('9.9.9', '{"noDiagnosis":{"es":"a","en":"a"}}');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);

select is((select count(*)::int from public.consent_versions where version = '9.9.9'), 1, 'a patient reads the consent text');
select lives_ok(
  $$insert into public.consents (id, patient_id, version) values ('71000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-0000000000c1', '9.9.9')$$,
  'a patient accepts a consent for themselves'
);
select throws_ok(
  $$insert into public.consents (patient_id, version) values ('c0000000-0000-0000-0000-0000000000c2', '9.9.9')$$,
  '42501', null, 'a patient cannot accept a consent for someone else'
);
select throws_ok(
  $$insert into public.consent_versions (version, body) values ('9.9.10', '{}')$$,
  '42501', null, 'a patient cannot publish a consent version'
);

-- An assessment starts not_started, with the version of its test.
select lives_ok(
  $$insert into public.assessments (id, test_id, patient_id) values ('72000000-0000-0000-0000-000000000001', '70000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-0000000000c1')$$,
  'a patient starts an assessment of a published test'
);
select results_eq(
  $$select status::text, mode::text, test_version from public.assessments where id = '72000000-0000-0000-0000-000000000001'$$,
  $$values ('not_started'::text, 'form'::text, 3)$$,
  'it starts not_started, in form mode, with the version of the test'
);
select throws_ok(
  $$insert into public.assessments (test_id, patient_id) values ('70000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-0000000000c1')$$,
  'P0001', 'test_not_published', 'an assessment needs a published test'
);
-- HU002 CA-05: no in_progress without a consent.
select throws_ok(
  $$update public.assessments set status = 'in_progress' where id = '72000000-0000-0000-0000-000000000001'$$,
  '23514', null, 'an assessment cannot be in progress without a consent'
);
select lives_ok(
  $$update public.assessments set consent_id = '71000000-0000-0000-0000-000000000001', status = 'in_progress' where id = '72000000-0000-0000-0000-000000000001'$$,
  'with its consent it goes in progress'
);
select is(private.can_access_assessment('72000000-0000-0000-0000-000000000001'), true, 'the owner can access the assessment');

-- The assigned evaluator reads it; another evaluator and another patient do not.
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true);
select is((select count(*)::int from public.assessments where id = '72000000-0000-0000-0000-000000000001'), 1, 'the assigned evaluator reads the assessment');
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-0000000000e2","role":"authenticated"}', true);
select is(private.can_access_assessment('72000000-0000-0000-0000-000000000001'), false, 'an evaluator not assigned cannot access it');
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000000c2","role":"authenticated"}', true);
select is((select count(*)::int from public.assessments), 0, 'another patient sees no assessment');
select set_config('request.jwt.claims', '{"sub":"d0000000-0000-0000-0000-0000000000f1","role":"authenticated"}', true);
select is((select count(*)::int from public.assessments where id = '72000000-0000-0000-0000-000000000001'), 1, 'a superuser reads every assessment');

select * from finish();
rollback;

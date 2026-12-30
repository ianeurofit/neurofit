-- HU012 RF-05: a clinical note per section and evaluator. Only the assigned evaluator writes it;
-- it and the superuser read it; the patient never does (T-HU012-06).
begin;

select plan(12);

select has_table('public', 'section_notes', 'section_notes exists');
select is((select relrowsecurity from pg_class where oid = 'public.section_notes'::regclass), true, 'RLS is on for section_notes');

insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-0000000012b1', 'patient12n@test.local'),
  ('a0000000-0000-0000-0000-0000000012f1', 'evaluator12n-in@test.local'),
  ('a0000000-0000-0000-0000-0000000012f2', 'evaluator12n-out@test.local'),
  ('d0000000-0000-0000-0000-0000000012d1', 'admin12n@test.local');
update public.profiles set role = 'user' where id = 'c0000000-0000-0000-0000-0000000012b1';
update public.profiles set role = 'evaluator' where id in ('a0000000-0000-0000-0000-0000000012f1', 'a0000000-0000-0000-0000-0000000012f2');
update public.profiles set role = 'superuser' where id = 'd0000000-0000-0000-0000-0000000012d1';
insert into public.evaluator_patients (evaluator_id, patient_id) values ('a0000000-0000-0000-0000-0000000012f1', 'c0000000-0000-0000-0000-0000000012b1');
insert into public.tests (id, code, title) values
  ('95000000-0000-0000-0000-000000000012', 'HU012_NOTES', '{"es":"Notas"}'),
  ('95000000-0000-0000-0000-000000000013', 'HU012_OTHER', '{"es":"Otro"}');
insert into public.test_sections (id, test_id, code, title, domain, position) values
  ('96000000-0000-0000-0000-000000000012', '95000000-0000-0000-0000-000000000012', 'MEM', '{"es":"Memoria"}', 'memory', 1),
  ('96000000-0000-0000-0000-000000000013', '95000000-0000-0000-0000-000000000013', 'MEM', '{"es":"Memoria"}', 'memory', 1);
insert into public.questions (test_id, section_id, code, prompt, type, position) values
  ('95000000-0000-0000-0000-000000000012', '96000000-0000-0000-0000-000000000012', 'MEM_001', '{"es":"¿Olvidas?"}', 'true_false', 1);
update public.tests set status = 'published' where id = '95000000-0000-0000-0000-000000000012';
insert into public.consents (id, patient_id, version) values ('97000000-0000-0000-0000-000000000012', 'c0000000-0000-0000-0000-0000000012b1', '1.0.0');
insert into public.assessments (id, test_id, patient_id, consent_id, status) values
  ('98000000-0000-0000-0000-000000000012', '95000000-0000-0000-0000-000000000012', 'c0000000-0000-0000-0000-0000000012b1', '97000000-0000-0000-0000-000000000012', 'in_progress');

set local role authenticated;

-- The assigned evaluator writes the note of a section of the assessment; it is theirs.
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-0000000012f1","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.section_notes (assessment_id, section_id, note) values ('98000000-0000-0000-0000-000000000012', '96000000-0000-0000-0000-000000000012', 'Se distrae con facilidad.')$$,
  'the assigned evaluator writes a section note'
);
select results_eq(
  $$select evaluator_id, note from public.section_notes where assessment_id = '98000000-0000-0000-0000-000000000012'$$,
  $$values ('a0000000-0000-0000-0000-0000000012f1'::uuid, 'Se distrae con facilidad.'::text)$$,
  'the note is stored with its evaluator'
);
select throws_ok(
  $$insert into public.section_notes (assessment_id, section_id, note) values ('98000000-0000-0000-0000-000000000012', '96000000-0000-0000-0000-000000000012', 'Otra')$$,
  '23505', null, 'one note per section and evaluator'
);
select throws_ok(
  $$insert into public.section_notes (assessment_id, section_id, note) values ('98000000-0000-0000-0000-000000000012', '96000000-0000-0000-0000-000000000013', 'Fuera')$$,
  'P0001', 'section_not_in_test', 'the section belongs to the test of the assessment'
);
select throws_ok(
  $$insert into public.section_notes (assessment_id, section_id, note) values ('98000000-0000-0000-0000-000000000012', '96000000-0000-0000-0000-000000000012', repeat('x', 2001))$$,
  '23514', null, 'a note has at most 2000 characters'
);

-- T-HU012-06: the patient reads no note and writes none.
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000012b1","role":"authenticated"}', true);
select is((select count(*)::int from public.section_notes), 0, 'T-HU012-06 user reads 0 section notes');
select throws_ok(
  $$insert into public.section_notes (assessment_id, section_id, note) values ('98000000-0000-0000-0000-000000000012', '96000000-0000-0000-0000-000000000012', 'Mía')$$,
  '42501', null, 'the patient cannot write a note'
);

-- A not assigned evaluator neither; the superuser reads it.
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-0000000012f2","role":"authenticated"}', true);
select is((select count(*)::int from public.section_notes), 0, 'a not assigned evaluator reads 0 notes');
select throws_ok(
  $$insert into public.section_notes (assessment_id, section_id, note) values ('98000000-0000-0000-0000-000000000012', '96000000-0000-0000-0000-000000000012', 'Ajena')$$,
  '42501', null, 'a not assigned evaluator cannot write a note'
);
select set_config('request.jwt.claims', '{"sub":"d0000000-0000-0000-0000-0000000012d1","role":"authenticated"}', true);
select is((select count(*)::int from public.section_notes), 1, 'the superuser reads the note');

select * from finish();
rollback;

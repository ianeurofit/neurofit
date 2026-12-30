-- HU014: answers and their history. A patient never reads nor writes the answers of another
-- (T-HU014-05); every change keeps the previous version in answer_history.
begin;

select plan(21);

select has_table('public', 'answers', 'answers exists');
select has_table('public', 'answer_history', 'answer_history exists');
select enum_has_labels('public', 'answer_source', array['form', 'conversation', 'evaluator'], 'answer_source');
select enum_has_labels('public', 'answer_state', array['answered', 'declined', 'not_applicable'], 'answer_state');
select is(
  (select bool_and(relrowsecurity) from pg_class where oid in ('public.answers'::regclass, 'public.answer_history'::regclass)),
  true, 'RLS is on for answers and answer_history'
);

-- Fixtures: patients A and B with an assessment each, B's evaluator, a published test.
insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-0000000014a1', 'patient-a14@test.local'),
  ('c0000000-0000-0000-0000-0000000014b1', 'patient-b14@test.local'),
  ('a0000000-0000-0000-0000-0000000014e1', 'evaluator-b14@test.local');
update public.profiles set role = 'user' where id in ('c0000000-0000-0000-0000-0000000014a1', 'c0000000-0000-0000-0000-0000000014b1');
update public.profiles set role = 'evaluator' where id = 'a0000000-0000-0000-0000-0000000014e1';
insert into public.evaluator_patients (evaluator_id, patient_id) values ('a0000000-0000-0000-0000-0000000014e1', 'c0000000-0000-0000-0000-0000000014b1');
insert into public.tests (id, code, title) values ('80000000-0000-0000-0000-000000000014', 'HU014_TEST', '{"es":"Respuestas"}');
insert into public.test_sections (id, test_id, code, title, domain, position) values
  ('81000000-0000-0000-0000-000000000014', '80000000-0000-0000-0000-000000000014', 'MEM', '{"es":"Memoria"}', 'memory', 1);
insert into public.questions (id, test_id, section_id, code, prompt, type, position) values
  ('82000000-0000-0000-0000-000000000001', '80000000-0000-0000-0000-000000000014', '81000000-0000-0000-0000-000000000014', 'MEM_001', '{"es":"¿Olvidas?"}', 'single_choice', 1),
  ('82000000-0000-0000-0000-000000000002', '80000000-0000-0000-0000-000000000014', '81000000-0000-0000-0000-000000000014', 'MEM_002', '{"es":"¿Cuéntanos?"}', 'open_text', 2);
insert into public.questions (id, test_id, section_id, code, prompt, type, position, active)
  values ('82000000-0000-0000-0000-000000000025', '80000000-0000-0000-0000-000000000014', '81000000-0000-0000-0000-000000000014', 'SUB_001', '{"es":"SUB"}', 'single_choice', 3, true);
update public.tests set status = 'published' where id = '80000000-0000-0000-0000-000000000014';
insert into public.consents (id, patient_id, version) values
  ('83000000-0000-0000-0000-0000000000a1', 'c0000000-0000-0000-0000-0000000014a1', '1.0.0'),
  ('83000000-0000-0000-0000-0000000000b1', 'c0000000-0000-0000-0000-0000000014b1', '1.0.0');
insert into public.assessments (id, test_id, patient_id, consent_id, status) values
  ('84000000-0000-0000-0000-0000000000a1', '80000000-0000-0000-0000-000000000014', 'c0000000-0000-0000-0000-0000000014a1', '83000000-0000-0000-0000-0000000000a1', 'in_progress'),
  ('84000000-0000-0000-0000-0000000000b1', '80000000-0000-0000-0000-000000000014', 'c0000000-0000-0000-0000-0000000014b1', '83000000-0000-0000-0000-0000000000b1', 'in_progress');
insert into public.answers (id, assessment_id, question_id, value, state, score, source) values
  ('85000000-0000-0000-0000-0000000000b1', '84000000-0000-0000-0000-0000000000b1', '82000000-0000-0000-0000-000000000001', '{"v":"often"}', 'answered', 3, 'form');

set local role authenticated;

-- T-HU014-05: patient A neither reads nor writes the answers of B.
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000014a1","role":"authenticated"}', true);
select is((select count(*)::int from public.answers where assessment_id = '84000000-0000-0000-0000-0000000000b1'), 0, 'T-HU014-05 patient A reads 0 answers of B');
select throws_ok(
  $$insert into public.answers (assessment_id, question_id, value, state, source) values ('84000000-0000-0000-0000-0000000000b1', '82000000-0000-0000-0000-000000000002', '{"v":"x"}', 'answered', 'form')$$,
  '42501', null, 'T-HU014-05 patient A cannot write in the assessment of B'
);
update public.answers set value = '{"v":"never"}' where id = '85000000-0000-0000-0000-0000000000b1';

-- A writes their own answer; the row is theirs and well-formed.
select lives_ok(
  $$insert into public.answers (assessment_id, question_id, value, state, score, source) values ('84000000-0000-0000-0000-0000000000a1', '82000000-0000-0000-0000-000000000001', '{"v":"often"}', 'answered', 3, 'form')$$,
  'patient A answers in their own assessment'
);
select throws_ok(
  $$insert into public.answers (assessment_id, question_id, value, state, source) values ('84000000-0000-0000-0000-0000000000a1', '82000000-0000-0000-0000-000000000001', '{"v":"again"}', 'answered', 'form')$$,
  '23505', null, 'T-HU013-06 a second answer to the same question is a uniqueness error'
);
-- HU013 RF-04: saving is an upsert on (assessment_id, question_id): one row, the old one in history.
select lives_ok(
  $$insert into public.answers (assessment_id, question_id, value, state, score, source)
    values ('84000000-0000-0000-0000-0000000000a1', '82000000-0000-0000-0000-000000000001', '{"v":"sometimes"}', 'answered', 2, 'form')
    on conflict (assessment_id, question_id) do update set value = excluded.value, score = excluded.score$$,
  'HU013 RF-04 saving again updates the same answer'
);
select results_eq(
  $$select count(*)::int, max(value ->> 'v') from public.answers where assessment_id = '84000000-0000-0000-0000-0000000000a1'$$,
  $$values (1, 'sometimes'::text)$$,
  'HU013 CA-04 still one answer, with the new value'
);
select throws_ok(
  $$insert into public.answers (assessment_id, question_id, value, state, source) values ('84000000-0000-0000-0000-0000000000a1', '82000000-0000-0000-0000-000000000002', '"suelto"', 'answered', 'form')$$,
  '23514', null, 'a value is stored as {"v": …}'
);

-- Every change keeps the previous version.
update public.answers set value = '{"v":"always"}', score = 4 where assessment_id = '84000000-0000-0000-0000-0000000000a1';
select results_eq(
  $$select h.value ->> 'v', h.score from public.answer_history h join public.answers a on a.id = h.answer_id where a.assessment_id = '84000000-0000-0000-0000-0000000000a1' order by h.id$$,
  $$values ('often'::text, 3::numeric), ('sometimes'::text, 2::numeric)$$,
  'answer_history keeps the previous version'
);
select throws_ok(
  $$insert into public.answer_history (answer_id, assessment_id, question_id, state, source) values (gen_random_uuid(), '84000000-0000-0000-0000-0000000000a1', '82000000-0000-0000-0000-000000000001', 'answered', 'form')$$,
  '42501', null, 'nobody writes answer_history by hand'
);

-- B's assigned evaluator reads B's answers and the untouched value; B sees their own.
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-0000000014e1","role":"authenticated"}', true);
select results_eq(
  $$select value ->> 'v' from public.answers where assessment_id = '84000000-0000-0000-0000-0000000000b1'$$,
  $$values ('often'::text)$$,
  'the assigned evaluator reads the answers of B, unchanged by A'
);
select is((select count(*)::int from public.answers where assessment_id = '84000000-0000-0000-0000-0000000000a1'), 0, 'the evaluator of B does not read the answers of A');

-- T-HU012-05: the evaluator edits the answer B gave on their own; the previous version is kept.
update public.answers set value = '{"v":"rarely"}', score = 1, source = 'evaluator', answered_by = 'a0000000-0000-0000-0000-0000000014e1'
where id = '85000000-0000-0000-0000-0000000000b1';
select results_eq(
  $$select value ->> 'v', source::text from public.answers where id = '85000000-0000-0000-0000-0000000000b1'$$,
  $$values ('rarely'::text, 'evaluator'::text)$$,
  'HU012 CA-04 the evaluator edits an answer of the patient'
);
select results_eq(
  $$select h.value ->> 'v', h.source::text, h.answered_by is null from public.answer_history h where h.answer_id = '85000000-0000-0000-0000-0000000000b1'$$,
  $$values ('often'::text, 'form'::text, true)$$,
  'T-HU012-05 the previous version (source form) is in answer_history'
);

-- A completed assessment cannot be written any more.
reset role;
update public.assessments set status = 'completed' where id = '84000000-0000-0000-0000-0000000000a1';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000014a1","role":"authenticated"}', true);
update public.answers set value = '{"v":"never"}' where assessment_id = '84000000-0000-0000-0000-0000000000a1';
select results_eq(
  $$select value ->> 'v' from public.answers where assessment_id = '84000000-0000-0000-0000-0000000000a1'$$,
  $$values ('always'::text)$$,
  'the answers of a completed assessment do not change'
);
select throws_ok(
  $$insert into public.answers (assessment_id, question_id, value, state, source) values ('84000000-0000-0000-0000-0000000000a1', '82000000-0000-0000-0000-000000000002', '{"v":"tarde"}', 'answered', 'form')$$,
  '42501', null, 'no new answer in a completed assessment'
);

-- T-HU025-03: an evaluator who is not assigned reads no SUB answers (nor any other).
reset role;
select set_config('request.jwt.claims', '', true);
insert into auth.users (id, email) values ('a0000000-0000-0000-0000-0000000025e9', 'evaluator-out25@test.local');
update public.profiles set role = 'evaluator' where id = 'a0000000-0000-0000-0000-0000000025e9';
insert into public.answers (assessment_id, question_id, value, state, source)
  values ('84000000-0000-0000-0000-0000000000b1', '82000000-0000-0000-0000-000000000025', '{"v":"yes"}', 'answered', 'form');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-0000000025e9","role":"authenticated"}', true);
select is((select count(*)::int from public.answers where question_id = '82000000-0000-0000-0000-000000000025'), 0, 'T-HU025-03 a not assigned evaluator reads 0 SUB answers');

select * from finish();
rollback;

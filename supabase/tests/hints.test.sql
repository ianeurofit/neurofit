-- HU033: hint review state, loading hints from docs/test-1-hints.md and keeping the approval
-- honest (an edited hint goes back to draft).
begin;

select plan(12);

insert into auth.users (id, email) values
  ('d0000000-0000-0000-0000-0000000000d3', 'admin33@test.local'),
  ('a0000000-0000-0000-0000-0000000000a3', 'evaluator33@test.local');
update public.profiles set role = 'superuser' where id = 'd0000000-0000-0000-0000-0000000000d3';
update public.profiles set role = 'evaluator' where id = 'a0000000-0000-0000-0000-0000000000a3';

insert into public.tests (id, code, title, created_by) values
  ('60000000-0000-0000-0000-000000000033', 'HU033_TEST', '{"es":"Pistas"}', 'd0000000-0000-0000-0000-0000000000d3');
insert into public.test_sections (id, test_id, code, title, domain, position) values
  ('61000000-0000-0000-0000-000000000033', '60000000-0000-0000-0000-000000000033', 'MEM', '{"es":"Memoria"}', 'memory', 1);
insert into public.questions (id, test_id, section_id, code, prompt, type, position) values
  ('62000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000000033', '61000000-0000-0000-0000-000000000033', 'MEM_001', '{"es":"¿Olvidas?"}', 'true_false', 1),
  ('62000000-0000-0000-0000-000000000002', '60000000-0000-0000-0000-000000000033', '61000000-0000-0000-0000-000000000033', 'MEM_002', '{"es":"¿Repites?"}', 'true_false', 2);

select has_column('public', 'questions', 'hint_status', 'questions.hint_status exists');
select is(
  (select hint_status::text from public.questions where id = '62000000-0000-0000-0000-000000000001'),
  'draft',
  'a new question starts with its hint in draft'
);
select throws_ok(
  $$update public.questions set conversational_hint = '"texto suelto"' where id = '62000000-0000-0000-0000-000000000001'$$,
  '23514', null,
  'a hint must be an object'
);

-- An evaluator cannot load hints (RLS: nothing changes).
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select is(
  public.import_hints('60000000-0000-0000-0000-000000000033', '[{"code":"MEM_001","conversational_hint":{"es":"x","en":"y"},"hint_status":"approved"}]'),
  0,
  'an evaluator changes no hint'
);

select set_config('request.jwt.claims', '{"sub":"d0000000-0000-0000-0000-0000000000d3","role":"authenticated"}', true);
select is(
  public.import_hints('60000000-0000-0000-0000-000000000033',
    '[{"code":"MEM_001","conversational_hint":{"es":"Averigua.","en":"Find out."},"hint_status":"approved"},
      {"code":"MEM_002","conversational_hint":{"es":"Pregunta.","en":"Ask."},"hint_status":"draft"},
      {"code":"GHOST","conversational_hint":{"es":"a","en":"b"},"hint_status":"draft"}]'),
  2,
  'a superuser loads the hints of the codes that exist'
);
select results_eq(
  $$select code, conversational_hint ->> 'en', hint_status::text from public.questions
    where test_id = '60000000-0000-0000-0000-000000000033' order by code$$,
  $$values ('MEM_001'::text, 'Find out.'::text, 'approved'::text), ('MEM_002'::text, 'Ask.'::text, 'draft'::text)$$,
  'hints and their status are stored'
);
select is(
  public.import_hints('60000000-0000-0000-0000-000000000033',
    '[{"code":"MEM_001","conversational_hint":{"es":"Averigua.","en":"Find out."},"hint_status":"approved"}]'),
  0,
  'loading the same hints again changes nothing'
);

-- CA-04: changing an approved hint sends it back to review.
update public.questions set conversational_hint = '{"es":"Averigua otra cosa.","en":"Find out."}'
where id = '62000000-0000-0000-0000-000000000001';
select is(
  (select hint_status::text from public.questions where id = '62000000-0000-0000-0000-000000000001'),
  'draft',
  'editing an approved hint returns it to draft'
);
update public.questions set hint_status = 'approved' where id = '62000000-0000-0000-0000-000000000001';
select is(
  (select hint_status::text from public.questions where id = '62000000-0000-0000-0000-000000000001'),
  'approved',
  'approving does not count as an edit'
);
select is(
  (select count(*)::int from public.audit_log where entity = 'questions' and entity_id = '62000000-0000-0000-0000-000000000001'
     and diff ? 'hint_status' and actor_id = 'd0000000-0000-0000-0000-0000000000d3'),
  3,
  'every change of the review state is audited with its actor'
);

-- A new version keeps the hints and their approval (v1 published first: one draft per code).
reset role;
update public.tests set status = 'published' where id = '60000000-0000-0000-0000-000000000033';
set local role authenticated;
select lives_ok(
  $$select public.create_test_version('{"code":"HU033_TEST","title":{"es":"Pistas"},"version":2,"sections":[{"code":"MEM","title":{"es":"Memoria"},"domain":"memory","position":1,
     "questions":[{"code":"MEM_001","prompt":{"es":"¿Olvidas?"},"type":"true_false","position":1,"conversational_hint":{"es":"a","en":"b"},"hint_status":"approved","options":[]}]}]}'::jsonb)$$,
  'create_test_version takes the hint status'
);
reset role;
select is(
  (select q.hint_status::text from public.questions q join public.tests t on t.id = q.test_id where t.code = 'HU033_TEST' and t.version = 2),
  'approved',
  'the copy keeps its approved hint'
);

select * from finish();
rollback;

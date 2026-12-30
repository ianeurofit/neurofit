-- HU032: conditions over several questions ("alguna de …") and conditions loaded by the
-- importer. The file only overwrites depends_on when it defines it.
begin;

select plan(7);

insert into auth.users (id, email) values ('d0000000-0000-0000-0000-0000000000d1', 'admin32@test.local');
update public.profiles set role = 'superuser' where id = 'd0000000-0000-0000-0000-0000000000d1';

insert into public.tests (id, code, title, created_by) values
  ('60000000-0000-0000-0000-000000000032', 'HU032_TEST', '{"es":"Condiciones"}', 'd0000000-0000-0000-0000-0000000000d1');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d0000000-0000-0000-0000-0000000000d1","role":"authenticated"}', true);

select lives_ok(
  $$select public.import_test('60000000-0000-0000-0000-000000000032',
    '[{"code":"FUNC","title":"Actividades"}]',
    '[{"section_code":"FUNC","code":"FUNC_001","doc_ref":null,"prompt":"Teléfono","type":"single_choice","config":{},"required":true,"direction":"higher_is_risk","is_draft_content":false,
       "options":[{"value":"independent","label":{"es":"Independiente"},"score":0,"is_exclusive":false},{"value":"needs_help","label":{"es":"Necesita ayuda"},"score":1,"is_exclusive":false}]},
      {"section_code":"FUNC","code":"FUNC_002","doc_ref":null,"prompt":"Transporte","type":"single_choice","config":{},"required":true,"direction":"higher_is_risk","is_draft_content":false,
       "options":[{"value":"independent","label":{"es":"Independiente"},"score":0,"is_exclusive":false},{"value":"needs_help","label":{"es":"Necesita ayuda"},"score":1,"is_exclusive":false}]},
      {"section_code":"FUNC","code":"FUNC_011","doc_ref":null,"prompt":"¿Es nuevo?","type":"true_false","config":{},"required":true,"direction":"higher_is_risk","is_draft_content":false,"options":[],
       "depends_on":{"questionCode":"FUNC_001","questionCodes":["FUNC_001","FUNC_002"],"op":"any_eq","value":"needs_help"}},
      {"section_code":"FUNC","code":"FUNC_012","doc_ref":null,"prompt":"¿Con qué?","type":"open_text","config":{},"required":true,"direction":"neutral","is_draft_content":false,"options":[]}]')$$,
  'an import writes a condition over several questions'
);

select is(
  (select depends_on from public.questions where test_id = '60000000-0000-0000-0000-000000000032' and code = 'FUNC_011'),
  '{"questionCode":"FUNC_001","questionCodes":["FUNC_001","FUNC_002"],"op":"any_eq","value":"needs_help"}'::jsonb,
  'the condition is stored as the file says'
);

-- A condition set in the app survives an import of a file that does not define conditions.
update public.questions set depends_on = '{"questionCode":"FUNC_011","op":"eq","value":true}'
where test_id = '60000000-0000-0000-0000-000000000032' and code = 'FUNC_012';

select lives_ok(
  $$select public.import_test('60000000-0000-0000-0000-000000000032', '[]',
    '[{"section_code":"FUNC","code":"FUNC_012","doc_ref":null,"prompt":"¿Con qué actividad?","type":"open_text","config":{},"required":true,"direction":"neutral","is_draft_content":false,"options":[]},
      {"section_code":"FUNC","code":"FUNC_011","doc_ref":null,"prompt":"¿Es nuevo?","type":"true_false","config":{},"required":true,"direction":"higher_is_risk","is_draft_content":false,"options":[],"depends_on":null}]')$$,
  'a reimport with and without depends_on'
);
select is(
  (select depends_on ->> 'questionCode' from public.questions where test_id = '60000000-0000-0000-0000-000000000032' and code = 'FUNC_012'),
  'FUNC_011',
  'without depends_on in the file the stored condition is kept'
);
select is(
  (select depends_on from public.questions where test_id = '60000000-0000-0000-0000-000000000032' and code = 'FUNC_011'),
  null,
  'depends_on null in the file removes the condition'
);

reset role;

select lives_ok(
  $$update public.questions set depends_on = '{"questionCode":"FUNC_001","questionCodes":["FUNC_001","FUNC_002"],"op":"any_eq","value":"needs_help"}'
    where test_id = '60000000-0000-0000-0000-000000000032' and code = 'FUNC_011'$$,
  'the shape check accepts a list of question codes'
);
select throws_ok(
  $$update public.questions set depends_on = '{"questionCode":"FUNC_001","questionCodes":["FUNC_001","bad code"],"op":"any_eq","value":"needs_help"}'
    where test_id = '60000000-0000-0000-0000-000000000032' and code = 'FUNC_011'$$,
  '23514',
  null,
  'the shape check rejects an invalid code in the list'
);

select * from finish();
rollback;

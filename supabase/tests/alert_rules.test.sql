-- HU036: the initial alerts of the Test 1 live in the database (alert_rules), seeded by the
-- migration, readable and editable only by a superuser (HU010 edits them).
begin;

select plan(11);

select has_type('public', 'alert_level', 'the alert_level enum exists');
select enum_has_labels('public', 'alert_level', array['green', 'yellow', 'orange', 'red'], 'alert levels from green to red');
select has_table('public', 'alert_rules', 'alert_rules exists');

-- T-HU036-05: the two seeded rules are active.
select results_eq(
  $$select code, level::text, active from public.alert_rules where test_code = 'TEST_1' order by code$$,
  $$values ('NEW_FUNCTIONAL_LOSS'::text, 'orange'::text, true), ('RAPID_DECLINE'::text, 'orange'::text, true)$$,
  'T-HU036-05 RAPID_DECLINE and NEW_FUNCTIONAL_LOSS are seeded active and orange'
);
select is(
  (select expression from public.alert_rules where test_code = 'TEST_1' and code = 'RAPID_DECLINE'),
  '{"all":[{"code":"DAT_014","eq":"han_empeorado_rapidamente"}]}'::jsonb,
  'RAPID_DECLINE: DAT_014 = han_empeorado_rapidamente'
);
select is(
  (select expression from public.alert_rules where test_code = 'TEST_1' and code = 'NEW_FUNCTIONAL_LOSS'),
  '{"all":[{"code":"FUNC_011","eq":true},{"count":{"codes":["FUNC_001","FUNC_002","FUNC_003","FUNC_004","FUNC_005","FUNC_006","FUNC_007","FUNC_008","FUNC_009","FUNC_010"],"value":"needs_help","gte":2}}]}'::jsonb,
  'NEW_FUNCTIONAL_LOSS: FUNC_011 = true and at least 2 of FUNC_001..010 = needs_help'
);
select ok(
  (select bool_and(message ? 'es' and message ? 'en') from public.alert_rules where test_code = 'TEST_1'),
  'every seeded rule has its message in es and en'
);

select throws_ok(
  $$insert into public.alert_rules (test_code, code, level, expression, message) values ('TEST_1', 'BAD', 'red', '"x"', '{"es":"a"}')$$,
  '23514', null,
  'an expression must be an object'
);

insert into auth.users (id, email) values
  ('d0000000-0000-0000-0000-0000000000d6', 'admin36@test.local'),
  ('a0000000-0000-0000-0000-0000000000a6', 'evaluator36@test.local');
update public.profiles set role = 'superuser' where id = 'd0000000-0000-0000-0000-0000000000d6';
update public.profiles set role = 'evaluator' where id = 'a0000000-0000-0000-0000-0000000000a6';

-- The rules are clinical configuration: an evaluator neither reads nor changes them.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-0000000000a6","role":"authenticated"}', true);
select is((select count(*)::int from public.alert_rules), 0, 'an evaluator reads no rule');
update public.alert_rules set active = false where code = 'RAPID_DECLINE';

-- CA-04: a superuser edits a threshold without touching the code.
select set_config('request.jwt.claims', '{"sub":"d0000000-0000-0000-0000-0000000000d6","role":"authenticated"}', true);
select is(
  (select active from public.alert_rules where test_code = 'TEST_1' and code = 'RAPID_DECLINE'),
  true,
  'the evaluator could not switch the rule off'
);
update public.alert_rules
set expression = jsonb_set(expression, '{all,1,count,gte}', '3')
where test_code = 'TEST_1' and code = 'NEW_FUNCTIONAL_LOSS';
select is(
  (select (expression #>> '{all,1,count,gte}')::int from public.alert_rules where test_code = 'TEST_1' and code = 'NEW_FUNCTIONAL_LOSS'),
  3,
  'a superuser changes a threshold in the database'
);

select * from finish();
rollback;

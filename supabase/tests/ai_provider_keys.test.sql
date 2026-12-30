-- HU045: the superuser sets and removes keys; nobody reads them back but the server.
begin;

select plan(9);

insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-0000000045d1', 'evaluator45k@test.local'),
  ('c0000000-0000-0000-0000-0000000045e1', 'super45k@test.local');
update public.profiles set role = 'evaluator' where id = 'c0000000-0000-0000-0000-0000000045d1';
update public.profiles set role = 'superuser' where id = 'c0000000-0000-0000-0000-0000000045e1';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000045d1","role":"authenticated"}', true);
select throws_ok($$select public.set_ai_key('pgtap', 'sk-evaluator-0000')$$, '42501', null, 'an evaluator cannot set a key');

select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000045e1","role":"authenticated"}', true);
select lives_ok($$select public.set_ai_key('pgtap', 'sk-first-key-1111')$$, 'the superuser sets a key');
select lives_ok($$select public.set_ai_key('pgtap', 'sk-second-key-2222')$$, 'and replaces it');
select is((select hint from public.ai_provider_keys where provider = 'pgtap'), '2222', 'the section sees only the last characters');
select throws_ok($$select * from public.read_ai_keys()$$, '42501', null, 'not even the superuser reads a key back');

reset role;
set local role service_role;
select is((select secret from public.read_ai_keys() where provider = 'pgtap'), 'sk-second-key-2222', 'the server reads it');
reset role;

select is((select count(*)::int from public.audit_log where entity = 'ai_provider_keys' and (diff::text like '%first-key%' or diff::text like '%second-key%')), 0, 'the audit never holds a key');

set local role authenticated;
select lives_ok($$select public.delete_ai_key('pgtap')$$, 'the superuser removes it');
reset role;
select is((select count(*)::int from vault.secrets where name = 'ai_key_pgtap'), 0, 'and the secret goes with it');

select * from finish();
rollback;

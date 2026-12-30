-- HU010: only the superuser manages the scoring model; a published version never changes.
begin;

select plan(7);

select has_table('public', 'scoring_models', 'scoring_models exists');

insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-0000000010b1', 'patient10@test.local'),
  ('d0000000-0000-0000-0000-0000000010d1', 'admin10@test.local');
update public.profiles set role = 'superuser' where id = 'd0000000-0000-0000-0000-0000000010d1';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d0000000-0000-0000-0000-0000000010d1","role":"authenticated"}', true);

select lives_ok($$insert into public.scoring_models (test_code, document) values ('HU010_T', '{}')$$, 'the superuser starts a draft');
select throws_ok($$insert into public.scoring_models (test_code, document) values ('HU010_T', '{}')$$, '23505', null, 'one draft per test');
select lives_ok($$update public.scoring_models set status = 'published', version = '1.0.0', published_at = now() where test_code = 'HU010_T'$$, 'the draft is published');
select throws_ok($$update public.scoring_models set document = '{"a":1}' where test_code = 'HU010_T'$$, '42501', null, 'a published version does not change');
select is(
  (select count(*)::int from public.audit_log where entity = 'scoring_models'
     and entity_id = (select id from public.scoring_models where test_code = 'HU010_T')), 2,
  'the draft and its publication are in the audit log'
);

select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000010b1","role":"authenticated"}', true);
select is((select count(*)::int from public.scoring_models), 0, 'a patient reads 0 models');

select * from finish();
rollback;

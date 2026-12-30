-- HU045: only the superuser reads and changes the AI configuration, and each change is audited.
begin;

select plan(7);

select has_table('public', 'ai_settings', 'ai_settings exists');

insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-0000000045a1', 'patient45@test.local'),
  ('c0000000-0000-0000-0000-0000000045b1', 'evaluator45@test.local'),
  ('c0000000-0000-0000-0000-0000000045c1', 'super45@test.local');
update public.profiles set role = 'evaluator' where id = 'c0000000-0000-0000-0000-0000000045b1';
update public.profiles set role = 'superuser' where id = 'c0000000-0000-0000-0000-0000000045c1';
delete from public.ai_settings;
insert into public.ai_settings (provider, model, region, retention_days) values ('anthropic', 'claude-opus-5-6', 'global', 30);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000045a1","role":"authenticated"}', true);
select is((select count(*)::int from public.ai_settings), 0, 'T-HU045-04 a user reads 0 rows');
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000045b1","role":"authenticated"}', true);
select is((select count(*)::int from public.ai_settings), 0, 'T-HU045-04 an evaluator reads 0 rows');
select throws_ok($$insert into public.ai_settings (provider, model, region, retention_days) values ('anthropic', 'x', 'global', 1)$$, '42501', null, 'an evaluator cannot write');

select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000045c1","role":"authenticated"}', true);
update public.ai_settings set model = 'claude-haiku-5-5';
select is((select model from public.ai_settings), 'claude-haiku-5-5', 'the superuser changes the model');
reset role;

select is((select count(*)::int from public.audit_log where entity = 'ai_settings' and action = 'update' and actor_id = 'c0000000-0000-0000-0000-0000000045c1'), 1, 'T-HU045-04 the change is audited with its author');
select throws_ok($$insert into public.ai_settings (provider, model, region, retention_days) values ('anthropic', 'x', 'global', 1)$$, '23505', null, 'there is only one configuration');

select * from finish();
rollback;

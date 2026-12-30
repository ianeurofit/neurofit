-- HU014 CA-04: a patient reads questions only through questions_public, which has no weight,
-- alert_rule, clinical_note nor score.
begin;

select plan(6);

insert into auth.users (id, email) values ('c0000000-0000-0000-0000-0000000014c1', 'patient-c14@test.local');
update public.profiles set role = 'user' where id = 'c0000000-0000-0000-0000-0000000014c1';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000014c1","role":"authenticated"}', true);

select throws_ok(
  $$select weight from public.questions_public limit 1$$,
  '42703', null, 'T-HU014-06 a user selecting weight in questions_public gets "column does not exist"'
);
select throws_ok($$select alert_rule from public.questions_public limit 1$$, '42703', null, 'no alert_rule');
select throws_ok($$select clinical_note from public.questions_public limit 1$$, '42703', null, 'no clinical_note');
select ok(
  not exists (select 1 from public.questions_public, jsonb_array_elements(options) o where o ? 'score'),
  'the options carry no score'
);
select is((select count(*)::int from public.questions), 0, 'a user reads nothing from questions directly');
select lives_ok($$select code, prompt, options from public.questions_public limit 1$$, 'a user reads the public columns');

select * from finish();
rollback;

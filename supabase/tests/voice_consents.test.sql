-- HU046 RF-06: the patient accepts that their voice goes to the AI provider.
begin;

select plan(7);

insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-0000000046a1', 'patient46@test.local'),
  ('c0000000-0000-0000-0000-0000000046a2', 'other46@test.local');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000046a1","role":"authenticated"}', true);
select lives_ok($$insert into public.voice_consents (patient_id, version) values ('c0000000-0000-0000-0000-0000000046a1', '1.0.0')$$, 'a patient accepts for themselves');
select throws_ok($$insert into public.voice_consents (patient_id, version) values ('c0000000-0000-0000-0000-0000000046a2', '1.0.0')$$, '42501', null, 'not for someone else');
select throws_ok($$update public.voice_consents set version = '2.0.0'$$, '42501', null, 'it is not edited');
select throws_ok($$delete from public.voice_consents$$, '42501', null, 'nor deleted by hand');

select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000046a2","role":"authenticated"}', true);
select is((select count(*)::int from public.voice_consents), 0, 'another person reads nothing');
reset role;

select is((select count(*)::int from public.audit_log where diff::text like '%0000000046a1%' and entity = 'voice_consents'), 1, 'the acceptance is audited');
select public.anonymize_patient('c0000000-0000-0000-0000-0000000046a1');
select is((select count(*)::int from public.voice_consents where patient_id = 'c0000000-0000-0000-0000-0000000046a1'), 0, 'deleting the data removes it');

select * from finish();
rollback;

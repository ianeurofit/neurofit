-- HU025: a patient sees their own requests; anonymising unlinks and empties, keeping choices.
begin;

select plan(13);

select has_table('public', 'data_requests', 'data_requests exists');

insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-0000000025a1', 'patient-a25@test.local'),
  ('c0000000-0000-0000-0000-0000000025b1', 'patient-b25@test.local');
insert into public.tests (id, code, title) values ('80000000-0000-0000-0000-000000000025', 'HU025_TEST', '{"es":"Privacidad"}');
insert into public.test_sections (id, test_id, code, title, domain, position) values
  ('81000000-0000-0000-0000-000000000025', '80000000-0000-0000-0000-000000000025', 'MEM', '{"es":"Memoria"}', 'memory', 1);
insert into public.questions (id, test_id, section_id, code, prompt, type, position) values
  ('82000000-0000-0000-0000-000000000251', '80000000-0000-0000-0000-000000000025', '81000000-0000-0000-0000-000000000025', 'MEM_001', '{"es":"¿Olvidas?"}', 'single_choice', 1),
  ('82000000-0000-0000-0000-000000000252', '80000000-0000-0000-0000-000000000025', '81000000-0000-0000-0000-000000000025', 'MEM_002', '{"es":"Cuéntanos"}', 'open_text', 2);
update public.tests set status = 'published' where id = '80000000-0000-0000-0000-000000000025';
insert into public.consents (id, patient_id, version) values ('83000000-0000-0000-0000-0000000000f5', 'c0000000-0000-0000-0000-0000000025a1', '1.0.0');
insert into public.assessments (id, test_id, patient_id, consent_id, status) values
  ('84000000-0000-0000-0000-000000000025', '80000000-0000-0000-0000-000000000025', 'c0000000-0000-0000-0000-0000000025a1', '83000000-0000-0000-0000-0000000000f5', 'in_progress');
insert into public.answers (assessment_id, question_id, value, state, score, source, evidence) values
  ('84000000-0000-0000-0000-000000000025', '82000000-0000-0000-0000-000000000251', '{"v":"often"}', 'answered', 3, 'form', 'Me lo dice mi esposa'),
  ('84000000-0000-0000-0000-000000000025', '82000000-0000-0000-0000-000000000252', '{"v":"Vivo en Medellín"}', 'answered', null, 'form', null);
insert into public.data_requests (patient_id, kind) values ('c0000000-0000-0000-0000-0000000025a1', 'delete');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000025b1","role":"authenticated"}', true);
select is((select count(*)::int from public.data_requests), 0, 'another patient reads 0 requests');
select throws_ok($$select public.anonymize_patient('c0000000-0000-0000-0000-0000000025a1')$$, '42501', null, 'a signed-in user cannot anonymise anyone');
select throws_ok($$insert into public.data_requests (patient_id, kind) values ('c0000000-0000-0000-0000-0000000025b1', 'delete')$$, '42501', null, 'only the server creates requests');

select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000025a1","role":"authenticated"}', true);
select is((select count(*)::int from public.data_requests), 1, 'the patient reads their request');

reset role;
select set_config('request.jwt.claims', '', true);
set local role service_role;
select lives_ok($$select public.anonymize_patient('c0000000-0000-0000-0000-0000000025a1')$$, 'the server anonymises the patient');
reset role;

select lives_ok($$delete from auth.users where id = 'c0000000-0000-0000-0000-0000000025a1'$$, 'the account can then be deleted');
select is((select patient_id from public.assessments where id = '84000000-0000-0000-0000-000000000025'), null, 'the assessment is unlinked and stays');
select is((select count(*)::int from public.answers where assessment_id = '84000000-0000-0000-0000-000000000025' and score = 3), 1, 'the choices and scores stay');
select is(
  (select count(*)::int from (
    select evidence, value from public.answers where assessment_id = '84000000-0000-0000-0000-000000000025'
    union all select evidence, value from public.answer_history where assessment_id = '84000000-0000-0000-0000-000000000025'
  ) rows where evidence is not null or value::text like '%Medell%'), 0,
  'no evidence nor free text is left, history included'
);
select is((select count(*)::int from public.consents where patient_id = 'c0000000-0000-0000-0000-0000000025a1'), 0, 'the consent is gone');
select is((select count(*)::int from public.audit_log where diff::text like '%c0000000-0000-0000-0000-0000000025a1%'), 0, 'the audit trail no longer names the patient');
select is((select patient_id from public.data_requests where kind = 'delete' and patient_id is null limit 1), null, 'the request stays without saying whose');

select * from finish();
rollback;

-- HU002: consents. Each patient sees only their own (T-HU002-08); the text in force is seeded
-- with the four required sections in es and en; a consent cannot be changed afterwards.
begin;

select plan(9);

-- RF-07: the seeded version in force has every required section in both languages.
select ok(
  (select count(*) = 1 from public.consent_versions where version = '1.0.0'),
  'version 1.0.0 of the consent is seeded'
);
select ok(
  (select bool_and(body -> s ->> 'es' <> '' and body -> s ->> 'en' <> '')
   from public.consent_versions, unnest(array['noDiagnosis', 'dataUse', 'aiProvider', 'rights']) as s
   where version = '1.0.0'),
  'the seeded text has noDiagnosis, dataUse, aiProvider and rights in es and en'
);

insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-0000000002a1', 'patient-a@test.local'),
  ('c0000000-0000-0000-0000-0000000002b1', 'patient-b@test.local'),
  ('a0000000-0000-0000-0000-0000000002e1', 'evaluator-02@test.local'),
  ('d0000000-0000-0000-0000-0000000002d1', 'admin-02@test.local');
update public.profiles set role = 'user' where id in ('c0000000-0000-0000-0000-0000000002a1', 'c0000000-0000-0000-0000-0000000002b1');
update public.profiles set role = 'evaluator' where id = 'a0000000-0000-0000-0000-0000000002e1';
update public.profiles set role = 'superuser' where id = 'd0000000-0000-0000-0000-0000000002d1';
insert into public.consent_versions (version, body, published_at) values ('0.9.0', '{"noDiagnosis":{"es":"a","en":"a"}}', now() - interval '1 year');
insert into public.consents (patient_id, version) values
  ('c0000000-0000-0000-0000-0000000002a1', '0.9.0'),
  ('c0000000-0000-0000-0000-0000000002a1', '1.0.0'),
  ('c0000000-0000-0000-0000-0000000002b1', '1.0.0');

set local role authenticated;

-- T-HU002-08: patient A only sees their own consents.
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000002a1","role":"authenticated"}', true);
select results_eq(
  $$select version from public.consents order by version$$,
  $$values ('0.9.0'::text), ('1.0.0'::text)$$,
  'T-HU002-08 patient A sees only their two consents'
);
select is(
  (select count(*)::int from public.consents where patient_id = 'c0000000-0000-0000-0000-0000000002b1'),
  0,
  'patient A does not see the consent of patient B'
);

-- A consent is a record: nobody changes or deletes it, not even its owner.
update public.consents set version = '0.9.0' where version = '1.0.0';
delete from public.consents;
select is((select count(*)::int from public.consents where version = '1.0.0'), 1, 'the owner can neither change nor delete a consent');

select throws_ok(
  $$insert into public.consents (patient_id, version) values ('c0000000-0000-0000-0000-0000000002a1', '1.0.0')$$,
  '23505', null, 'a patient accepts a version once'
);

-- An evaluator does not read consents; a superuser reads them all.
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-0000000002e1","role":"authenticated"}', true);
select is((select count(*)::int from public.consents), 0, 'an evaluator reads no consent');
select set_config('request.jwt.claims', '{"sub":"d0000000-0000-0000-0000-0000000002d1","role":"authenticated"}', true);
select is(
  (select count(*)::int from public.consents where patient_id in ('c0000000-0000-0000-0000-0000000002a1', 'c0000000-0000-0000-0000-0000000002b1')),
  3,
  'a superuser reads every consent'
);

-- The acceptance date is set by the database.
reset role;
select ok(
  (select bool_and(accepted_at > now() - interval '1 minute') from public.consents where patient_id = 'c0000000-0000-0000-0000-0000000002a1'),
  'accepted_at is the moment of the insert'
);

select * from finish();
rollback;

-- TK-S2-01 / HU002: informed consent. A version holds the text in es/en; a consent records
-- that a patient accepted a version, and when. Assessments point to the consent (TK-S2-02).
create table public.consent_versions (
  version text primary key,
  body jsonb not null,
  published_at timestamptz not null default now(),
  constraint consent_versions_version_format check (version ~ '^[0-9]+\.[0-9]+\.[0-9]+$'),
  constraint consent_versions_body_is_object check (jsonb_typeof(body) = 'object')
);

comment on table public.consent_versions is 'HU002: versiones del texto de consentimiento ({sección: {es, en}}). Todos leen; solo el superusuario publica.';

create table public.consents (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete cascade,
  version text not null references public.consent_versions (version) on delete restrict,
  accepted_at timestamptz not null default now(),
  constraint consents_patient_version_key unique (patient_id, version)
);

comment on table public.consents is 'HU002: aceptación del consentimiento por paciente y versión. Inmutable.';

create index consents_version_idx on public.consents (version);

-- The acceptance date is the moment of the insert: nobody back-dates a consent.
create or replace function private.stamp_consent ()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.accepted_at := now();
  return new;
end;
$$;

revoke execute on function private.stamp_consent () from public, anon, authenticated;

create trigger consents_stamp
before insert on public.consents
for each row execute function private.stamp_consent ();

create trigger consent_versions_audit
after insert or update or delete on public.consent_versions
for each row execute function private.audit ();

create trigger consents_audit
after insert or update or delete on public.consents
for each row execute function private.audit ();

alter table public.consent_versions enable row level security;
alter table public.consents enable row level security;

revoke all on public.consent_versions, public.consents from anon;

-- Every signed-in person reads the text: a patient must see it before accepting.
create policy "consent_versions_select"
on public.consent_versions for select to authenticated
using (true);

create policy "consent_versions_write_superuser"
on public.consent_versions for all to authenticated
using ((select private.is_superuser()))
with check ((select private.is_superuser()));

-- The patient reads and creates only their own consents; a superuser reads all. Nobody
-- changes or deletes one (no update/delete policies).
create policy "consents_select"
on public.consents for select to authenticated
using (patient_id = (select auth.uid()) or (select private.is_superuser()));

create policy "consents_insert_own"
on public.consents for insert to authenticated
with check (patient_id = (select auth.uid()));

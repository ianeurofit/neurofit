-- HU010: the versions of the scoring model. One draft per test collects the superuser's
-- changes; publishing gives it a version and from then on it never changes (CA-03).
create table public.scoring_models (
  id uuid primary key default gen_random_uuid(),
  test_code text not null,
  version text,
  document jsonb not null check (jsonb_typeof(document) = 'object'),
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  constraint scoring_models_published_has_version check (status = 'draft' or (version is not null and published_at is not null)),
  constraint scoring_models_version_key unique (test_code, version)
);

comment on table public.scoring_models is 'HU010: versiones del modelo de puntuación. Solo el superusuario lee y escribe; una versión publicada no cambia.';

create unique index scoring_models_one_draft_key on public.scoring_models (test_code) where status = 'draft';

create function private.keep_published_scoring_model ()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'published' then
    raise exception 'a published scoring model does not change' using errcode = '42501';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

revoke execute on function private.keep_published_scoring_model () from public, anon, authenticated;

create trigger scoring_models_keep_published
before update or delete on public.scoring_models
for each row execute function private.keep_published_scoring_model ();

create trigger scoring_models_touch_updated_at
before update on public.scoring_models
for each row execute function private.touch_updated_at ();

create trigger scoring_models_audit
after insert or update or delete on public.scoring_models
for each row execute function private.audit ();

alter table public.scoring_models enable row level security;

revoke all on public.scoring_models from anon;

create policy "scoring_models_all_superuser"
on public.scoring_models for all to authenticated
using ((select private.is_superuser()))
with check ((select private.is_superuser()));

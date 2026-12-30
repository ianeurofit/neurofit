-- HU045: the provider, model and retention of the assistant. One row; the key is never here.
create table public.ai_settings (
  id uuid primary key default gen_random_uuid(),
  singleton boolean not null default true unique check (singleton),
  provider text not null check (provider <> ''),
  model text not null check (model <> ''),
  region text not null check (region <> ''),
  retention_days integer not null check (retention_days >= 0),
  active boolean not null default false,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

comment on table public.ai_settings is 'HU045: configuración del proveedor de IA (una fila). Solo el superusuario; la clave vive en el servidor.';

create trigger ai_settings_touch_updated_at
before update on public.ai_settings
for each row execute function private.touch_updated_at ();

create trigger ai_settings_audit
after insert or update or delete on public.ai_settings
for each row execute function private.audit ();

alter table public.ai_settings enable row level security;

revoke all on public.ai_settings from anon, authenticated;
grant select, insert, update on public.ai_settings to authenticated;
grant select, insert, update, delete on public.ai_settings to service_role;

-- The server writes with the superuser's session, so the audit says who changed it.
create policy "ai_settings_all_superuser"
on public.ai_settings for all to authenticated
using ((select private.is_superuser()))
with check ((select private.is_superuser()));

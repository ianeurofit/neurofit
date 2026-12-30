-- HU045 CA-03: the API keys the superuser types in the section. Encrypted in Supabase Vault;
-- the table only says that there is one and how it ends.
create table public.ai_provider_keys (
  id uuid primary key default gen_random_uuid(),
  provider text not null unique check (provider ~ '^[a-z]{2,30}$'),
  hint text not null check (char_length(hint) <= 4),
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

comment on table public.ai_provider_keys is 'HU045: qué proveedores tienen clave guardada. La clave está cifrada en vault.secrets.';

create trigger ai_provider_keys_audit
after insert or update or delete on public.ai_provider_keys
for each row execute function private.audit ();

alter table public.ai_provider_keys enable row level security;

revoke all on public.ai_provider_keys from anon, authenticated;
grant select on public.ai_provider_keys to authenticated, service_role;

create policy "ai_provider_keys_select_superuser"
on public.ai_provider_keys for select to authenticated
using ((select private.is_superuser()));

create function public.set_ai_key (p_provider text, p_secret text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  secret_id uuid;
begin
  if not private.is_superuser() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_secret is null or char_length(p_secret) < 8 or char_length(p_secret) > 500 then
    raise exception 'invalid key' using errcode = '22023';
  end if;

  insert into public.ai_provider_keys (provider, hint, updated_by)
  values (p_provider, right(p_secret, 4), auth.uid())
  on conflict (provider) do update set hint = excluded.hint, updated_by = excluded.updated_by, updated_at = now();

  select id into secret_id from vault.secrets where name = 'ai_key_' || p_provider;
  if secret_id is null then
    perform vault.create_secret(p_secret, 'ai_key_' || p_provider);
  else
    perform vault.update_secret(secret_id, p_secret);
  end if;
end;
$$;

create function public.delete_ai_key (p_provider text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_superuser() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  delete from vault.secrets where name = 'ai_key_' || p_provider;
  delete from public.ai_provider_keys where provider = p_provider;
end;
$$;

create function public.read_ai_keys ()
returns table (provider text, secret text)
language sql
stable
security definer
set search_path = ''
as $$
  select k.provider, s.decrypted_secret
  from public.ai_provider_keys k
  join vault.decrypted_secrets s on s.name = 'ai_key_' || k.provider;
$$;

revoke execute on function public.set_ai_key (text, text), public.delete_ai_key (text), public.read_ai_keys () from public, anon, authenticated;
grant execute on function public.set_ai_key (text, text), public.delete_ai_key (text) to authenticated;
grant execute on function public.read_ai_keys () to service_role;

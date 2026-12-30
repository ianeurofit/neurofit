-- HU036: the initial alerts of the Test 1. The rules and their thresholds are data, so the
-- clinical team edits them (HU010) without changing code (CA-04).
--
-- A rule belongs to a test by its code, not its id: every version of TEST_1 (HU007) uses the
-- same rules, and the seed does not need the test to be loaded yet.
--
-- expression grammar (evaluated by shared/utils/alerts.ts):
--   { "all": [expr, ...] } | { "any": [expr, ...] }
--   { "code": "Q", "eq": value } | { "code": "Q", "in": [value, ...] }
--   { "count": { "codes": ["Q", ...], "value": value, "gte": n } }

create type public.alert_level as enum ('green', 'yellow', 'orange', 'red');

create table public.alert_rules (
  id uuid primary key default gen_random_uuid(),
  test_code text not null,
  code text not null,
  level public.alert_level not null,
  expression jsonb not null,
  message jsonb not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint alert_rules_code_format check (code ~ '^[A-Z0-9_]{3,60}$'),
  constraint alert_rules_expression_is_node check (
    jsonb_typeof(expression) = 'object' and expression ?| array['all', 'any', 'code', 'count']
  ),
  constraint alert_rules_message_has_es check (
    jsonb_typeof(message) = 'object' and char_length(btrim(coalesce(message ->> 'es', ''))) > 0
  ),
  constraint alert_rules_test_code_key unique (test_code, code)
);

comment on table public.alert_rules is 'HU036: reglas de alerta por test (expresión jsonb, nivel y mensaje {es, en}). Solo el superusuario lee y escribe.';

create trigger alert_rules_touch_updated_at
before update on public.alert_rules
for each row execute function private.touch_updated_at ();

create trigger alert_rules_audit
after insert or update or delete on public.alert_rules
for each row execute function private.audit ();

alter table public.alert_rules enable row level security;

revoke all on public.alert_rules from anon;

-- Clinical configuration: only a superuser. Results are computed on the server (HU020).
create policy "alert_rules_all_superuser"
on public.alert_rules for all to authenticated
using ((select private.is_superuser()))
with check ((select private.is_superuser()));

insert into public.alert_rules (test_code, code, level, expression, message) values
  (
    'TEST_1', 'RAPID_DECLINE', 'orange',
    '{"all":[{"code":"DAT_014","eq":"han_empeorado_rapidamente"}]}',
    '{"es":"Los cambios en memoria o concentración han empeorado rápidamente. Conviene una valoración prioritaria.",
      "en":"The changes in memory or concentration have worsened quickly. A priority review is advised."}'
  ),
  (
    'TEST_1', 'NEW_FUNCTIONAL_LOSS', 'orange',
    '{"all":[{"code":"FUNC_011","eq":true},{"count":{"codes":["FUNC_001","FUNC_002","FUNC_003","FUNC_004","FUNC_005","FUNC_006","FUNC_007","FUNC_008","FUNC_009","FUNC_010"],"value":"needs_help","gte":2}}]}',
    '{"es":"Dificultades nuevas en el último año: necesita ayuda en al menos dos actividades de la vida diaria.",
      "en":"New difficulties in the last year: needs help with at least two daily activities."}'
  );

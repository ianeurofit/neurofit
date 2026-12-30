-- HU020 / HU022: the results of an assessment. Only service_role writes them (the server
-- computes them); recalculating adds a row, so a stored result never changes. Whoever can
-- read the assessment reads them.
create table public.assessment_results (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  findings jsonb not null default '[]'::jsonb,
  risk_factors jsonb not null default '[]'::jsonb,
  brain_index jsonb,
  recommendation_plan jsonb,
  alert_level public.alert_level,
  completeness numeric not null check (completeness between 0 and 1),
  model_version text not null,
  generated_at timestamptz not null default now()
);

comment on table public.assessment_results is 'HU020-HU023: resultados de una evaluación (hallazgos, factores, índice, plan). Solo service_role escribe.';

create index assessment_results_assessment_id_idx on public.assessment_results (assessment_id, generated_at desc);

alter table public.assessment_results enable row level security;

revoke all on public.assessment_results from anon, authenticated;
grant select on public.assessment_results to authenticated;
grant select, insert, update, delete on public.assessment_results to service_role;

create policy "assessment_results_select"
on public.assessment_results for select to authenticated
using (private.can_access_assessment (assessment_id));

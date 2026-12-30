-- HU033: conversational hints. Each question carries the review state of its hint: psychology
-- approves it (`approved`) and only approved hints can be published. Editing an approved hint
-- sends it back to `draft`, except through set_question_hint / import_hints, which set the state
-- on purpose. Hints of docs/test-1-hints.md are loaded with import_hints.

create type public.hint_status as enum ('draft', 'approved');

alter table public.questions add column hint_status public.hint_status not null default 'draft';

comment on column public.questions.hint_status is 'Revisión de la pista conversacional: draft o approved (HU033).';

-- RF-01: { es, en, examples?: [{ text, locale, value }], sensitive?: boolean }.
alter table public.questions add constraint questions_conversational_hint_shape check (
  conversational_hint is null or (
    jsonb_typeof(conversational_hint) = 'object'
    and (not conversational_hint ? 'examples' or jsonb_typeof(conversational_hint -> 'examples') = 'array')
    and (not conversational_hint ? 'sensitive' or jsonb_typeof(conversational_hint -> 'sensitive') = 'boolean')
  )
);

-- CA-04: a changed hint needs a new review, unless the change sets the state explicitly.
create or replace function private.reset_hint_review ()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(current_setting('neurofit.hint_review', true), '') <> 'explicit'
     and new.conversational_hint is distinct from old.conversational_hint
     and new.hint_status = old.hint_status then
    new.hint_status := 'draft';
  end if;
  return new;
end;
$$;

revoke execute on function private.reset_hint_review () from public, anon, authenticated;

create trigger questions_reset_hint_review
before update on public.questions
for each row execute function private.reset_hint_review ();

-- PATCH /api/admin/questions/:id/hint: the hint and its state in one statement. Runs with the
-- caller's rights (RLS, structure guard and audit apply).
create or replace function public.set_question_hint (question uuid, hint jsonb, status public.hint_status)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform set_config('neurofit.hint_review', 'explicit', true);

  update public.questions q
  set conversational_hint = nullif(hint, 'null'::jsonb), hint_status = status
  where q.id = question;

  if not found then
    raise exception 'question_not_found' using errcode = 'P0002';
  end if;

  perform set_config('neurofit.hint_review', '', true);
end;
$$;

revoke execute on function public.set_question_hint (uuid, jsonb, public.hint_status) from public, anon;
grant execute on function public.set_question_hint (uuid, jsonb, public.hint_status) to authenticated;

-- Loads the hints of a document by question code; only the ones that change. Returns how many
-- questions changed (0 for a caller RLS does not let write).
create or replace function public.import_hints (test uuid, hints jsonb)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  changed integer;
begin
  perform set_config('neurofit.hint_review', 'explicit', true);

  update public.questions q
  set conversational_hint = i.hint, hint_status = i.status
  from (
    select item ->> 'code' as code,
      nullif(item -> 'conversational_hint', 'null'::jsonb) as hint,
      coalesce((item ->> 'hint_status')::public.hint_status, 'draft') as status
    from jsonb_array_elements(coalesce(hints, '[]'::jsonb)) as item
  ) as i
  where q.test_id = test and q.code = i.code
    and (q.conversational_hint is distinct from i.hint or q.hint_status is distinct from i.status);

  get diagnostics changed = row_count;
  perform set_config('neurofit.hint_review', '', true);
  return changed;
end;
$$;

revoke execute on function public.import_hints (uuid, jsonb) from public, anon;
grant execute on function public.import_hints (uuid, jsonb) to authenticated;

-- RF-03: inserts a whole test tree (the result of cloneTestVersion) as a new draft, in one
-- transaction. Runs with the caller's rights: RLS, the structure guard and the audit trail apply.
create or replace function public.create_test_version (tree jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  created uuid;
  section_item jsonb;
  section_id uuid;
  question_item jsonb;
  question_id uuid;
begin
  insert into public.tests (code, title, description, version, status, parent_test_id, created_by)
  values (
    tree ->> 'code', tree -> 'title', nullif(tree -> 'description', 'null'::jsonb),
    coalesce((tree ->> 'version')::int, 1), 'draft', (tree ->> 'parent_test_id')::uuid, auth.uid()
  )
  returning id into created;

  for section_item in select * from jsonb_array_elements(coalesce(tree -> 'sections', '[]'::jsonb)) loop
    insert into public.test_sections (test_id, code, title, domain, position, is_draft_content)
    values (
      created, section_item ->> 'code', section_item -> 'title', section_item ->> 'domain',
      (section_item ->> 'position')::int, coalesce((section_item ->> 'is_draft_content')::boolean, false)
    )
    returning id into section_id;

    for question_item in select * from jsonb_array_elements(coalesce(section_item -> 'questions', '[]'::jsonb)) loop
      insert into public.questions (
        test_id, section_id, code, doc_ref, prompt, type, config, required, allows_decline, position,
        variable, direction, weight, alert_rule, depends_on, conversational_hint, source, clinical_note,
        is_draft_content, active, hint_status
      )
      values (
        created, section_id, question_item ->> 'code', question_item ->> 'doc_ref', question_item -> 'prompt',
        (question_item ->> 'type')::public.question_type, coalesce(question_item -> 'config', '{}'::jsonb),
        coalesce((question_item ->> 'required')::boolean, true),
        coalesce((question_item ->> 'allows_decline')::boolean, false),
        (question_item ->> 'position')::int, question_item ->> 'variable',
        coalesce((question_item ->> 'direction')::public.question_direction, 'neutral'),
        (question_item ->> 'weight')::numeric, nullif(question_item -> 'alert_rule', 'null'::jsonb),
        nullif(question_item -> 'depends_on', 'null'::jsonb), nullif(question_item -> 'conversational_hint', 'null'::jsonb),
        question_item ->> 'source', question_item ->> 'clinical_note',
        coalesce((question_item ->> 'is_draft_content')::boolean, false),
        coalesce((question_item ->> 'active')::boolean, true),
        -- HU033: a new version keeps the hints already reviewed.
        coalesce((question_item ->> 'hint_status')::public.hint_status, 'draft')
      )
      returning id into question_id;

      insert into public.question_options (question_id, value, label, score, position, is_exclusive)
      select question_id, item ->> 'value', item -> 'label', (item ->> 'score')::numeric, ordinality,
        coalesce((item ->> 'is_exclusive')::boolean, false)
      from jsonb_array_elements(coalesce(question_item -> 'options', '[]'::jsonb)) with ordinality as o (item, ordinality);
    end loop;
  end loop;

  return created;
end;
$$;

revoke execute on function public.create_test_version (jsonb) from public, anon;
grant execute on function public.create_test_version (jsonb) to authenticated;

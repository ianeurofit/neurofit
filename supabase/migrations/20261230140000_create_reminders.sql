-- HU023: the plan's templates and the reassessment reminders.
--
-- The seeded templates are a SIMULATION (like the scoring model): general wellbeing habits,
-- pending validation by the clinical team, who edit them later (HU010).
create table public.recommendation_templates (
  id uuid primary key default gen_random_uuid(),
  factor text not null check (factor ~ '^[a-z_]{3,40}$'),
  horizon_days int not null check (horizon_days in (30, 60, 90)),
  body jsonb not null,
  status text not null default 'draft' check (status in ('draft', 'approved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint recommendation_templates_body_has_es_en check (
    jsonb_typeof(body) = 'object'
    and char_length(btrim(coalesce(body #>> '{es,goal}', ''))) > 0
    and char_length(btrim(coalesce(body #>> '{es,action}', ''))) > 0
    and char_length(btrim(coalesce(body #>> '{en,goal}', ''))) > 0
    and char_length(btrim(coalesce(body #>> '{en,action}', ''))) > 0
  )
);

comment on table public.recommendation_templates is 'HU023: plantillas del plan por factor y horizonte. Solo las aprobadas se usan. Solo el superusuario lee y escribe.';

create unique index recommendation_templates_approved_key
on public.recommendation_templates (factor, horizon_days) where status = 'approved';

create trigger recommendation_templates_touch_updated_at
before update on public.recommendation_templates
for each row execute function private.touch_updated_at ();

create trigger recommendation_templates_audit
after insert or update or delete on public.recommendation_templates
for each row execute function private.audit ();

alter table public.recommendation_templates enable row level security;

revoke all on public.recommendation_templates from anon;

-- Clinical configuration: plans are built on the server.
create policy "recommendation_templates_all_superuser"
on public.recommendation_templates for all to authenticated
using ((select private.is_superuser()))
with check ((select private.is_superuser()));

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete cascade,
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  due_at timestamptz not null,
  kind text not null default 'reassessment' check (kind in ('reassessment')),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  constraint reminders_assessment_due_key unique (assessment_id, kind, due_at)
);

comment on table public.reminders is 'HU023: recordatorios de reevaluación. El paciente los lee y los activa o desactiva; solo service_role los crea.';

create index reminders_patient_id_idx on public.reminders (patient_id, due_at);

alter table public.reminders enable row level security;

revoke all on public.reminders from anon, authenticated;
grant select on public.reminders to authenticated;
grant update (enabled) on public.reminders to authenticated;
grant select, insert, update, delete on public.reminders to service_role;

create policy "reminders_select_own"
on public.reminders for select to authenticated
using (patient_id = (select auth.uid ()));

create policy "reminders_update_own"
on public.reminders for update to authenticated
using (patient_id = (select auth.uid ()))
with check (patient_id = (select auth.uid ()));

insert into public.recommendation_templates (factor, horizon_days, body, status) values
  ('physical_inactivity', 30, '{"es": {"goal": "Camina 15 minutos, 3 días por semana", "action": "Elige un horario fijo y un recorrido seguro. Anota los días que lo logras."}, "en": {"goal": "Walk 15 minutes, 3 days a week", "action": "Pick a fixed time and a safe route. Note the days you manage it."}}', 'approved'),
  ('physical_inactivity', 60, '{"es": {"goal": "Camina 30 minutos, 4 días por semana", "action": "Aumenta el tiempo poco a poco. Caminar acompañado ayuda a mantener el hábito."}, "en": {"goal": "Walk 30 minutes, 4 days a week", "action": "Increase the time little by little. Company helps keep the habit."}}', 'approved'),
  ('physical_inactivity', 90, '{"es": {"goal": "Suma 150 minutos de actividad por semana", "action": "Combina caminata con ejercicios de fuerza o equilibrio. Consulta antes si tienes alguna limitación física."}, "en": {"goal": "Reach 150 minutes of activity a week", "action": "Mix walking with strength or balance exercises. Ask first if you have a physical limitation."}}', 'approved'),
  ('sleep', 30, '{"es": {"goal": "Acuéstate y levántate a la misma hora 5 días por semana", "action": "Deja las pantallas 30 minutos antes de acostarte."}, "en": {"goal": "Go to bed and get up at the same time 5 days a week", "action": "Put screens away 30 minutes before bed."}}', 'approved'),
  ('sleep', 60, '{"es": {"goal": "Cuida tu dormitorio y evita café después del mediodía", "action": "Procura un cuarto oscuro, silencioso y fresco."}, "en": {"goal": "Look after your bedroom and avoid coffee after noon", "action": "Aim for a dark, quiet and cool room."}}', 'approved'),
  ('sleep', 90, '{"es": {"goal": "Lleva un registro de sueño de 2 semanas", "action": "Si el sueño sigue sin ser reparador o hay ronquidos fuertes, coméntalo con un profesional de salud."}, "en": {"goal": "Keep a sleep diary for 2 weeks", "action": "If sleep is still not restful or there is loud snoring, talk to a health professional."}}', 'approved'),
  ('nutrition', 30, '{"es": {"goal": "Incluye verduras en 2 comidas al día", "action": "Planea las compras de la semana para tenerlas a mano."}, "en": {"goal": "Include vegetables in 2 meals a day", "action": "Plan the weekly shopping so they are at hand."}}', 'approved'),
  ('nutrition', 60, '{"es": {"goal": "Cambia las bebidas azucaradas por agua", "action": "Ten una botella de agua visible durante el día."}, "en": {"goal": "Swap sugary drinks for water", "action": "Keep a water bottle in sight during the day."}}', 'approved'),
  ('nutrition', 90, '{"es": {"goal": "Come pescado, legumbres o frutos secos cada semana", "action": "Reduce los ultraprocesados. Si sigues una dieta indicada, consúltalo primero."}, "en": {"goal": "Eat fish, legumes or nuts every week", "action": "Cut down on ultra-processed food. If you follow a prescribed diet, check first."}}', 'approved'),
  ('tobacco_alcohol', 30, '{"es": {"goal": "Registra cuánto fumas o bebes durante 2 semanas", "action": "Anota el momento y la situación, sin juzgarte."}, "en": {"goal": "Record how much you smoke or drink for 2 weeks", "action": "Note the moment and the situation, without judging yourself."}}', 'approved'),
  ('tobacco_alcohol', 60, '{"es": {"goal": "Define una meta de reducción con apoyo", "action": "Cuéntaselo a alguien de confianza y pide orientación a un profesional de salud."}, "en": {"goal": "Set a reduction goal with support", "action": "Tell someone you trust and ask a health professional for guidance."}}', 'approved'),
  ('tobacco_alcohol', 90, '{"es": {"goal": "Revisa tu avance con un profesional de salud", "action": "Dejar o reducir es más fácil con acompañamiento. No suspendas medicamentos por tu cuenta."}, "en": {"goal": "Review your progress with a health professional", "action": "Quitting or cutting down is easier with support. Do not stop medication on your own."}}', 'approved'),
  ('isolation', 30, '{"es": {"goal": "Contacta a una persona cercana cada semana", "action": "Una llamada o una visita corta es suficiente para empezar."}, "en": {"goal": "Contact someone close every week", "action": "A call or a short visit is enough to start."}}', 'approved'),
  ('isolation', 60, '{"es": {"goal": "Participa en una actividad de grupo", "action": "Puede ser un curso, un club o un voluntariado cerca de ti."}, "en": {"goal": "Join one group activity", "action": "A course, a club or volunteering near you."}}', 'approved'),
  ('isolation', 90, '{"es": {"goal": "Mantén 2 encuentros sociales por semana", "action": "Ponlos en el calendario como cualquier otra cita."}, "en": {"goal": "Keep 2 social meetings a week", "action": "Put them in your calendar like any other appointment."}}', 'approved'),
  ('cardiometabolic', 30, '{"es": {"goal": "Agenda un control de presión, azúcar y colesterol", "action": "Lleva tus resultados y la lista de medicamentos a la consulta."}, "en": {"goal": "Book a blood pressure, sugar and cholesterol check", "action": "Bring your results and medication list to the visit."}}', 'approved'),
  ('cardiometabolic', 60, '{"es": {"goal": "Sigue a diario las indicaciones de tu médico", "action": "Usa una alarma para tus tomas y anota las dudas para la próxima consulta."}, "en": {"goal": "Follow your doctor''s instructions every day", "action": "Use an alarm for your doses and write down questions for the next visit."}}', 'approved'),
  ('cardiometabolic', 90, '{"es": {"goal": "Revisa con tu médico el avance de tus cifras", "action": "Coméntale cómo te ha ido con actividad física y alimentación."}, "en": {"goal": "Review your figures with your doctor", "action": "Say how physical activity and food have gone."}}', 'approved'),
  ('emotional_health', 30, '{"es": {"goal": "Reserva 10 minutos diarios para una actividad que te calme", "action": "Respirar despacio, caminar o escuchar música son buenas opciones."}, "en": {"goal": "Set aside 10 minutes a day for something calming", "action": "Slow breathing, walking or music are good options."}}', 'approved'),
  ('emotional_health', 60, '{"es": {"goal": "Habla con alguien de confianza sobre cómo te sientes", "action": "Compartirlo ayuda a decidir qué apoyo necesitas."}, "en": {"goal": "Talk to someone you trust about how you feel", "action": "Sharing helps you decide what support you need."}}', 'approved'),
  ('emotional_health', 90, '{"es": {"goal": "Consulta con un profesional de salud mental", "action": "Si en algún momento sientes que estás en riesgo, busca ayuda de urgencia sin esperar."}, "en": {"goal": "See a mental health professional", "action": "If you ever feel you are at risk, seek urgent help without waiting."}}', 'approved'),
  ('medication_review', 30, '{"es": {"goal": "Haz la lista de todo lo que tomas", "action": "Incluye dosis, horario y productos sin fórmula."}, "en": {"goal": "List everything you take", "action": "Include dose, time and over-the-counter products."}}', 'approved'),
  ('medication_review', 60, '{"es": {"goal": "Pide una revisión de tus medicamentos", "action": "No suspendas ni cambies un medicamento por tu cuenta."}, "en": {"goal": "Ask for a medication review", "action": "Do not stop or change a medicine on your own."}}', 'approved'),
  ('medication_review', 90, '{"es": {"goal": "Confirma los cambios acordados en la revisión", "action": "Anota cómo te sientes y coméntalo en el control."}, "en": {"goal": "Follow up on the changes agreed in the review", "action": "Note how you feel and mention it at the check-up."}}', 'approved');

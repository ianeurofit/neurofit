# HU033 · Pistas conversacionales para todas las preguntas

> **Prioridad:** P0 · **Sprint:** 2 · **Épica 9 — Puesta en marcha del Test 1**  
> **Dependencias:** [HU030](HU030-spec.md)  
> **Rector:** [specs.md](specs.md) · **Reglas:** [constitution.md](../docs/constitution.md) · **Estado:** Implementada

## 1. Historia

**Como** equipo clínico **quiero** una pista de conversación por pregunta **para** que el asistente la formule de forma natural.

## 2. Criterios de aceptación

- **CA-01.** Las 124 preguntas tienen `conversational_hint` en `es` y `en`.
- **CA-02.** Las preguntas de escala incluyen 2–3 ejemplos de frase → valor para el mapeo de HU017.
- **CA-03.** Las preguntas sensibles (SUB, EMO, DAT_011) indican cómo introducirlas con tacto y que se pueden declinar.
- **CA-04.** Psicología revisa y aprueba las pistas antes de publicar.

Se cumplen además los [criterios transversales](specs.md#10-criterios-transversales).

## 3. Requisitos funcionales

| RF | Requisito | Cubre | Pruebas |
|---|---|---|---|
| RF-01 | `conversational_hint` tiene la forma `{ es, en, examples?: { text, locale, value }[], sensitive?: boolean }`. | CA-01 | T-HU033-01 |
| RF-02 | `validateHint(question)` exige `es` y `en` siempre y 2–3 `examples` por idioma en preguntas de escala (`single_choice` con escala F5, FC o CMP5). | CA-01, CA-02 | T-HU033-02 |
| RF-03 | Las preguntas SUB, EMO y DAT_011 exigen `sensitive: true`; el prompt (HU015) añade la instrucción de tacto y de que se pueden declinar. | CA-03 | T-HU033-03, T-HU033-04 |
| RF-04 | `hint_status` (`draft`/`approved`) por pregunta; `validateForPublish` exige `approved`. | CA-04 | T-HU033-05 |

## 4. Diseño técnico

**Datos.** `questions.hint_status`; pistas del Test 1 en `docs/test-1-hints.md` (lo redacta psicología) cargadas por el mismo importador.

**Datos (detalle).** Migración `20261123130000_question_hints.sql`:
- Enum `hint_status` (`draft`/`approved`) y columna `questions.hint_status`, `draft` por defecto.
- Regla de forma `questions_conversational_hint_shape`: objeto, `examples` array y `sensitive` booleano.
- Trigger `questions_reset_hint_review`: editar el texto de una pista aprobada (p. ej. con `save_question`) la devuelve a `draft`.
- `public.set_question_hint(question, hint, status)` (endpoint) y `public.import_hints(test, hints)` (carga por código; devuelve cuántas cambiaron) fijan el estado a propósito. Ambas son `security invoker`, así que aplican la RLS, la protección de borrador y la auditoría con el actor.
- `create_test_version` copia `hint_status`: una versión nueva no obliga a revisar de nuevo las pistas.

`database.types.ts` añade la columna, el enum y las dos funciones.

**Carga del Test 1.** `pnpm seed:test-1` (HU030) lee además `docs/test-1-hints.md` con `parseHintsMarkdown` (formato de `docs/test-1-hints-ejemplo.md`). Envía solo las pistas que difieren de las guardadas, con el estado del documento (`borrador`/`aprobada`), e informa de los códigos que no existen en el test.

`MEM_011` pasa a usar la escala `CMP5` en `docs/test-1.md`, con las mismas opciones y puntajes, para que sus ejemplos usen los valores de la escala.

**Lógica.**

```ts
// shared/utils/hints.ts
export function validateHint(q: HintQuestion): HintError[]   // missing_hint, missing_locale, examples_count, invalid_example, sensitive_required
export function isSensitive(code: string): boolean            // SUB_*, EMO_*, DAT_011
export function needsExamples(q): boolean                     // opciones de F5, FC o CMP5
export function normalizeHint(raw: unknown): ConversationalHint | null
export function hintUpdate(body, question): HintUpdate        // cuerpo del PATCH
export function parseHintsMarkdown(md: string): { hints, errors }

// server/utils/llm/prompt.ts (HU015 lo completa)
export function buildSystemPrompt(pending: PendingQuestion[], locale: 'es' | 'en'): string
```

**Detalle.**
- Una pregunta es «de escala» si sus opciones son exactamente las de F5, FC o CMP5, de modo que también cuentan las creadas en el editor desde el catálogo.
- Cada ejemplo debe tener como valor una opción de la pregunta.
- `validateForPublish` añade `hint_not_approved` si la pista no está aprobada; si lo está, añade los errores de `validateHint`. Esta regla es general: **ningún test se publica sin todas sus pistas aprobadas**.
- `buildSystemPrompt` incluye solo las pistas pendientes en el idioma elegido y, si alguna es sensible (marca o código), la instrucción de tacto y de que se puede no responder.

**API.** `PATCH /api/admin/questions/:id/hint`

**API (detalle).**
- Cuerpo `{ conversationalHint, status? }`, solo `superuser`: 401/403 con `requireRole`; 404/409 si el test no existe o no es borrador.
- Un borrador puede guardarse incompleto. `status: 'approved'` exige una pista válida y, si no lo es, responde 422 `{ errors: [{ field, code }] }` con todos los problemas.
- `status` desconocido → 422 `invalid_status`.
- Responde la pregunta con su `hint_status`.

**Interfaz.** Editor de pistas en `QuestionForm.vue` con pestañas `es`/`en`.

**Interfaz (detalle).** `HintEditor.vue`, dentro de `QuestionForm.vue` y fuera del bloque avanzado. Tiene:
- el estado (borrador/aprobada);
- pestañas es/en con el texto y los ejemplos (frase + valor de la opción, añadir y quitar);
- el interruptor «Tema sensible», con aviso en SUB/EMO/DAT_011;
- la lista de lo que falta, calculada en vivo con `validateHint`;
- el botón **Aprobar pista**, deshabilitado mientras falte algo o la pregunta no esté guardada.

Aprobar guarda el texto del formulario junto con el estado (`useQuestionEditor().approveHint`). El estado del formulario pasa de `hintEs`/`hintEn` a `hint: { es, en, examples, sensitive }`.

**i18n.** `tests.hints.*`, `errors.hint.*`, `tests.publish.errors.hint_not_approved`.

## 5. Pruebas unitarias

Una prueba se nombra con su id: `it('T-HU033-01 …')`. La HU pasa a **Implementada** cuando todas están en verde.

| Id | Archivo | Caso | Resultado esperado | RF |
|---|---|---|---|---|
| T-HU033-01 | `test/unit/hints/validateHint.test.ts` | pista sin `en` | `missing_locale` | RF-01 |
| T-HU033-02 | `test/unit/hints/validateHint.test.ts` | pregunta F5 con 1 ejemplo en `es` | `examples_count` | RF-02 |
| T-HU033-03 | `test/unit/hints/isSensitive.test.ts` | 'SUB_003', 'EMO_001', 'DAT_011', 'MEM_001' | true, true, true, false | RF-03 |
| T-HU033-04 | `test/unit/llm/prompt.test.ts` | pendiente sensible | el prompt incluye la instrucción de tacto | RF-03 |
| T-HU033-05 | `test/unit/publish/validateForPublish.test.ts` | pregunta con `hint_status: draft` | error `hint_not_approved` | RF-04 |

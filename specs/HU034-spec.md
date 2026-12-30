# HU034 · Verificación de integridad y publicación del Test 1

> **Prioridad:** P0 · **Sprint:** 2 · **Épica 9 — Puesta en marcha del Test 1**  
> **Dependencias:** [HU007](HU007-spec.md), [HU030](HU030-spec.md), [HU032](HU032-spec.md), [HU033](HU033-spec.md)  
> **Rector:** [specs.md](specs.md) · **Reglas:** [constitution.md](../docs/constitution.md) · **Estado:** Implementada

## 1. Historia

**Como** super admin **quiero** una verificación automática antes de publicar **para** no liberar un test incompleto.

## 2. Criterios de aceptación

- **CA-01.** Valida 13 secciones, ≥ 1 pregunta activa por sección, tipos y opciones válidos, condiciones que apuntan a códigos existentes, pistas completas y códigos únicos.
- **CA-02.** **Dado** errores, **cuando** intento publicar, **entonces** veo la lista por módulo y pregunta, y no se publica.
- **CA-03.** **Dado** que todo pasa, **cuando** publico, **entonces** `TEST_1` v1 queda `published`, en `audit_log` y visible para pacientes y evaluadores.
- **CA-04.** Los ítems en borrador (Módulo 9) se publican con advertencia al super admin y sin peso en el índice.

Se cumplen además los [criterios transversales](specs.md#10-criterios-transversales).

## 3. Requisitos funcionales

| RF | Requisito | Cubre | Pruebas |
|---|---|---|---|
| RF-01 | `validateTest1(tree)` añade a `validateForPublish` las reglas del Test 1: 13 secciones con los códigos esperados, condiciones que apuntan a códigos existentes y códigos únicos. | CA-01 | T-HU034-01, T-HU034-02, T-HU034-03 |
| RF-02 | El endpoint de publicación devuelve los errores agrupados por sección y pregunta y no publica. | CA-02 | T-HU034-04 |
| RF-03 | Sin errores, publica `TEST_1` v1 con `publish_test` (HU007). | CA-03 | T-HU034-05 |
| RF-04 | Las secciones con `is_draft_content` generan `warnings` (no errores); la UI las muestra al `superuser`. | CA-04 | T-HU034-01 |

## 4. Diseño técnico

**Datos.** Sin cambios: publica `publish_test` (HU007), que ya archiva la versión anterior y deja la fila en `audit_log`.

**Lógica.**

```ts
// shared/utils/publish.ts
export function validateTest1(tree: TestTree): { errors: PublishError[], warnings: PublishWarning[] }
export function groupErrors(errors: PublishError[]): Record<string, PublishError[]>
export function publishReport(tree: TestTree): { errors: PublishError[], warnings: PublishWarning[] }
```

- `validateTest1` = errores de estructura del Test 1 (`missing_section`, `unexpected_section`, `duplicate_code`) + `validateForPublish` (HU007: tipos, opciones, condiciones a códigos existentes → `unknown_question`, pistas aprobadas y completas) + ítems en borrador.
- Un ítem está en borrador si su sección o la pregunta tienen `is_draft_content` (el importador marca las preguntas del Módulo 9; la sección queda `false` en la BD). Cada sección con ítems en borrador da una advertencia `draft_content` con su número; un ítem en borrador con `weight` es el error `draft_weighted` (CA-04: sin peso en el índice).
- `publishReport` aplica `validateTest1` cuando el código es `TEST_1`; a otros tests, `validateForPublish` y las advertencias de borrador.
- `groupErrors` agrupa por `sectionCode` en el orden de aparición; los errores de todo el test van bajo `''`.

**API.** Reutiliza `POST /api/admin/tests/:id/publish`: usa `publishReport`; con errores responde 422 `{ errors, warnings }` y no publica; sin errores publica y devuelve `warnings`. Las preguntas del API admin incluyen `is_draft_content`.

**Interfaz.** En la página del test: `PublishErrors.vue` (HU007) muestra los grupos de `groupErrors` por módulo y pregunta; `PublishWarnings.vue` muestra al superusuario, mientras el test es borrador, las secciones con ítems en borrador. `useTestLifecycle` aplica en pantalla las mismas reglas que el servidor.

**i18n.** `tests.publish.*`: `errors.missing_section`, `errors.unexpected_section`, `errors.duplicate_code`, `errors.draft_weighted`, `warningsTitle`, `warningsHelp`, `warnings.draft_content` (plural).

## 5. Pruebas unitarias

Una prueba se nombra con su id: `it('T-HU034-01 …')`. La HU pasa a **Implementada** cuando todas están en verde.

| Id | Archivo | Caso | Resultado esperado | RF |
|---|---|---|---|---|
| T-HU034-01 | `test/unit/publish/validateTest1.test.ts` | fixture del Test 1 con pistas aprobadas | sin errores y con advertencia de EMO | RF-01, RF-04 |
| T-HU034-02 | `test/unit/publish/validateTest1.test.ts` | sin la sección NUT | error `missing_section` NUT | RF-01 |
| T-HU034-03 | `test/unit/publish/validateTest1.test.ts` | condición a `XXX_999` | error `unknown_question` | RF-01 |
| T-HU034-04 | `test/unit/publish/groupErrors.test.ts` | 3 errores en 2 secciones | 2 grupos | RF-02 |
| T-HU034-05 | `supabase/tests/publish_test.test.sql` | publicar TEST_1 v1 | estado `published` y fila en `audit_log` | RF-03 |

# HU032 · Lógica condicional y exclusión del Test 1

> **Prioridad:** P0 · **Sprint:** 2 · **Épica 9 — Puesta en marcha del Test 1**  
> **Dependencias:** [HU006](HU006-spec.md), [HU030](HU030-spec.md)  
> **Rector:** [specs.md](specs.md) · **Reglas:** [constitution.md](../docs/constitution.md) · **Estado:** Implementada

## 1. Historia

**Como** paciente **quiero** que solo me pregunten lo que aplica a mí **para** no responder cosas irrelevantes.

## 2. Criterios de aceptación

- **CA-01.** Se aplican las condiciones de `docs/test-1.md`: `DAT_010` si `DAT_009` = No; `DAT_014` si `DAT_013` ≠ "No he notado cambios"; `GEN_002/003` si `GEN_001` = Sí; `MED_002` si `MED_001` = Sí; `SUB_002` si `SUB_001` = No; `SUB_004` si `SUB_003` = Sí; `FUNC_011/013` si alguna actividad es "Necesita ayuda"; `FUNC_012` si `FUNC_011` = Sí.
- **CA-02.** Una pregunta oculta por condición no cuenta como obligatoria pendiente, ni en formulario ni en conversación.
- **CA-03.** **Dado** que cambio una respuesta que oculta preguntas ya respondidas, **cuando** se guarda, **entonces** esas respuestas se marcan como no aplicables y no se usan en resultados.
- **CA-04.** "Ninguna" en `HIS_001` y `PHY_003` desmarca y deshabilita las demás opciones.

Se cumplen además los [criterios transversales](specs.md#10-criterios-transversales).

## 3. Requisitos funcionales

| RF | Requisito | Cubre | Pruebas |
|---|---|---|---|
| RF-01 | `isVisible(question, answers)` evalúa `depends_on` con los operadores `eq`, `neq`, `in` y `any_eq` ("alguna de estas preguntas vale X", con `questionCodes`). | CA-01 | T-HU032-01, T-HU032-02, T-HU032-03, T-HU032-04, T-HU032-05 |
| RF-02 | `visibleQuestions(questions, answers)` aplica `isVisible` en cascada (una oculta oculta a sus dependientes). | CA-01, CA-02 | T-HU032-05 |
| RF-03 | `canFinish` y `coverage` usan `visibleQuestions`, así que las ocultas no cuentan como pendientes. | CA-02 | T-HU032-06 |
| RF-04 | Tras guardar, `reconcileHidden(questions, answers)` devuelve las respuestas que deben pasar a `not_applicable`; el servidor las actualiza en la misma transacción. | CA-03 | T-HU032-07 |
| RF-05 | `exclusiveValues` de `HIS_001` (`ninguna`) y `PHY_003` (`ninguna`) usan `applyExclusive` (HU013). | CA-04 | T-HU032-08 |

## 4. Diseño técnico

**Datos.** `depends_on` del Test 1 cargado por HU030.

**Datos (detalle).** Migración `20261123120000_test1_conditions.sql`:
- La regla `questions_depends_on_shape` admite `questionCodes`: un array de 2 o más códigos válidos, solo con `any_eq`, cuyo primer elemento es `questionCode`.
- `import_test` escribe `depends_on` cuando el archivo lo trae (también `null`, que borra la condición) y conserva el guardado cuando no lo trae.

`database.types.ts` no cambia: `depends_on` sigue siendo `Json`.

**Contrato.** `Condition` gana `questionCodes?: string[]` para «alguna de FUNC_001–FUNC_010 = Necesita ayuda»; `questionCode` es entonces el primero. `validateCondition`, `detectCycle`, `conditionErrors` (autorreferencia) y la regla `inactive_dependency` de publicación recorren todas las preguntas de origen. `normalizeCondition` y el formulario conservan la lista al editar.

**Origen de las condiciones.** Los módulos 1, 2 y 8 de `docs/test-1.md` llevan una columna **Condición**. Sintaxis:
- `CÓDIGO = etiqueta` → `eq`, o `any_eq` si la pregunta de origen es de opción múltiple.
- `CÓDIGO ≠ etiqueta` → `neq`.
- `alguna de A_001–A_010 = etiqueta` → `any_eq` con `questionCodes`.

La etiqueta se traduce al valor de la opción (Sí/No → booleano en `true_false`). El importador (HU008) valida cada condición con `conditionErrors`. Si la celda no se entiende, da `invalid_condition`. Una tabla sin la columna no toca las condiciones guardadas, y `planUpsert` solo las compara cuando el archivo las define.

**Valores reales.** Los valores salen de las etiquetas del documento, así que T-HU032-02 usa `no_he_notado_cambios` (no `no_changes`) y T-HU032-08 usa `ninguna` (no `none`).

**Visibilidad.**
- Sin respuesta legible de la pregunta de origen (no respondida o declinada), la pregunta queda oculta.
- Una respuesta de opción múltiple cumple `eq`/`any_eq` si alguno de sus valores coincide.
- Una pregunta inactiva nunca se muestra, y sus dependientes tampoco.

**Lógica.**

```ts
// shared/utils/conditions.ts
export function isVisible(q: VisibilityQuestion, answers: Map<string, Answer>): boolean
export function visibleQuestions<Q extends VisibilityQuestion>(q: Q[], answers: Answer[]): Q[]
export function reconcileHidden(q: VisibilityQuestion[], answers: Answer[]): string[]   // respondidas o declinadas que quedan ocultas
export function conditionSources(c: Condition): string[]

// shared/utils/progress.ts (HU011 la amplía)
export function canFinish(q: Array<VisibilityQuestion & { required: boolean }>, answers: Answer[]): { ok: true } | { ok: false, pending: string[] }

// shared/utils/validateAnswer.ts (HU013 la amplía)
export function applyExclusive(selected: string[], clicked: string, exclusive: string[]): string[]
```

`Answer`, `AnswerValue` y `AnswerState` pasan a `shared/types/assessment.ts` (specs.md §8).

**API.** Integrado en `PUT /api/assessments/:id/answers/:questionCode`.

**API (detalle).** Ese endpoint todavía no existe; llega con HU012/HU013, que llamarán a `reconcileHidden` en la misma transacción. HU032 deja lista la lógica compartida y probada.

**Interfaz.** Las preguntas aparecen u ocultan con `@formkit/auto-animate`.

**Interfaz (detalle).** Aún no hay formulario de paciente (HU011/HU012). La página de preguntas del test tiene **Probar condiciones** (`ConditionSimulator.vue`, en un panel lateral, también con el test publicado):
- se responde sin guardar nada, y las preguntas aparecen u ocultan con `v-auto-animate`, que respeta «reducir movimiento»;
- las opciones son botones conmutadores (`aria-pressed`);
- en opción múltiple, «Ninguna» desmarca y deshabilita las demás (CA-04);
- tiene un contador de preguntas visibles y un botón para borrar las respuestas.

`QuestionList` resume una condición sobre varias preguntas como «Se muestra si alguna de FUNC_001, … es igual a needs_help».

**i18n.** `tests.questions.simulator.*`, `tests.questions.condition.summaryAny`, `tests.import.errors.invalid_condition`.

## 5. Pruebas unitarias

Una prueba se nombra con su id: `it('T-HU032-01 …')`. La HU pasa a **Implementada** cuando todas están en verde.

| Id | Archivo | Caso | Resultado esperado | RF |
|---|---|---|---|---|
| T-HU032-01 | `test/unit/conditions/test1Conditions.test.ts` | `DAT_009` = false / true | `DAT_010` visible / oculta | RF-01 |
| T-HU032-02 | `test/unit/conditions/test1Conditions.test.ts` | `DAT_013` = 'no_he_notado_cambios' | `DAT_014` oculta | RF-01 |
| T-HU032-03 | `test/unit/conditions/test1Conditions.test.ts` | `GEN_001` = yes / no | `GEN_002`, `GEN_003` visibles / ocultas | RF-01 |
| T-HU032-04 | `test/unit/conditions/test1Conditions.test.ts` | `MED_001`, `SUB_001`, `SUB_003` | `MED_002`, `SUB_002`, `SUB_004` según `docs/test-1.md` | RF-01 |
| T-HU032-05 | `test/unit/conditions/test1Conditions.test.ts` | FUNC_004 = needs_help, FUNC_011 = false | `FUNC_011` y `FUNC_013` visibles, `FUNC_012` oculta | RF-01, RF-02 |
| T-HU032-06 | `test/unit/progress/canFinish.test.ts` | Test 1 con `DAT_009` = true y `DAT_010` sin responder | `ok: true` si lo demás está resuelto | RF-03 |
| T-HU032-07 | `test/unit/conditions/reconcileHidden.test.ts` | `GEN_001` cambia a no con `GEN_002` respondida | ['GEN_002'] (solo las ya respondidas) | RF-04 |
| T-HU032-08 | `test/unit/answers/applyExclusive.test.ts` | HIS_001: marcar 'ninguna' con dos afecciones | ['ninguna'] | RF-05 |

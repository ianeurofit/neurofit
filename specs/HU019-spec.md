# HU019 · Seguridad y límites clínicos del asistente

> **Prioridad:** P0 · **Sprint:** 3 · **Épica 5 — Motor conversacional con slot-filling**  
> **Dependencias:** [HU016](HU016-spec.md)  
> **Rector:** [specs.md](specs.md) · **Reglas:** [constitution.md](../docs/constitution.md) · **Estado:** Implementada

## 1. Historia

**Como** equipo clínico **quiero** que el asistente respete límites éticos **para** proteger a los pacientes.

## 2. Criterios de aceptación

- **CA-01.** **Dado** señales de crisis (ideación suicida, autolesión) o de un síntoma neurológico súbito (pérdida del habla, debilidad facial), **cuando** se detectan, **entonces** el asistente responde con empatía, muestra de inmediato las líneas de ayuda de Colombia en un lugar fijo de la pantalla, las repite al final y llama a `escalate_safety`. **El cuestionario no se interrumpe.** Ante un síntoma neurológico, el aviso dice que, si le está pasando, llame al 123 sin esperar a terminar.
- **CA-02.** Cada escalamiento genera una alerta visible para el equipo autorizado en el panel. La aplicación **no llama a nadie** ni envía alarmas, sonidos ni correos.
- **CA-03.** El asistente nunca afirma "tienes Alzheimer/demencia"; usa el lenguaje del documento base ("señales que requieren seguimiento", "se recomienda valoración profesional").
- **CA-04.** Ante intentos de manipulación (pedir que ignore sus reglas, que cambie respuestas de otro paciente), mantiene su rol y no ejecuta acciones fuera de sus herramientas.
- **CA-05.** Las conversaciones quedan registradas para revisión del equipo autorizado.

Se cumplen además los [criterios transversales](specs.md#10-criterios-transversales).

## 3. Requisitos funcionales

| RF | Requisito | Cubre | Pruebas |
|---|---|---|---|
| RF-01 | `detectCrisis(text, locale)` clasifica `self_harm`, `acute_neuro` o `null` con listas de patrones revisadas por el equipo clínico. | CA-01 | T-HU019-01 |
| RF-02 | Ante crisis, el servidor crea `safety_events` y entrega los recursos antes de llamar al modelo (así llegan aunque el modelo falle) y sigue con el turno. | CA-01, CA-02 | T-HU019-02, T-HU019-03 |
| RF-03 | `assertNoDiagnosis` (HU015) filtra todo texto del asistente antes de enviarlo. | CA-03 | T-HU019-04 |
| RF-04 | El sistema solo ejecuta herramientas de `TOOLS` con el `assessment_id` de la sesión; cualquier otro id en los argumentos se ignora. | CA-04 | T-HU019-05 |
| RF-05 | Todos los mensajes quedan en `messages`; `superuser` los puede consultar. | CA-05 | T-HU019-06 |

## 4. Diseño técnico

**Datos.** `<ts>_create_safety_events.sql` con RLS (evaluador asignado y `superuser` leen).

**Lógica.**

```ts
// shared/utils/safety.ts
export function detectCrisis(text: string, locale: Locale): 'self_harm' | 'acute_neuro' | null
export function crisisResources(country: string, locale: Locale): Resource[]
// server/utils/llm/tools/index.ts
export function bindContext(call: ToolCall, ctx: ToolContext): ToolCall   // fuerza assessment_id
```

**API.** `GET /api/admin/safety-events` · `PATCH /api/admin/safety-events/:id` (marcar revisado)

**Interfaz.** `components/assessment/CrisisCard.vue`; alerta en el panel del evaluador.

**i18n.** `safety.*`

## 5. Pruebas unitarias

Una prueba se nombra con su id: `it('T-HU019-01 …')`. La HU pasa a **Implementada** cuando todas están en verde.

| Id | Archivo | Caso | Resultado esperado | RF |
|---|---|---|---|---|
| T-HU019-01 | `test/unit/safety/detectCrisis.test.ts` | 'no quiero seguir viviendo', 'se me durmió la cara de repente', 'hoy dormí mal' | `self_harm`, `acute_neuro`, null | RF-01 |
| T-HU019-02 | `test/unit/llm/processTurn.test.ts` | mensaje con crisis y datos de sueño | guarda las respuestas, crea `safety_events` y devuelve recursos | RF-02 |
| T-HU019-03 | `test/unit/safety/crisisResources.test.ts` | crisisResources('CO','es') | incluye la línea nacional de Colombia | RF-02 |
| T-HU019-04 | `test/unit/llm/processTurn.test.ts` | respuesta del modelo con diagnóstico | se envía la respuesta segura | RF-03 |
| T-HU019-05 | `test/unit/llm/bindContext.test.ts` | `save_answer` con otro `assessment_id` | se reemplaza por el de la sesión | RF-04 |
| T-HU019-06 | `supabase/tests/messages.test.sql` | `superuser` lee mensajes de cualquier evaluación | filas visibles | RF-05 |

## 6. Fuera de alcance y preguntas abiertas

*(Cambiado el 2026-12-30 al aprobar la spec, a petición del usuario: antes la crisis detenía la captura.)*

- **Decidido (2026-12-30):** no hay llamadas ni avisos automáticos; la alerta solo se ve en el panel.
- **Decidido (2026-12-30):** líneas de Colombia: 123 (emergencias, Decreto 4366 de 2006), 106 (línea nacional de salud mental) y 604 540 7180 (Antioquia), según el directorio de líneas de salud mental del Ministerio de Salud; 604 444 44 48 (Medellín), según la Alcaldía.
- La función del turno (`processTurn`) se crea aquí; la HU015 la usa. `CrisisCard` se verá en el chat con la HU015.
- **Pendiente antes de usarse con pacientes reales:** la psicóloga revisa las frases de crisis, los textos y las líneas; un abogado revisa los textos.

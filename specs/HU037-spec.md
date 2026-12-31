# HU037 · Recorrido completo de prueba (end-to-end)

> **Prioridad:** P0 · **Sprint:** 3 · **Épica 9 — Puesta en marcha del Test 1**  
> **Dependencias:** [HU011](HU011-spec.md), [HU020](HU020-spec.md), [HU021](HU021-spec.md), [HU022](HU022-spec.md), [HU023](HU023-spec.md), [HU034](HU034-spec.md), [HU038](HU038-spec.md)  
> **Rector:** [specs.md](specs.md) · **Reglas:** [constitution.md](../docs/constitution.md) · **Estado:** Aprobada

## 1. Historia

**Como** equipo técnico **quiero** un recorrido automatizado con el Test 1 **para** confirmar que el ecosistema funciona de principio a fin.

## 2. Criterios de aceptación

- **CA-01.** **Dado** un paciente de prueba con consentimiento, **cuando** completa el Test 1 por formulario con un perfil de HU038, **entonces** la evaluación queda `completed` y se generan Hallazgos, Riesgos y Factores, Índice y Plan iguales a los esperados.
- **CA-02.** El mismo recorrido por conversación, con un LLM simulado, llena los mismos slots y cierra con `finish_assessment`. *(2026-12-30, decidido por el usuario:)* incluye la conversación por voz (HU046) con Google **simulado** (transcripción y voz), sin gastar la clave; el micrófono real se prueba a mano. Un caso de crisis muestra las líneas de ayuda y el cuestionario continúa.
- **CA-03.** Se confirma que un paciente no lee respuestas de otro y que solo `superuser` modifica el test.
- **CA-04.** Se ejecuta en `es` y `en`, en tema claro y oscuro y a 320 px de ancho.
- **CA-05.** Se ejecuta en CI y bloquea el despliegue a Netlify si falla.

Se cumplen además los [criterios transversales](specs.md#10-criterios-transversales).

## 3. Requisitos funcionales

| RF | Requisito | Cubre | Pruebas |
|---|---|---|---|
| RF-01 | `test/e2e/test1-form.test.ts` (`@nuxt/test-utils/e2e`) completa el Test 1 por formulario con cada perfil de HU038 y compara el resultado con el esperado. | CA-01 | T-HU037-01 |
| RF-02 | `test/e2e/test1-chat.test.ts` repite el recorrido por conversación, escrita y por voz, contra una Google simulada en la misma máquina (`test/e2e/support/fakeGoogle.ts`) que devuelve llamadas de herramienta, transcripción y audio. El servidor acepta esa dirección solo si es `127.0.0.1` (`NEUROFIT_AI_BASE_URL`), así se prueban los adaptadores reales. *(Corregido el 2026-12-30: antes, un cliente simulado dentro del servidor.)* | CA-02 | T-HU037-02 |
| RF-03 | Un segundo paciente intenta leer la evaluación del primero (404: no se revela que existe) y un `evaluator` intenta editar el test (403). *(Corregido: antes decía 403 en ambos.)* | CA-03 | T-HU037-03 |
| RF-04 | El recorrido se ejecuta con `locale` `es` y `en`, `colorMode` `light` y `dark`, y viewport de 320 px. | CA-04 | T-HU037-04 |
| RF-05 | El flujo de CI ejecuta `pnpm test` y la suite e2e; Netlify solo despliega si pasan. | CA-05 | T-HU037-05 |

## 4. Diseño técnico

**Datos.** Una base de Supabase limpia: en CI, la del trabajo; en local, una segunda pila desechable (`scripts/e2e-local.sh`). Nunca la de trabajo. Se carga el Test 1 (HU030), el modelo de puntaje y los perfiles de HU038.

**Lógica.** `server/utils/llm/baseUrl.ts`; soporte en `test/e2e/support/`.

**API.** Todas las del flujo.

**Interfaz.** Todas las del flujo.

**i18n.** —

## 5. Pruebas unitarias

Una prueba se nombra con su id: `it('T-HU037-01 …')`. La HU pasa a **Implementada** cuando todas están en verde.

| Id | Archivo | Caso | Resultado esperado | RF |
|---|---|---|---|---|
| T-HU037-01 | `test/e2e/test1-form.test.ts` | perfil "sin señales", "seguimiento" y "alerta" | resultado igual al esperado | RF-01 |
| T-HU037-02 | `test/e2e/test1-chat.test.ts` | guion de conversación del perfil "seguimiento" | mismos slots y `completed` | RF-02 |
| T-HU037-03 | `test/e2e/test1-access.test.ts` | paciente B y evaluador no autorizados | 404 y 403 | RF-03 |
| T-HU037-04 | `test/e2e/test1-form.test.ts` | matriz idioma × tema a 320 px | sin errores ni desbordes horizontales | RF-04 |
| T-HU037-05 | `test/unit/repo/ciWorkflow.test.ts` | archivo de CI | contiene los pasos `pnpm test` y e2e antes de desplegar | RF-05 |

# HU045 · Configurar el proveedor de IA

> **Prioridad:** P0 · **Sprint:** 3 · **Épica 4 — Asistente conversacional**  
> **Dependencias:** [HU001](HU001-spec.md), [HU024](HU024-spec.md), interfaz `LlmClient` (TK-S3-01)  
> **Rector:** [specs.md](specs.md) · **Reglas:** [constitution.md](../docs/constitution.md) · **Estado:** Borrador

## 1. Historia

**Como** superusuario **quiero** elegir en una sección el proveedor y el modelo de IA del asistente **para** cambiarlos sin modificar código.

## 2. Criterios de aceptación

- **CA-01.** **Dado** el panel del superusuario, **cuando** abro "Configuración de IA", **entonces** puedo elegir proveedor, modelo, región, días de retención y activar o desactivar el asistente.
- **CA-02.** **Dado** un cambio guardado, **cuando** empieza el siguiente turno de conversación, **entonces** se usa la nueva configuración sin desplegar de nuevo.
- **CA-03.** La clave del proveedor nunca se guarda en la base ni llega al navegador; la sección solo indica si está definida en el servidor.
- **CA-04.** Puedo probar la conexión antes de activar la configuración.
- **CA-05.** Sin configuración activa, el asistente aparece como no disponible y el formulario sigue funcionando.
- **CA-06.** Solo `superuser` ve y cambia la configuración, y cada cambio queda en la auditoría.
- **CA-07.** La política de privacidad muestra el proveedor y la retención de la configuración activa.

Se cumplen además los [criterios transversales](specs.md#10-criterios-transversales).

## 3. Requisitos funcionales

| RF | Requisito | Cubre | Pruebas |
|---|---|---|---|
| RF-01 | `validateAiSettings` exige un proveedor del catálogo, modelo y región no vacíos y retención de 0 o más días. | CA-01 | T-HU045-01 |
| RF-02 | `createLlmClient(settings)` devuelve el adaptador del proveedor configurado y se resuelve en cada turno. | CA-02 | T-HU045-02 |
| RF-03 | `GET` y `PUT /api/admin/ai-settings` devuelven `hasKey` y nunca la clave. | CA-03 | T-HU045-03 |
| RF-04 | `ai_settings` solo la lee `superuser`, se escribe desde el servidor y tiene trigger de auditoría. | CA-06 | T-HU045-04 |
| RF-05 | `POST /api/admin/ai-settings/test` envía un mensaje sin datos de pacientes y devuelve `ok` o el motivo del fallo. | CA-04 | T-HU045-05 |
| RF-06 | Sin configuración activa o sin clave, la conversación responde `assistant_unavailable`. | CA-05 | T-HU045-06 |
| RF-07 | La sección `dashboard/ia` permite editar, probar y activar. | CA-01, CA-04 | T-HU045-07 |
| RF-08 | `publicAiInfo` entrega a `/politicas` solo proveedor y retención. | CA-07 | T-HU045-08 |

## 4. Diseño técnico

**Datos.** `<ts>_create_ai_settings.sql`: tabla `ai_settings` (`provider`, `model`, `region`, `retention_days`, `active`, `updated_by`, `updated_at`), una sola fila, con RLS y trigger `private.audit()`.

**Lógica.**

```ts
// shared/utils/aiSettings.ts
export const AI_PROVIDERS: readonly AiProvider[] // id, nombre y variable de entorno de la clave
export function validateAiSettings(input: unknown): ValidationResult<AiSettings>
export function publicAiInfo(settings: AiSettings | null): { provider: string, retentionDays: number } | null
// server/utils/llm/client.ts
export function createLlmClient(settings: AiSettings | null, env: Record<string, string | undefined>): LlmClient
```

**API.** `GET` · `PUT /api/admin/ai-settings` · `POST /api/admin/ai-settings/test`

**Interfaz.** `pages/dashboard/ia.vue`, visible solo para `superuser`.

**i18n.** `ai.settings.*`

**Cambiar de proveedor.** Desde la sección se elige entre los proveedores que ya tienen adaptador y clave en el servidor. Sumar un proveedor nuevo sí requiere código: su adaptador de `LlmClient` y su variable de entorno.

## 5. Pruebas unitarias

Una prueba se nombra con su id: `it('T-HU045-01 …')`. La HU pasa a **Implementada** cuando todas están en verde.

| Id | Archivo | Caso | Resultado esperado | RF |
|---|---|---|---|---|
| T-HU045-01 | `test/unit/llm/aiSettings.test.ts` | proveedor desconocido, modelo vacío, retención -1 | 3 errores | RF-01 |
| T-HU045-02 | `test/unit/llm/createLlmClient.test.ts` | dos configuraciones seguidas | un adaptador distinto para cada una | RF-02 |
| T-HU045-03 | `test/unit/llm/aiSettingsHandler.test.ts` | leer con clave definida | `hasKey: true` y sin la clave | RF-03 |
| T-HU045-04 | `supabase/tests/ai_settings.test.sql` | `user` y `evaluator` leen; `superuser` cambia el modelo | 0 filas; fila en `audit_log` | RF-04 |
| T-HU045-05 | `test/unit/llm/testConnection.test.ts` | adaptador que responde y que falla | `ok: true`; motivo del fallo | RF-05 |
| T-HU045-06 | `test/unit/llm/createLlmClient.test.ts` | sin configuración; sin clave | `assistant_unavailable` | RF-06 |
| T-HU045-07 | `test/nuxt/pages/aiSettings.test.ts` | montar sin clave definida | aviso y botón de activar deshabilitado | RF-07 |
| T-HU045-08 | `test/unit/llm/aiSettings.test.ts` | `publicAiInfo` de una configuración completa | solo proveedor y retención | RF-08 |

## 6. Fuera de alcance y preguntas abiertas

- Editar el prompt, los límites de seguridad o las claves desde la interfaz.
- **Pregunta abierta:** con qué proveedor o proveedores se construyen los primeros adaptadores (D-6).

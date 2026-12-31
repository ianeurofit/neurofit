# HU046 · Conversación por voz y elección de la forma de responder

> **Prioridad:** P0 (exigencia del cliente, 2026-12-30) · **Sprint:** 3 · **Épica 5 — Motor conversacional con slot-filling**  
> **Dependencias:** [HU015](HU015-spec.md), [HU045](HU045-spec.md), [HU019](HU019-spec.md), [HU002](HU002-spec.md)  
> **Rector:** [specs.md](specs.md) · **Reglas:** [constitution.md](../docs/constitution.md) · **Estado:** Implementada

## 1. Historia

**Como** paciente **quiero** elegir si respondo hablando, escribiendo o en el formulario **para** usar la forma que me resulte más natural.

La voz **se añade** a lo que ya existe: el chat escrito (HU015) y el formulario (HU011) se conservan igual.

## 2. Criterios de aceptación

- **CA-01.** Al empezar o retomar, la persona elige entre **Hablar**, **Escribir** y **Formulario**, y puede cambiar en cualquier momento sin perder respuestas.
- **CA-02.** Se toca **Empezar a conversar** una sola vez: el asistente habla, escucha, detecta solo cuándo la persona terminó, responde y vuelve a escuchar, hasta que toque **Terminar**. *(Cambiado el 2026-12-30: antes se tocaba un botón en cada turno.)*
- **CA-03.** El asistente responde con voz femenina y acento mexicano generada por la IA configurada; se puede interrumpir, y el texto siempre está visible. Si la IA no puede generar la voz, se usa la del navegador.
- **CA-04.** Las alertas de riesgo y el filtro de diagnósticos se aplican igual que al escribir.
- **CA-05.** El audio no se guarda: solo el texto.
- **CA-06.** Antes del primer uso, la persona acepta que su voz se envía al proveedor de IA. Si no acepta, o no hay micrófono o el proveedor no admite audio, puede escribir o usar el formulario.
- **CA-07.** Funciona a 320 px, con botones grandes, en tema claro y oscuro, con teclado y en `es` y `en`.

Se cumplen además los [criterios transversales](specs.md#10-criterios-transversales).

## 3. Requisitos funcionales

| RF | Requisito | Cubre | Pruebas |
|---|---|---|---|
| RF-01 | Selector de forma de responder; la elegida se recuerda en el dispositivo. | CA-01 | T-HU046-01 |
| RF-02 | `useRecorder` graba (máximo 90 s) y avisa cuando la persona calla 1,8 s, o si pasan 20 s sin voz; informa si no hay micrófono o permiso. | CA-02, CA-06 | T-HU046-02, T-HU046-08 |
| RF-03 | `POST /api/assessments/:id/conversation/transcriptions`: mismo control de acceso que los mensajes; valida tipo y tamaño (≤ 5 MB); devuelve el texto y no guarda el audio. 422 `invalid_audio`, 503 `voice_unavailable`. | CA-02, CA-05 | T-HU046-03, T-HU046-04 |
| RF-04 | El texto transcrito entra por `POST …/conversation/messages`, sin atajos. | CA-04 | T-HU046-05 |
| RF-05 | `useSpeaker` reproduce la voz de `POST …/conversation/speech`, que lee solo la última respuesta guardada (o el saludo); si falla usa la del navegador. | CA-03 | T-HU046-06, T-HU046-09 |
| RF-06 | El consentimiento de voz se pide una vez y queda registrado con su versión. | CA-06 | T-HU046-08 | `test/unit/vad.test.ts` | voz y luego silencio; solo silencio | termina; avisa inactividad | RF-02 |
| T-HU046-09 | `test/unit/llm/speak.test.ts` | respuesta a voz con Google; otro proveedor | WAV; 503 | RF-05 |
| T-HU046-07 |

## 4. Diseño técnico

**Escuchar.** El navegador graba y el servidor pide la transcripción al proveedor de IA (hoy Google). No se usa el reconocimiento de voz del navegador, que Firefox no ofrece. `createTranscriber` (`server/utils/llm/transcribe.ts`) lo hace con Google; con los demás proveedores responde `voice_unavailable`. El navegador convierte la grabación a WAV mono de 16 kHz, que Google recibe como `input_audio` en su API compatible (comprobado en su documentación el 2026-12-30, que no dice qué modelos admiten audio).

**Hablar.** El servidor pide la voz a `gemini-3.8-flash-lite-tts` (API Interactions de Google, documentación del 2026-12-30), voz `Sulafat` con indicación de acento mexicano. No acepta texto del cliente. El audio no se guarda. Respaldo: `speechSynthesis`, que en Linux necesita `speech-dispatcher`.

**Flujo.** Hablar → escuchar → detectar silencio → transcribir → enviar → hablar, en bucle. No se puede hablar encima del asistente (se interrumpe con un botón). Se envía sin pedir revisión.

**Interfaz.** `ResponseModePicker.vue`, `VoiceControls.vue`, dentro de `ChatPanel.vue`.

**i18n.** `assessment.chat.voice.*`, `assessment.mode.*`

## 5. Pruebas unitarias

| Id | Archivo | Caso | Resultado esperado | RF |
|---|---|---|---|---|
| T-HU046-01 | `test/nuxt/components/ResponseModePicker.test.ts` | elegir cada forma | emite la elegida y la recuerda | RF-01 |
| T-HU046-02 | `test/nuxt/composables/useRecorder.test.ts` | sin permiso de micrófono | estado `denied`, sin audio | RF-02 |
| T-HU046-03 | `test/unit/llm/transcribe.test.ts` | audio de tipo no admitido o de 6 MB | 422 | RF-03 |
| T-HU046-04 | `test/unit/llm/transcribe.test.ts` | proveedor sin audio | 503 `voice_unavailable` | RF-03 |
| T-HU046-05 | `test/nuxt/components/VoiceControls.test.ts` | terminar de grabar | envía el texto transcrito como mensaje | RF-04 |
| T-HU046-06 | `test/nuxt/composables/useSpeaker.test.ts` | respuesta nueva en modo voz | se lee en el idioma activo; `stop()` la detiene | RF-05 |
| T-HU046-08 | `test/unit/vad.test.ts` | voz y luego silencio; solo silencio | termina; avisa inactividad | RF-02 |
| T-HU046-09 | `test/unit/llm/speak.test.ts` | respuesta a voz con Google; otro proveedor | WAV; 503 | RF-05 |
| T-HU046-07 | `test/nuxt/components/VoiceControls.test.ts` | sin consentimiento de voz | no graba hasta aceptarlo | RF-06 |

## 6. Fuera de alcance y preguntas abiertas

- **Fuera de alcance:** conversación en vivo tipo llamada (no permite revisar la respuesta antes de que se oiga).
- **Limitación conocida:** la voz (escuchar y hablar) solo funciona con Google. Cambiar de proveedor en el panel cambia el chat escrito; la voz de otro proveedor hay que programarla.
- **Pendiente:** elegir el proveedor de pago (equipo económico) y, con él, revisar la velocidad; hoy cada turno hace al menos tres llamadas.
- **Antes de usarse con pacientes reales:** un abogado revisa el consentimiento de voz y la política de privacidad; se confirma cuánto tiempo conserva Google el audio; no usar la clave gratuita.
- **Pregunta abierta:** ¿el evaluador también usa la voz cuando responde por un paciente? Propuesta: no en esta historia.

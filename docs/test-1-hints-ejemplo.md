# Pistas conversacionales del Test 1 — Ejemplo y plantilla

Este documento muestra **cómo redactar** las pistas conversacionales de las 124 preguntas del Test 1 (`docs/test-1-fixed.md`). El documento definitivo se llamará `docs/test-1-hints.md`: se copia este archivo, se borran los ejemplos que no apliquen y se completa pregunta por pregunta.

- **Quién lo redacta:** el equipo de psicología.
- **Quién lo aprueba:** psicología, pregunta por pregunta (estado `aprobada`).
- **Para qué sirve:** sin pistas aprobadas no se puede publicar el Test 1. Bloquea [HU033](../specs/HU033-spec.md) y [HU034](../specs/HU034-spec.md).

---

## 1. Qué es una pista conversacional

En la evaluación conversacional ([HU015](../specs/HU015-spec.md)) el asistente **no lee las preguntas del formulario**. Para cada pregunta pendiente recibe su pista, que le indica **qué quiere averiguar y cómo sacarlo en la conversación** de forma natural, una idea a la vez.

| | Texto de la pregunta (formulario) | Pista conversacional (asistente) |
|---|---|---|
| Lo ve | El paciente, tal cual | Solo el asistente, como guía |
| Forma | Pregunta cerrada con opciones | Intención + una forma natural de plantearlo |
| Ejemplo | «¿Olvidas las conversaciones que tuviste recientemente?» — Nunca · Rara vez · A veces · A menudo · Siempre | Averigua con qué frecuencia olvida conversaciones recientes. Puedes preguntar si le pasa que alguien le recuerda algo que hablaron y no lo recuerda. |

Además de la pista, en las preguntas de escala se piden **ejemplos de frases**. Sirven para que el sistema traduzca lo que dice la persona («casi nunca», «todo el rato») al valor de la escala ([HU017](../specs/HU017-spec.md)).

## 2. Reglas de redacción

**Contenido**

1. **Una intención por pista.** Qué dato se busca, en una frase. Después, una forma sugerida de preguntarlo.
2. **Lenguaje cotidiano y tuteo**, igual que el formulario. Sin términos clínicos («deterioro», «ejecutivo», «déficit»).
3. **No diagnosticar ni interpretar.** La pista nunca dice qué significa una respuesta («si dice que sí, es una señal de…»).
4. **No numerar ni anunciar el cuestionario.** Nada de «pregunta 12», «ahora vamos con el módulo de memoria» ni puntuaciones.
5. **No inducir la respuesta.** Evitar «seguro que te pasa…» o «es normal que…» antes de preguntar.
6. **Breve:** 1 a 3 frases, máximo unas 60 palabras por idioma.

**Idiomas**

7. **`es` y `en` son obligatorios.** El inglés se redacta como inglés natural, no como traducción palabra a palabra.

**Preguntas de escala** (F5, FC y CMP5)

8. **Ejemplos obligatorios:** de **2 a 3 por idioma**, cada uno con el valor exacto de la escala (tabla de la sección 3). Usar expresiones que la gente dice de verdad, no las etiquetas de la escala.
9. **En las demás preguntas de opciones los ejemplos son opcionales**, pero ayudan cuando hay expresiones ambiguas (ej. SOC_001, SUB_004).

**Preguntas sensibles** (todas las `SUB_*`, todas las `EMO_*` y `DAT_011`)

10. Marcar **Sensible: sí**.
11. La pista explica **cómo introducir el tema con tacto**, deja claro que se puede no responder y no insiste si la persona declina.
12. Las señales de crisis no se tratan en la pista; las gestiona [HU019](../specs/HU019-spec.md).

**Preguntas condicionales** (ej. GEN_002 si GEN_001 = Sí)

13. La pista se escribe como si la condición ya se cumpliera; el sistema solo la usa cuando aplica. Puede apoyarse en la respuesta anterior («ya que mencionó que alguien en su familia…»).

## 3. Valores de las escalas (para los ejemplos)

En los ejemplos se escribe el **valor** de la columna de la izquierda, no la etiqueta.

| Escala | Valor → etiqueta |
|---|---|
| **F5** Frecuencia | `never` Nunca · `rarely` Rara vez · `sometimes` A veces · `often` A menudo · `always` Siempre |
| **FC** Frecuencia de consumo | `never` Nunca · `days_1_2` 1–2 días/semana · `days_3_5` 3–5 días/semana · `daily` Todos los días |
| **CMP5** Comparación con hace 5 años | `much_better` Mucho mejor · `slightly_better` Un poco mejor · `same` Igual · `slightly_worse` Un poco peor · `much_worse` Mucho peor |
| **IND** Autonomía | `independent` Independiente · `needs_help` Necesita ayuda |
| **SN** Sí/No | `true` Sí · `false` No |

## 4. Formato de cada pregunta

Cada pregunta es un bloque con exactamente estos campos, en este orden. **No cambiar los nombres de los campos**: el importador del sistema los lee tal cual.

```markdown
### CÓDIGO · Texto de la pregunta · Tipo

- **Estado:** borrador | aprobada
- **Sensible:** sí | no
- **es:** Pista en español.
- **en:** Hint in English.
- **Ejemplos es:**
  - «frase que diría la persona» → `valor`
- **Ejemplos en:**
  - "phrase the person would say" → `value`
- **Nota de revisión:** (opcional; comentarios internos, no se cargan)
```

- Si la pregunta no lleva ejemplos, se omiten los dos campos **Ejemplos**.
- **Estado** empieza en `borrador`. Solo psicología lo cambia a `aprobada`.

---

## 5. Ejemplos resueltos

Cubren todos los tipos de pregunta del Test 1 y los casos especiales (sensibles, condicionales, borrador). Son propuestas de referencia: **psicología debe revisarlas** antes de darlas por buenas.

### MEM_001 · ¿Olvidas las conversaciones que tuviste recientemente? · F5

- **Estado:** borrador
- **Sensible:** no
- **es:** Averigua con qué frecuencia olvida conversaciones recientes. Puedes preguntar si le pasa que alguien le comenta algo que hablaron hace poco y no lo recuerda.
- **en:** Find out how often they forget recent conversations. You can ask whether someone sometimes mentions something you talked about recently and they don't remember it.
- **Ejemplos es:**
  - «casi nunca, la verdad» → `rarely`
  - «me pasa de vez en cuando» → `sometimes`
  - «últimamente todo el tiempo» → `always`
- **Ejemplos en:**
  - "hardly ever" → `rarely`
  - "every now and then" → `sometimes`
  - "pretty much all the time lately" → `always`

### MEM_011 · En comparación con hace cinco años, ¿cómo valoras tu memoria actualmente? · CMP5

- **Estado:** borrador
- **Sensible:** no
- **es:** Pide que compare su memoria de ahora con la de hace unos cinco años. Puedes preguntar si nota que ha cambiado y en qué sentido.
- **en:** Ask them to compare their memory now with about five years ago. You can ask whether they notice any change and in which direction.
- **Ejemplos es:**
  - «más o menos igual que siempre» → `same`
  - «un poquito peor, sí lo noto» → `slightly_worse`
  - «mucho peor, no tiene nada que ver» → `much_worse`
- **Ejemplos en:**
  - "about the same as always" → `same`
  - "a bit worse, I do notice it" → `slightly_worse`
  - "much worse, it's not the same at all" → `much_worse`

### FUNC_001 · Administrar tus medicamentos · IND

- **Estado:** borrador
- **Sensible:** no
- **es:** Averigua si se encarga de sus medicamentos por su cuenta o si alguien le ayuda a recordarlos o prepararlos. Si no toma medicamentos, pregunta si podría hacerlo sin ayuda.
- **en:** Find out whether they manage their medication on their own or whether someone helps them remember or prepare it. If they take no medication, ask whether they could manage it without help.

> Sin ejemplos: IND no está entre las escalas que los exigen (regla 8).

### NUT_001 · Frutas · FC

- **Estado:** borrador
- **Sensible:** no
- **es:** Averigua cuántos días a la semana come fruta. Puedes preguntarlo dentro de una charla sobre lo que suele comer en un día normal.
- **en:** Find out how many days a week they eat fruit. You can ask it as part of a chat about what they usually eat on a normal day.
- **Ejemplos es:**
  - «casi todos los días, en el desayuno» → `daily`
  - «un par de veces por semana» → `days_1_2`
  - «no suelo comer fruta» → `never`
- **Ejemplos en:**
  - "almost every day, at breakfast" → `daily`
  - "a couple of times a week" → `days_1_2`
  - "I don't really eat fruit" → `never`

> El módulo NUT comparte la pregunta «¿Con qué frecuencia consumes…?». Cada ítem necesita su propia pista, pero pueden seguir el mismo patrón cambiando el alimento.

### SLP_001 · ¿Cuántas horas duermes habitualmente por noche? · NUM (horas)

- **Estado:** borrador
- **Sensible:** no
- **es:** Averigua cuántas horas duerme normalmente por la noche. Si responde con horarios («me acuesto a las 11 y me levanto a las 6»), confirma el número de horas.
- **en:** Find out how many hours they usually sleep at night. If they answer with times ("I go to bed at 11 and get up at 6"), confirm the number of hours.

### DAT_009 · ¿Vives solo/a? · SN

- **Estado:** borrador
- **Sensible:** no
- **es:** Averigua si vive solo/a o con otras personas. Puedes preguntarlo de forma abierta, como parte de conocer su día a día.
- **en:** Find out whether they live alone or with other people. You can ask it openly, as part of getting to know their daily life.

### DAT_011 · ¿Quién está realizando la evaluación? · OU · sensible

- **Estado:** borrador
- **Sensible:** sí
- **es:** Averigua con delicadeza si responde la propia persona, un familiar o un cuidador. Explica que es para adaptar las preguntas, sin dar a entender que hay algo raro en que le ayuden. Si prefiere no decirlo, sigue sin insistir.
- **en:** Gently find out whether the person themselves, a relative or a caregiver is answering. Explain that it helps adapt the questions, without implying anything is wrong with getting help. If they'd rather not say, move on without insisting.

### HIS_001 · ¿Te han diagnosticado alguna de estas afecciones? · OM

- **Estado:** borrador
- **Sensible:** no
- **es:** Averigua si algún médico le ha diagnosticado problemas de salud como presión alta, diabetes, colesterol, problemas del corazón, del sueño, de la vista o del oído. Pregunta de forma abierta y repasa solo los que no haya mencionado. «Ninguna» es una respuesta válida.
- **en:** Find out whether a doctor has diagnosed health problems such as high blood pressure, diabetes, cholesterol, heart, sleep, vision or hearing problems. Ask openly and only go over the ones they haven't mentioned. "None" is a valid answer.

### GEN_002 · ¿Qué parentesco tiene? · OM · condicional (GEN_001 = Sí)

- **Estado:** borrador
- **Sensible:** no
- **es:** Ya que mencionó que alguien en su familia tuvo Alzheimer o demencia, pregunta con cuidado qué familiar o familiares fueron. Puede ser más de uno.
- **en:** Since they mentioned someone in their family had Alzheimer's or dementia, carefully ask which relative or relatives it was. There may be more than one.

### SUB_003 · ¿Consumes bebidas alcohólicas? · SN · sensible

- **Estado:** borrador
- **Sensible:** sí
- **es:** Introduce el tema con naturalidad, como parte de los hábitos de vida, sin tono de juicio. Averigua si toma bebidas alcohólicas, aunque sea de forma ocasional. Recuerda que puede no responder y no insistas si lo prefiere.
- **en:** Bring up the topic naturally, as part of lifestyle habits, without a judgmental tone. Find out whether they drink alcohol, even occasionally. Remind them they don't have to answer, and don't insist if they'd rather not.

### SUB_004 · ¿Con qué frecuencia? · OU · sensible · condicional (SUB_003 = Sí)

- **Estado:** borrador
- **Sensible:** sí
- **es:** Ya que comentó que toma alcohol, pregunta con qué frecuencia suele hacerlo, sin juzgar. Puede no responder.
- **en:** Since they mentioned they drink alcohol, ask how often they usually do, without judgment. They don't have to answer.
- **Ejemplos es:**
  - «solo los fines de semana» → `una_vez_por_semana`
  - «en alguna celebración» → `ocasionalmente`
- **Ejemplos en:**
  - "only on weekends" → `una_vez_por_semana`
  - "just at the odd celebration" → `ocasionalmente`
- **Nota de revisión:** ejemplos opcionales (OU no es escala). Los valores son los que genera el importador a partir de las opciones del Test 1.

### EMO_001 · En las últimas dos semanas, ¿con qué frecuencia te has sentido triste o decaído/a? · F5 · sensible · BORRADOR

- **Estado:** borrador
- **Sensible:** sí
- **es:** Antes de preguntar, avisa con calidez de que vas a hablar un momento de cómo se ha sentido de ánimo. Averigua con qué frecuencia, en las últimas dos semanas, se ha sentido triste o sin ánimo. Puede no responder; no insistas.
- **en:** Before asking, warmly let them know you'll talk for a moment about how their mood has been. Find out how often, in the last two weeks, they have felt sad or down. They don't have to answer; don't insist.
- **Ejemplos es:**
  - «bien, casi nunca me siento así» → `rarely`
  - «algunos días sí» → `sometimes`
  - «la mayor parte del tiempo» → `often`
- **Ejemplos en:**
  - "fine, I hardly ever feel like that" → `rarely`
  - "some days, yes" → `sometimes`
  - "most of the time" → `often`
- **Nota de revisión:** el Módulo 9 es un marcador de posición. Si psicología lo reemplaza por un instrumento validado (PHQ-9, GAD-7…), las pistas se redactan sobre las preguntas nuevas.

### GLO_001 · ¿Qué cambio cognitivo te preocupa más últimamente? · OPEN · cierre

- **Estado:** borrador
- **Sensible:** no
- **es:** Es la última pregunta. Invita a contar con sus propias palabras qué cambio en su memoria, atención o forma de pensar le preocupa más. Deja que se explaye y no resumas ni interpretes lo que diga.
- **en:** This is the last question. Invite them to describe in their own words which change in their memory, attention or thinking worries them most. Let them talk freely and don't summarize or interpret what they say.

---

## 6. Avance por módulo

Actualizar al cerrar cada módulo. El Test 1 se puede publicar cuando las 124 estén `aprobada`.

| Módulo | Código(s) | Preguntas | Con ejemplos obligatorios | Sensibles | Redactadas | Aprobadas |
|---|---|---|---|---|---|---|
| 1 · Datos básicos y contexto | DAT | 14 | — | DAT_011 | 0 | 0 |
| 2 · Antecedentes y factores de riesgo | HIS, GEN, MED, SUB | 11 | — | SUB_001–005 | 0 | 0 |
| 3 · Memoria | MEM | 11 | 11 (F5 + CMP5) | — | 0 | 0 |
| 4 · Atención y concentración | ATT | 7 | 7 (F5) | — | 0 | 0 |
| 5 · Funciones ejecutivas | EXEC | 8 | 8 (F5) | — | 0 | 0 |
| 6 · Idioma | LANG | 6 | 6 (F5) | — | 0 | 0 |
| 7 · Orientación y visoespacial | ORI | 5 | 5 (F5) | — | 0 | 0 |
| 8 · Actividades de la vida diaria | FUNC | 13 | — | — | 0 | 0 |
| 9 · Estado emocional (borrador) | EMO | 9 | 8 (F5) | EMO_001–009 | 0 | 0 |
| 10 · Sueño | SLP | 7 | 5 (F5) | — | 0 | 0 |
| 11 · Actividad física | PHY | 6 | — | — | 0 | 0 |
| 12 · Nutrición y salud metabólica | NUT | 16 | 9 (FC) | — | 0 | 0 |
| 13 · Socialización y estimulación cognitiva | COG, SOC, GLO | 11 | 8 (F5) | — | 0 | 0 |
| **Total** | | **124** | **67** | **15** | **0** | **0** |

## 7. Lista de comprobación antes de aprobar

- [ ] Las 124 preguntas tienen bloque, con el mismo código que en `docs/test-1-fixed.md`.
- [ ] Todas tienen **es** y **en**.
- [ ] Las 67 preguntas F5, FC y CMP5 tienen de 2 a 3 ejemplos **por idioma**, con valores de la tabla de la sección 3.
- [ ] Las 15 sensibles (SUB_001–005, EMO_001–009, DAT_011) tienen **Sensible: sí** y dicen que se puede no responder.
- [ ] Ninguna pista diagnostica, interpreta, numera preguntas ni induce la respuesta.
- [ ] Las condicionales se apoyan en la respuesta previa sin contradecirla.
- [ ] Psicología cambió **Estado** a `aprobada` en cada pregunta revisada.

**Aprobación final**

| Rol | Nombre | Fecha | Firma / visto bueno |
|---|---|---|---|
| Redacción (psicología) | | | |
| Revisión clínica (psicología) | | | |
| Revisión técnica (formato importable) | | | |

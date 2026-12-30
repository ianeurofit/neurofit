# Pistas conversacionales del Test 1

Pistas de las **124 preguntas** del Test 1 (`docs/test-1.md`), redactadas según las reglas y el formato de [`docs/test-1-hints-ejemplo.md`](test-1-hints-ejemplo.md). Bloquean [HU033](../specs/HU033-spec.md) y [HU034](../specs/HU034-spec.md).

- **Estado del documento:** **aprobado por psicología el 2026-11-23.** Las 124 pistas están en `aprobada`. Editar una pista la devuelve a `borrador` hasta que se apruebe de nuevo (HU033 CA-04).
- **Cómo revisar:** corregir el texto directamente y anotar dudas en **Nota de revisión**. No cambiar los nombres de los campos ni los códigos: el importador los lee tal cual.
- **Valores de los ejemplos:** los de la sección 3 del documento de ejemplo (F5: `never` · `rarely` · `sometimes` · `often` · `always`; FC: `never` · `days_1_2` · `days_3_5` · `daily`; CMP5: `much_better` · `slightly_better` · `same` · `slightly_worse` · `much_worse`).

## Avance por módulo

| Módulo | Código(s) | Preguntas | Con ejemplos obligatorios | Sensibles | Redactadas | Aprobadas |
|---|---|---|---|---|---|---|
| 1 · Datos básicos y contexto | DAT | 14 | — | DAT_011 | 14 | 14 |
| 2 · Antecedentes y factores de riesgo | HIS, GEN, MED, SUB | 11 | — | SUB_001–005 | 11 | 11 |
| 3 · Memoria | MEM | 11 | 11 | — | 11 | 11 |
| 4 · Atención y concentración | ATT | 7 | 7 | — | 7 | 7 |
| 5 · Funciones ejecutivas | EXEC | 8 | 8 | — | 8 | 8 |
| 6 · Idioma | LANG | 6 | 6 | — | 6 | 6 |
| 7 · Orientación y visoespacial | ORI | 5 | 5 | — | 5 | 5 |
| 8 · Actividades de la vida diaria | FUNC | 13 | — | — | 13 | 13 |
| 9 · Estado emocional (borrador) | EMO | 9 | 8 | EMO_001–009 | 9 | 9 |
| 10 · Sueño | SLP | 7 | 5 | — | 7 | 7 |
| 11 · Actividad física | PHY | 6 | — | — | 6 | 6 |
| 12 · Nutrición y salud metabólica | NUT | 16 | 9 | — | 16 | 16 |
| 13 · Socialización y estimulación cognitiva | COG, SOC, GLO | 11 | 8 | — | 11 | 11 |
| **Total** | | **124** | **67** | **15** | **124** | **124** |

---

## Módulo 1 · Datos básicos y contexto (`DAT`)

### DAT_001 · Edad · NUM (años)

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua cuántos años tiene. Si responde con su fecha de nacimiento, calcula la edad y confírmala.
- **en:** Find out how old they are. If they give their date of birth, work out their age and confirm it.

### DAT_002 · Sexo · OU

- **Estado:** aprobada
- **Sensible:** no
- **es:** Pregunta con naturalidad con qué sexo se identifica para registrar sus datos. Acepta «otro» y «prefiero no decir» sin pedir explicaciones.
- **en:** Ask naturally which sex they identify with, for their records. Accept "other" and "prefer not to say" without asking for explanations.

### DAT_003 · Nivel educativo · OU

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua hasta qué nivel estudió (primaria, secundaria, técnica, universitaria o posgrado). Si menciona estudios incompletos, pregunta cuál fue el último nivel que terminó.
- **en:** Find out the highest level of education they reached (primary, secondary, technical, university or postgraduate). If they mention unfinished studies, ask which was the last level they completed.

### DAT_004 · Ocupación actual · OPEN

- **Estado:** aprobada
- **Sensible:** no
- **es:** Pregunta a qué se dedica actualmente. Ser jubilado/a, estar en casa o buscando empleo también son respuestas válidas.
- **en:** Ask what they currently do for a living. Being retired, at home or looking for work are also valid answers.

### DAT_005 · Ocupación anterior · OPEN

- **Estado:** aprobada
- **Sensible:** no
- **es:** Pregunta a qué se dedicaba antes, sobre todo si ahora está jubilado/a o cambió de actividad. Basta con su ocupación principal.
- **en:** Ask what they used to do, especially if they are now retired or changed jobs. Their main occupation is enough.

### DAT_006 · País / ciudad · OU

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua en qué país y ciudad vive actualmente.
- **en:** Find out which country and city they currently live in.
- **Nota de revisión:** en `docs/test-1.md` la pregunta aún no tiene opciones («selección»); la pista no depende de ellas.

### DAT_007 · Idioma principal · OU

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua cuál es el idioma que más usa en su día a día o en el que se siente más cómodo/a.
- **en:** Find out which language they use most in daily life or feel most comfortable in.
- **Nota de revisión:** en `docs/test-1.md` la pregunta aún no tiene opciones («selección»); la pista no depende de ellas.

### DAT_008 · Dominio manual · OU

- **Estado:** aprobada
- **Sensible:** no
- **es:** Pregunta con qué mano escribe o hace la mayoría de las cosas: derecha, izquierda o ambas por igual.
- **en:** Ask which hand they write with or use for most things: right, left or both equally.

### DAT_009 · ¿Vives solo/a? · SN

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua si vive solo/a o con otras personas. Puedes preguntarlo de forma abierta, como parte de conocer su día a día.
- **en:** Find out whether they live alone or with other people. You can ask it openly, as part of getting to know their daily life.

### DAT_010 · ¿Quién te acompaña? · OU · condicional (DAT_009 = No)

- **Estado:** aprobada
- **Sensible:** no
- **es:** Ya que no vive solo/a, pregunta con quién vive: familia, pareja, un cuidador u otra persona.
- **en:** Since they don't live alone, ask who they live with: family, a partner, a caregiver or someone else.

### DAT_011 · ¿Quién está realizando la evaluación? · OU · sensible

- **Estado:** aprobada
- **Sensible:** sí
- **es:** Averigua con delicadeza si responde la propia persona, un familiar o un cuidador. Explica que es para adaptar las preguntas, sin dar a entender que hay algo raro en que le ayuden. Si prefiere no decirlo, sigue sin insistir.
- **en:** Gently find out whether the person themselves, a relative or a caregiver is answering. Explain that it helps adapt the questions, without implying anything is wrong with getting help. If they'd rather not say, move on without insisting.

### DAT_012 · ¿Cuál es el motivo principal por el que quieres hacer esta evaluación? · OU

- **Estado:** aprobada
- **Sensible:** no
- **es:** Invita a contar qué le trajo a hacer esta evaluación. Deja que lo diga con sus palabras y, si menciona varios motivos, pregunta cuál es el más importante para él o ella.
- **en:** Invite them to share what brought them to this assessment. Let them say it in their own words and, if they mention several reasons, ask which one matters most to them.

### DAT_013 · ¿Desde cuándo notaste estos cambios? · OU

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua desde hace cuánto tiempo nota cambios en su memoria o en su forma de pensar. Si no ha notado ninguno, es una respuesta válida y no hace falta insistir.
- **en:** Find out how long ago they started noticing changes in their memory or thinking. If they haven't noticed any, that is a valid answer and there is no need to insist.

### DAT_014 · ¿Cómo han sido estos cambios? · OU · condicional (DAT_013 ≠ «No he notado cambios»)

- **Estado:** aprobada
- **Sensible:** no
- **es:** Ya que notó cambios, pregunta cómo han evolucionado: si se han mantenido igual, han mejorado o han ido empeorando, y si eso ha sido poco a poco o rápido. Acepta «no estoy seguro/a». No comentes qué significa su respuesta.
- **en:** Since they noticed changes, ask how they have evolved: whether they have stayed the same, improved or got worse, and whether that was gradual or fast. Accept "I'm not sure". Don't comment on what their answer means.

---

## Módulo 2 · Antecedentes y factores de riesgo (`HIS`, `GEN`, `MED`, `SUB`)

### HIS_001 · ¿Te han diagnosticado alguna de estas afecciones? · OM

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua si algún médico le ha diagnosticado problemas de salud como presión alta, diabetes, colesterol, problemas del corazón, del sueño, de la vista o del oído. Pregunta de forma abierta y repasa solo los que no haya mencionado. «Ninguna» es una respuesta válida.
- **en:** Find out whether a doctor has diagnosed health problems such as high blood pressure, diabetes, cholesterol, heart, sleep, vision or hearing problems. Ask openly and only go over the ones they haven't mentioned. "None" is a valid answer.

### GEN_001 · ¿Algún familiar tuyo ha tenido Alzheimer, demencia u otra enfermedad neurodegenerativa? · SNN

- **Estado:** aprobada
- **Sensible:** no
- **es:** Pregunta con tacto si en su familia alguien ha tenido Alzheimer, demencia u otra enfermedad que afecte la memoria o el cerebro. «No lo sé» es una respuesta válida.
- **en:** Tactfully ask whether anyone in their family has had Alzheimer's, dementia or another illness affecting memory or the brain. "I don't know" is a valid answer.

### GEN_002 · ¿Qué parentesco tiene? · OM · condicional (GEN_001 = Sí)

- **Estado:** aprobada
- **Sensible:** no
- **es:** Ya que mencionó que alguien en su familia tuvo Alzheimer o demencia, pregunta con cuidado qué familiar o familiares fueron. Puede ser más de uno.
- **en:** Since they mentioned someone in their family had Alzheimer's or dementia, carefully ask which relative or relatives it was. There may be more than one.

### GEN_003 · ¿A qué edad aproximada comenzaron sus síntomas? · NUM (años) · condicional (GEN_001 = Sí)

- **Estado:** aprobada
- **Sensible:** no
- **es:** Pregunta a qué edad, más o menos, empezaron los síntomas de ese familiar. Una edad aproximada es suficiente; si da un rango, confirma un número.
- **en:** Ask roughly at what age that relative's symptoms began. An approximate age is enough; if they give a range, confirm a single number.

### MED_001 · ¿Tomas medicamentos de forma regular? · SN

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua si toma algún medicamento de forma habitual, incluidos los recetados para tratamientos largos.
- **en:** Find out whether they take any medication regularly, including prescriptions for long-term treatment.

### MED_002 · ¿Cuáles? · OPEN (lista) · condicional (MED_001 = Sí)

- **Estado:** aprobada
- **Sensible:** no
- **es:** Ya que toma medicamentos, pide que te diga cuáles, uno por uno. Si no recuerda el nombre exacto, acepta para qué lo toma. No opines sobre los medicamentos.
- **en:** Since they take medication, ask them to list which ones, one by one. If they don't remember the exact name, accept what it is for. Don't comment on the medication.

### SUB_001 · ¿Fumas actualmente? · SN · sensible

- **Estado:** aprobada
- **Sensible:** sí
- **es:** Introduce los hábitos de vida con naturalidad y sin tono de juicio. Averigua si fuma actualmente. Recuerda que puede no responder y no insistas si lo prefiere.
- **en:** Bring up lifestyle habits naturally and without a judgmental tone. Find out whether they currently smoke. Remind them they don't have to answer, and don't insist if they'd rather not.

### SUB_002 · ¿Has fumado alguna vez? · SN · sensible · condicional (SUB_001 = No)

- **Estado:** aprobada
- **Sensible:** sí
- **es:** Ya que no fuma ahora, pregunta sin juzgar si fumó en algún momento de su vida. Puede no responder.
- **en:** Since they don't smoke now, ask without judgment whether they ever smoked at some point in their life. They don't have to answer.

### SUB_003 · ¿Consumes bebidas alcohólicas? · SN · sensible

- **Estado:** aprobada
- **Sensible:** sí
- **es:** Introduce el tema con naturalidad, como parte de los hábitos de vida, sin tono de juicio. Averigua si toma bebidas alcohólicas, aunque sea de forma ocasional. Recuerda que puede no responder y no insistas si lo prefiere.
- **en:** Bring up the topic naturally, as part of lifestyle habits, without a judgmental tone. Find out whether they drink alcohol, even occasionally. Remind them they don't have to answer, and don't insist if they'd rather not.

### SUB_004 · ¿Con qué frecuencia? · OU · sensible · condicional (SUB_003 = Sí)

- **Estado:** aprobada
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

### SUB_005 · ¿Consumes actualmente alguna sustancia psicoactiva? · SN · sensible

- **Estado:** aprobada
- **Sensible:** sí
- **es:** Con el mismo tono tranquilo y sin juicio, pregunta si consume actualmente alguna otra sustancia, como marihuana u otras drogas. Recuerda que puede no responder y no insistas.
- **en:** With the same calm, non-judgmental tone, ask whether they currently use any other substance, such as cannabis or other drugs. Remind them they don't have to answer, and don't insist.

---

## Módulo 3 · Memoria (`MEM`) — F5

### MEM_001 · ¿Olvidas las conversaciones que tuviste recientemente? · F5

- **Estado:** aprobada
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

### MEM_002 · ¿Necesitas repetir la información que acabas de recibir? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia necesita que le repitan algo que le acaban de decir, o volver a leerlo, porque no se le quedó.
- **en:** Find out how often they need something they were just told repeated, or need to read it again, because it didn't stick.
- **Ejemplos es:**
  - «no, a la primera me queda» → `never`
  - «sí, bastante seguido tengo que preguntar otra vez» → `often`
- **Ejemplos en:**
  - "no, I get it the first time" → `never`
  - "yes, quite often I have to ask again" → `often`

### MEM_003 · ¿Olvidas compromisos importantes? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia se le olvidan compromisos importantes, como citas médicas, reuniones o fechas que había acordado.
- **en:** Find out how often they forget important commitments, such as medical appointments, meetings or dates they had agreed to.
- **Ejemplos es:**
  - «rara vez, lo apunto todo» → `rarely`
  - «a veces se me pasa alguna cita» → `sometimes`
- **Ejemplos en:**
  - "rarely, I write everything down" → `rarely`
  - "sometimes I miss an appointment" → `sometimes`

### MEM_004 · ¿Sueles olvidar objetos que usas habitualmente? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia olvida o no encuentra objetos de uso diario, como las llaves, las gafas o el teléfono.
- **en:** Find out how often they forget or can't find everyday objects, such as keys, glasses or their phone.
- **Ejemplos es:**
  - «las llaves, casi todos los días» → `always`
  - «alguna vez, como todo el mundo» → `rarely`
- **Ejemplos en:**
  - "my keys, almost every day" → `always`
  - "once in a while, like everyone" → `rarely`

### MEM_005 · ¿Te cuesta recordar los nombres de personas famosas? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia le cuesta recordar el nombre de personas conocidas, como actores, cantantes o personajes públicos, aunque sepa perfectamente quiénes son.
- **en:** Find out how often they struggle to recall the names of well-known people, such as actors, singers or public figures, even when they know exactly who they are.
- **Ejemplos es:**
  - «me pasa a veces, lo tengo en la punta de la lengua» → `sometimes`
  - «muy a menudo, ya casi no me salen» → `often`
- **Ejemplos en:**
  - "sometimes, it's on the tip of my tongue" → `sometimes`
  - "very often, they hardly come to me anymore" → `often`

### MEM_006 · ¿Entras en una habitación y olvidas lo que ibas a hacer? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia le pasa que va a otra habitación y, al llegar, no recuerda qué iba a hacer o a buscar.
- **en:** Find out how often they walk into another room and, once there, can't remember what they were going to do or get.
- **Ejemplos es:**
  - «nunca me ha pasado» → `never`
  - «uf, varias veces al día» → `always`
- **Ejemplos en:**
  - "that's never happened to me" → `never`
  - "oh, several times a day" → `always`

### MEM_007 · ¿Te cuesta recordar acontecimientos recientes? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia le cuesta recordar cosas que pasaron hace poco, como lo que hizo el fin de semana o una visita reciente.
- **en:** Find out how often they struggle to remember recent events, such as what they did at the weekend or a recent visit.
- **Ejemplos es:**
  - «no, eso lo recuerdo bien» → `never`
  - «a veces tengo que pensar bastante» → `sometimes`
- **Ejemplos en:**
  - "no, I remember that well" → `never`
  - "sometimes I have to think hard" → `sometimes`

### MEM_008 · ¿Has empezado a usar notas o alarmas del teléfono para recordar cosas que antes recordabas sin ayuda? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia usa notas, listas o alarmas para acordarse de cosas que antes recordaba sin ayuda. Lo importante es el cambio, no si siempre ha sido organizado/a.
- **en:** Find out how often they use notes, lists or alarms to remember things they used to remember without help. What matters is the change, not whether they have always been organised.
- **Ejemplos es:**
  - «siempre he usado agenda, no es nuevo» → `never`
  - «ahora lo apunto todo, antes no lo necesitaba» → `always`
- **Ejemplos en:**
  - "I've always used a planner, that's not new" → `never`
  - "now I write everything down, I didn't need to before" → `always`

### MEM_009 · ¿Cuentas la misma historia o haces la misma pregunta varias veces? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia le dicen, o nota, que cuenta la misma historia o hace la misma pregunta varias veces. Pregúntalo con naturalidad, sin que suene a reproche.
- **en:** Find out how often they are told, or notice, that they tell the same story or ask the same question several times. Ask it naturally, so it doesn't sound like a reproach.
- **Ejemplos es:**
  - «mis hijos me lo dicen a veces» → `sometimes`
  - «que yo sepa, no» → `never`
- **Ejemplos en:**
  - "my children tell me sometimes" → `sometimes`
  - "not that I know of" → `never`

### MEM_010 · ¿Las personas que te rodean han notado cambios en tu memoria? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia familiares, amigos o compañeros le han comentado que notan cambios en su memoria.
- **en:** Find out how often family, friends or colleagues have mentioned that they notice changes in their memory.
- **Ejemplos es:**
  - «nadie me ha dicho nada» → `never`
  - «mi esposa me lo dice a menudo» → `often`
- **Ejemplos en:**
  - "nobody has said anything" → `never`
  - "my wife often tells me" → `often`

### MEM_011 · En comparación con hace cinco años, ¿cómo valoras tu memoria actualmente? · CMP5

- **Estado:** aprobada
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

---

## Módulo 4 · Atención y concentración (`ATT`) — F5

### ATT_001 · ¿Te resulta difícil concentrarte durante una conversación? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia le cuesta mantener la atención mientras habla con alguien, por ejemplo si se distrae o pierde parte de lo que le dicen.
- **en:** Find out how often they find it hard to stay focused while talking to someone, for example whether they drift off or miss part of what is said.
- **Ejemplos es:**
  - «no, en eso estoy bien» → `never`
  - «a veces me desconecto un poco» → `sometimes`
- **Ejemplos en:**
  - "no, I'm fine with that" → `never`
  - "sometimes I zone out a bit" → `sometimes`

### ATT_002 · ¿Te distraes fácilmente mientras realizas alguna actividad? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia se distrae con facilidad cuando está haciendo algo, como cocinar, leer o trabajar.
- **en:** Find out how often they get easily distracted while doing something, such as cooking, reading or working.
- **Ejemplos es:**
  - «cualquier ruido me saca» → `often`
  - «rara vez, me concentro bien» → `rarely`
- **Ejemplos en:**
  - "any noise throws me off" → `often`
  - "rarely, I focus well" → `rarely`

### ATT_003 · ¿Te cuesta terminar una tarea porque pierdes el hilo de lo que hacías? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia deja tareas a medias porque pierde el hilo de lo que estaba haciendo.
- **en:** Find out how often they leave tasks unfinished because they lose track of what they were doing.
- **Ejemplos es:**
  - «me pasa de vez en cuando» → `sometimes`
  - «casi siempre dejo cosas a medias» → `always`
- **Ejemplos en:**
  - "it happens now and then" → `sometimes`
  - "I almost always leave things half done" → `always`

### ATT_004 · ¿Te resulta difícil seguir una película, un programa o la lectura de un libro? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia le cuesta seguir la trama de una película, una serie o un libro, por ejemplo si tiene que volver atrás porque se perdió.
- **en:** Find out how often they struggle to follow the plot of a film, a series or a book, for example whether they have to go back because they got lost.
- **Ejemplos es:**
  - «las series largas sí, a menudo me pierdo» → `often`
  - «no, las sigo sin problema» → `never`
- **Ejemplos en:**
  - "long series, yes, I often get lost" → `often`
  - "no, I follow them fine" → `never`

### ATT_005 · ¿Te cuesta prestar atención cuando varias personas hablan a la vez? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia le cuesta seguir lo que se dice cuando varias personas hablan a la vez, como en una reunión familiar o un lugar con ruido.
- **en:** Find out how often they struggle to follow what is said when several people talk at once, such as at a family gathering or in a noisy place.
- **Ejemplos es:**
  - «en las reuniones familiares siempre me pierdo» → `always`
  - «a veces, si hay mucho ruido» → `sometimes`
- **Ejemplos en:**
  - "at family gatherings I always get lost" → `always`
  - "sometimes, if it's very noisy" → `sometimes`

### ATT_006 · ¿Necesitas más tiempo que antes para realizar tus tareas habituales? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia nota que tarda más que antes en hacer sus tareas de siempre. Lo importante es la comparación con cómo era antes.
- **en:** Find out how often they notice they take longer than before to do their usual tasks. What matters is the comparison with how it used to be.
- **Ejemplos es:**
  - «igual que siempre» → `never`
  - «sí, ahora todo me toma más tiempo» → `often`
- **Ejemplos en:**
  - "same as always" → `never`
  - "yes, everything takes me longer now" → `often`

### ATT_007 · ¿Te resulta difícil hacer dos cosas al mismo tiempo? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia le cuesta hacer dos cosas a la vez, como hablar por teléfono mientras cocina o caminar mientras conversa.
- **en:** Find out how often they find it hard to do two things at once, such as talking on the phone while cooking or walking while chatting.
- **Ejemplos es:**
  - «ya no puedo, tengo que hacer una cosa a la vez» → `always`
  - «rara vez me cuesta» → `rarely`
- **Ejemplos en:**
  - "I can't anymore, I have to do one thing at a time" → `always`
  - "it's rarely a problem" → `rarely`

---

## Módulo 5 · Funciones ejecutivas (`EXEC`) — F5

### EXEC_001 · ¿Te resulta difícil organizar las actividades de tu día? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia le cuesta organizar lo que tiene que hacer en el día y decidir por dónde empezar.
- **en:** Find out how often they find it hard to organise what they need to do during the day and decide where to start.
- **Ejemplos es:**
  - «no, me organizo bien» → `never`
  - «algunos días me cuesta bastante» → `sometimes`
- **Ejemplos en:**
  - "no, I'm well organised" → `never`
  - "some days it's quite hard" → `sometimes`

### EXEC_002 · ¿Te resulta difícil planificar una actividad que tiene varios pasos? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia le cuesta planificar algo con varios pasos, como preparar una receta nueva, un viaje o una reunión.
- **en:** Find out how often they struggle to plan something with several steps, such as a new recipe, a trip or a gathering.
- **Ejemplos es:**
  - «un viaje sí me cuesta mucho, casi siempre necesito ayuda» → `often`
  - «rara vez» → `rarely`
- **Ejemplos en:**
  - "a trip is really hard, I almost always need help" → `often`
  - "rarely" → `rarely`

### EXEC_003 · ¿Te resulta difícil resolver problemas cotidianos que antes solucionabas con facilidad? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia le cuesta resolver problemas del día a día que antes solucionaba sin dificultad, como un imprevisto en casa o un cambio de planes.
- **en:** Find out how often they struggle to solve everyday problems they used to handle easily, such as something unexpected at home or a change of plans.
- **Ejemplos es:**
  - «no, eso lo resuelvo como siempre» → `never`
  - «a menudo me bloqueo» → `often`
- **Ejemplos en:**
  - "no, I handle that as always" → `never`
  - "I often get stuck" → `often`

### EXEC_004 · ¿Te resulta difícil tomar decisiones que antes tomabas con facilidad? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia le cuesta tomar decisiones que antes tomaba con facilidad, como qué comprar o qué hacer en el día.
- **en:** Find out how often they find it hard to make decisions they used to make easily, such as what to buy or what to do during the day.
- **Ejemplos es:**
  - «a veces dudo más que antes» → `sometimes`
  - «nunca he tenido problema con eso» → `never`
- **Ejemplos en:**
  - "sometimes I hesitate more than before" → `sometimes`
  - "I've never had a problem with that" → `never`

### EXEC_005 · ¿Te resulta difícil aprender a usar nuevos dispositivos o aplicaciones? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia le cuesta aprender a usar un aparato o una aplicación nueva. Si nunca le ha interesado la tecnología, pregunta si le cuesta más que antes.
- **en:** Find out how often they struggle to learn a new device or app. If they have never been into technology, ask whether it is harder than it used to be.
- **Ejemplos es:**
  - «siempre necesito que alguien me enseñe» → `always`
  - «me cuesta un poco al principio, a veces» → `sometimes`
- **Ejemplos en:**
  - "I always need someone to show me" → `always`
  - "it's a bit hard at first, sometimes" → `sometimes`

### EXEC_006 · ¿Te resulta difícil cambiar de una actividad a otra? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia le cuesta pasar de una actividad a otra, por ejemplo si le interrumpen y luego le cuesta retomar o empezar algo distinto.
- **en:** Find out how often they find it hard to switch from one activity to another, for example if they are interrupted and then struggle to resume or start something different.
- **Ejemplos es:**
  - «rara vez» → `rarely`
  - «sí, si me interrumpen me cuesta mucho volver» → `often`
- **Ejemplos en:**
  - "rarely" → `rarely`
  - "yes, if I'm interrupted it's really hard to get back" → `often`

### EXEC_007 · ¿Te resulta difícil administrar tu dinero? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia le cuesta manejar su dinero en el día a día, como llevar la cuenta de los gastos o del presupuesto del mes. Pregúntalo con discreción.
- **en:** Find out how often they find it hard to manage their money day to day, such as keeping track of spending or the monthly budget. Ask discreetly.
- **Ejemplos es:**
  - «no, lo llevo todo al día» → `never`
  - «a veces pierdo la cuenta» → `sometimes`
- **Ejemplos en:**
  - "no, I keep on top of it" → `never`
  - "sometimes I lose track" → `sometimes`

### EXEC_008 · ¿Has cometido errores recientemente al pagar, hacer transferencias o gestionar cuentas? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia, en los últimos meses, ha cometido errores al pagar, hacer transferencias o manejar sus cuentas, como pagar dos veces o equivocarse de cantidad.
- **en:** Find out how often, in recent months, they have made mistakes when paying, making transfers or managing accounts, such as paying twice or getting the amount wrong.
- **Ejemplos es:**
  - «una vez pagué dos veces la misma factura» → `rarely`
  - «me ha pasado varias veces últimamente» → `often`
- **Ejemplos en:**
  - "once I paid the same bill twice" → `rarely`
  - "it's happened several times lately" → `often`

---

## Módulo 6 · Idioma (`LANG`) — F5

### LANG_001 · ¿Tienes dificultades para encontrar palabras conocidas? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia le cuesta encontrar una palabra que conoce bien mientras habla.
- **en:** Find out how often they struggle to find a word they know well while speaking.
- **Ejemplos es:**
  - «me pasa a menudo, me quedo buscando la palabra» → `often`
  - «casi nunca» → `rarely`
- **Ejemplos en:**
  - "it happens often, I'm left searching for the word" → `often`
  - "hardly ever" → `rarely`

### LANG_002 · ¿Usas expresiones como "esa cosa" porque no recuerdas el nombre de algo? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia dice cosas como «eso», «la cosa esa» o «el aparato» porque no le sale el nombre de un objeto.
- **en:** Find out how often they say things like "that thing" or "the whatsit" because they can't recall the name of an object.
- **Ejemplos es:**
  - «todo el tiempo, mi familia ya se ríe» → `always`
  - «alguna vez» → `rarely`
- **Ejemplos en:**
  - "all the time, my family laughs about it" → `always`
  - "once in a while" → `rarely`

### LANG_003 · ¿Te quedas en blanco o te detienes a mitad de una conversación? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia se queda en blanco o se detiene a mitad de lo que está diciendo, sin saber cómo seguir.
- **en:** Find out how often they go blank or stop halfway through what they are saying, unsure how to go on.
- **Ejemplos es:**
  - «a veces me pasa» → `sometimes`
  - «no, nunca» → `never`
- **Ejemplos en:**
  - "it happens sometimes" → `sometimes`
  - "no, never" → `never`

### LANG_004 · ¿Tienes dificultades para comprender instrucciones? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia le cuesta entender instrucciones, habladas o escritas, como las indicaciones de un médico o los pasos de un trámite.
- **en:** Find out how often they struggle to understand instructions, spoken or written, such as a doctor's directions or the steps of a procedure.
- **Ejemplos es:**
  - «rara vez, si me las explican bien» → `rarely`
  - «a menudo tengo que pedir que me lo repitan» → `often`
- **Ejemplos en:**
  - "rarely, if they're explained well" → `rarely`
  - "I often have to ask for them to be repeated" → `often`

### LANG_005 · ¿Te cuesta expresar una idea que antes explicabas con facilidad? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia le cuesta explicar una idea que antes expresaba sin problema. Lo importante es el cambio respecto a antes.
- **en:** Find out how often they struggle to explain an idea they used to express without trouble. What matters is the change compared with before.
- **Ejemplos es:**
  - «sí, a veces no me sale como quiero» → `sometimes`
  - «no, me expreso igual que siempre» → `never`
- **Ejemplos en:**
  - "yes, sometimes it doesn't come out the way I want" → `sometimes`
  - "no, I express myself as always" → `never`

### LANG_006 · ¿Tienes dificultades para escribir mensajes o textos? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia le cuesta escribir mensajes o textos, por ejemplo encontrar las palabras o darles orden. Si no suele escribir, pregunta por mensajes cortos del teléfono.
- **en:** Find out how often they struggle to write messages or texts, for example finding the words or putting them in order. If they rarely write, ask about short phone messages.
- **Ejemplos es:**
  - «los mensajes cortos bien, nunca me cuesta» → `never`
  - «me cuesta bastante, a menudo los borro y empiezo otra vez» → `often`
- **Ejemplos en:**
  - "short messages are fine, never a problem" → `never`
  - "it's quite hard, I often delete them and start again" → `often`

---

## Módulo 7 · Orientación y habilidades visoespaciales (`ORI`) — F5

### ORI_001 · ¿Últimamente te has confundido con el día, el mes o el año? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia, últimamente, se ha confundido con el día de la semana, el mes o el año. Pregúntalo con naturalidad, sin que parezca un examen.
- **en:** Find out how often, lately, they have got confused about the day of the week, the month or the year. Ask naturally, so it doesn't feel like a test.
- **Ejemplos es:**
  - «el día de la semana a veces, como todos» → `sometimes`
  - «no, nunca» → `never`
- **Ejemplos en:**
  - "the day of the week sometimes, like everyone" → `sometimes`
  - "no, never" → `never`

### ORI_002 · ¿Te has sentido desorientado/a en un lugar que conoces? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia se ha sentido perdido/a o desorientado/a en un lugar que conoce bien, como su barrio o un centro comercial habitual.
- **en:** Find out how often they have felt lost or disoriented in a place they know well, such as their neighbourhood or a familiar shopping centre.
- **Ejemplos es:**
  - «una vez me pasó y me asusté» → `rarely`
  - «nunca» → `never`
- **Ejemplos en:**
  - "it happened once and it scared me" → `rarely`
  - "never" → `never`

### ORI_003 · ¿Te ha resultado difícil encontrar la ruta en lugares habituales? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia le cuesta encontrar el camino a lugares a los que va a menudo, a pie, en transporte o conduciendo.
- **en:** Find out how often they struggle to find the way to places they go to often, on foot, by public transport or driving.
- **Ejemplos es:**
  - «a veces tengo que pensar por dónde ir» → `sometimes`
  - «no, me sé los caminos de memoria» → `never`
- **Ejemplos en:**
  - "sometimes I have to think about which way to go" → `sometimes`
  - "no, I know the routes by heart" → `never`

### ORI_004 · ¿Has tenido algún problema reciente para estacionar? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Si conduce, averigua con qué frecuencia le ha costado últimamente estacionar, calcular el espacio o la distancia. Si no conduce, pregunta por calcular espacios en general, como pasar por una puerta estrecha con bolsas.
- **en:** If they drive, find out how often they have recently struggled to park, judge the space or the distance. If they don't drive, ask about judging space in general, such as getting through a narrow door with bags.
- **Ejemplos es:**
  - «últimamente rozo el carro bastante seguido» → `often`
  - «no, estaciono bien» → `never`
- **Ejemplos en:**
  - "lately I scrape the car quite often" → `often`
  - "no, I park fine" → `never`
- **Nota de revisión:** si la persona no conduce, el valor queda a criterio de la respuesta sobre espacios en general; confirmar con psicología si se prefiere marcarla como no aplicable.

### ORI_005 · ¿Te resulta difícil calcular distancias o ubicarte en un espacio? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia le cuesta calcular distancias o ubicarse en un espacio, por ejemplo tropezar con muebles, calcular un escalón o encontrar algo en un lugar nuevo.
- **en:** Find out how often they find it hard to judge distances or get their bearings in a space, for example bumping into furniture, misjudging a step or finding something in a new place.
- **Ejemplos es:**
  - «a veces calculo mal los escalones» → `sometimes`
  - «casi nunca» → `rarely`
- **Ejemplos en:**
  - "sometimes I misjudge steps" → `sometimes`
  - "hardly ever" → `rarely`

---

## Módulo 8 · Actividades de la vida diaria (`FUNC`) — IND

> Para FUNC_001–010: si la persona no hace la actividad porque nunca le ha tocado (por ejemplo, otra persona cocina en casa), pregunta si podría hacerla por su cuenta si lo necesitara. Pueden agruparse en una conversación sobre su rutina, pero cada actividad necesita una respuesta.

### FUNC_001 · Administrar tus medicamentos · IND

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua si se encarga de sus medicamentos por su cuenta o si alguien le ayuda a recordarlos o prepararlos. Si no toma medicamentos, pregunta si podría hacerlo sin ayuda.
- **en:** Find out whether they manage their medication on their own or whether someone helps them remember or prepare it. If they take no medication, ask whether they could manage it without help.

### FUNC_002 · Gestionar tu dinero · IND

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua si maneja su dinero por su cuenta (efectivo, tarjetas, cuentas) o si alguien le ayuda a hacerlo.
- **en:** Find out whether they handle their money on their own (cash, cards, accounts) or whether someone helps them.

### FUNC_003 · Pagar facturas · IND

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua si paga sus facturas y recibos por su cuenta, en persona o por internet, o si alguien se encarga o le ayuda.
- **en:** Find out whether they pay their bills on their own, in person or online, or whether someone does it or helps them.

### FUNC_004 · Realizar compras · IND

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua si hace las compras por su cuenta, como el mercado o cosas de la casa, o si necesita que alguien le acompañe o lo haga por él o ella.
- **en:** Find out whether they do the shopping on their own, such as groceries or household items, or whether they need someone to go with them or do it for them.

### FUNC_005 · Preparar la comida · IND

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua si prepara sus comidas por su cuenta o si necesita ayuda para hacerlo.
- **en:** Find out whether they prepare their meals on their own or need help to do it.

### FUNC_006 · Usar el teléfono · IND

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua si usa el teléfono por su cuenta para llamar, contestar o enviar mensajes, o si necesita que alguien le ayude.
- **en:** Find out whether they use the phone on their own to call, answer or send messages, or whether they need someone to help.

### FUNC_007 · Organizar tus citas · IND

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua si organiza sus citas por su cuenta (médico, trámites, compromisos) o si alguien se las agenda o se las recuerda.
- **en:** Find out whether they organise their appointments on their own (doctor, errands, commitments) or whether someone schedules or reminds them.

### FUNC_008 · Usar el transporte · IND

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua si se desplaza por su cuenta, en transporte público, taxi o conduciendo, o si necesita que alguien le acompañe o le lleve.
- **en:** Find out whether they get around on their own, by public transport, taxi or driving, or whether they need someone to go with them or take them.

### FUNC_009 · Moverte por lugares concurridos · IND

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua si se mueve por su cuenta en lugares con mucha gente, como centros comerciales, terminales o eventos, o si necesita compañía.
- **en:** Find out whether they get around on their own in crowded places, such as shopping centres, stations or events, or whether they need company.

### FUNC_010 · Realizar actividades laborales · IND

- **Estado:** aprobada
- **Sensible:** no
- **es:** Si trabaja, averigua si hace su trabajo por su cuenta o si ahora necesita ayuda o apoyo para cumplir con sus tareas. Si no trabaja, pregunta por sus responsabilidades habituales.
- **en:** If they work, find out whether they do their job on their own or now need help or support to carry out their tasks. If they don't work, ask about their usual responsibilities.
- **Nota de revisión:** confirmar con psicología cómo registrar a una persona jubilada (independiente o no aplicable).

### FUNC_011 · ¿Alguna de estas dificultades es nueva y se ha producido durante el último año? · SN · condicional (alguna FUNC_001–010 = Necesita ayuda)

- **Estado:** aprobada
- **Sensible:** no
- **es:** Ya que necesita ayuda con alguna actividad, pregunta si esa necesidad es reciente, es decir, si empezó durante el último año.
- **en:** Since they need help with some activity, ask whether that need is recent, that is, whether it started during the last year.

### FUNC_012 · ¿Con qué actividad te gustaría recibir ayuda? · OPEN · condicional (FUNC_011 = Sí)

- **Estado:** aprobada
- **Sensible:** no
- **es:** Pregunta con qué actividad le gustaría recibir ayuda o apoyo. Deja que lo cuente con sus palabras y no propongas soluciones todavía.
- **en:** Ask which activity they would like to get help or support with. Let them say it in their own words and don't suggest solutions yet.

### FUNC_013 · ¿Desde cuándo necesitas ayuda y qué actividades han cambiado? · OPEN · opcional · condicional (alguna FUNC_001–010 = Necesita ayuda)

- **Estado:** aprobada
- **Sensible:** no
- **es:** Si quiere contar más, pregunta desde cuándo necesita ayuda y qué cosas han cambiado en su día a día. Es opcional: si no quiere extenderse, sigue adelante.
- **en:** If they want to share more, ask since when they have needed help and what has changed in their daily life. It is optional: if they don't want to go into detail, move on.

---

## Módulo 9 · Estado emocional (`EMO`) — BORRADOR

> Todo el módulo es sensible y es un marcador de posición. Si psicología lo reemplaza por un instrumento validado (PHQ-9, GAD-7…), estas pistas se redactan de nuevo sobre las preguntas definitivas. Las señales de crisis se gestionan con HU019, no con estas pistas.

### EMO_001 · En las últimas dos semanas, ¿con qué frecuencia te has sentido triste o decaído/a? · F5 · sensible

- **Estado:** aprobada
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

### EMO_002 · ¿Con qué frecuencia has perdido interés en cosas que antes disfrutabas? · F5 · sensible

- **Estado:** aprobada
- **Sensible:** sí
- **es:** Con el mismo tono cálido, averigua con qué frecuencia ha perdido las ganas o el interés por cosas que antes disfrutaba. Puede no responder; no insistas.
- **en:** With the same warm tone, find out how often they have lost the desire or interest in things they used to enjoy. They don't have to answer; don't insist.
- **Ejemplos es:**
  - «no, sigo disfrutando lo mismo» → `never`
  - «a menudo ya nada me provoca» → `often`
- **Ejemplos en:**
  - "no, I still enjoy the same things" → `never`
  - "often, nothing appeals to me anymore" → `often`

### EMO_003 · ¿Con qué frecuencia te has sentido ansioso/a o muy preocupado/a? · F5 · sensible

- **Estado:** aprobada
- **Sensible:** sí
- **es:** Averigua con qué frecuencia se ha sentido nervioso/a, ansioso/a o muy preocupado/a. Puede no responder; no insistas.
- **en:** Find out how often they have felt nervous, anxious or very worried. They don't have to answer; don't insist.
- **Ejemplos es:**
  - «a veces me preocupo de más» → `sometimes`
  - «casi siempre estoy con esa angustia» → `always`
- **Ejemplos en:**
  - "sometimes I worry too much" → `sometimes`
  - "I almost always have that anxious feeling" → `always`

### EMO_004 · ¿Con qué frecuencia te has sentido irritable? · F5 · sensible

- **Estado:** aprobada
- **Sensible:** sí
- **es:** Averigua con qué frecuencia se ha sentido irritable o de mal genio, más de lo habitual en él o ella. Puede no responder; no insistas.
- **en:** Find out how often they have felt irritable or short-tempered, more than is usual for them. They don't have to answer; don't insist.
- **Ejemplos es:**
  - «rara vez» → `rarely`
  - «sí, me enojo por todo bastante seguido» → `often`
- **Ejemplos en:**
  - "rarely" → `rarely`
  - "yes, I get annoyed at everything quite often" → `often`

### EMO_005 · ¿Con qué frecuencia te has sentido bajo mucho estrés? · F5 · sensible

- **Estado:** aprobada
- **Sensible:** sí
- **es:** Averigua con qué frecuencia se ha sentido con mucho estrés o sobrepasado/a por lo que tiene que hacer. Puede no responder; no insistas.
- **en:** Find out how often they have felt very stressed or overwhelmed by what they have to do. They don't have to answer; don't insist.
- **Ejemplos es:**
  - «en el trabajo a veces» → `sometimes`
  - «todo el tiempo, no doy abasto» → `always`
- **Ejemplos en:**
  - "at work, sometimes" → `sometimes`
  - "all the time, I can't keep up" → `always`

### EMO_006 · ¿Con qué frecuencia has sentido ganas de aislarte de los demás? · F5 · sensible

- **Estado:** aprobada
- **Sensible:** sí
- **es:** Averigua con qué frecuencia ha sentido ganas de estar solo/a o de alejarse de los demás, más de lo que es habitual en él o ella. Puede no responder; no insistas.
- **en:** Find out how often they have felt like being alone or withdrawing from others, more than is usual for them. They don't have to answer; don't insist.
- **Ejemplos es:**
  - «nunca, me gusta estar con gente» → `never`
  - «últimamente prefiero no ver a nadie, a menudo» → `often`
- **Ejemplos en:**
  - "never, I like being around people" → `never`
  - "lately I'd rather not see anyone, often" → `often`

### EMO_007 · ¿Con qué frecuencia sientes que has perdido capacidades que tenías? · F5 · sensible

- **Estado:** aprobada
- **Sensible:** sí
- **es:** Con mucho tacto, averigua con qué frecuencia siente que ya no puede hacer cosas que antes hacía bien, y cómo se siente con eso. No minimices ni confirmes esa sensación. Puede no responder; no insistas.
- **en:** Very tactfully, find out how often they feel they can no longer do things they used to do well, and how they feel about it. Don't minimise or confirm that feeling. They don't have to answer; don't insist.
- **Ejemplos es:**
  - «a veces lo siento» → `sometimes`
  - «sí, muy a menudo, y me frustra» → `often`
- **Ejemplos en:**
  - "sometimes I feel that" → `sometimes`
  - "yes, very often, and it frustrates me" → `often`

### EMO_008 · ¿Con qué frecuencia te cuesta encontrar motivación para hacer cosas? · F5 · sensible

- **Estado:** aprobada
- **Sensible:** sí
- **es:** Averigua con qué frecuencia le cuesta encontrar ganas o motivación para hacer sus cosas. Puede no responder; no insistas.
- **en:** Find out how often they struggle to find the energy or motivation to do things. They don't have to answer; don't insist.
- **Ejemplos es:**
  - «casi nunca, siempre estoy activo/a» → `rarely`
  - «la mayoría de los días me cuesta arrancar» → `often`
- **Ejemplos en:**
  - "hardly ever, I'm always active" → `rarely`
  - "most days it's hard to get going" → `often`

### EMO_009 · ¿Has notado cambios emocionales importantes en los últimos meses? · SN · sensible

- **Estado:** aprobada
- **Sensible:** sí
- **es:** Pregunta con calidez si en los últimos meses ha notado cambios importantes en cómo se siente emocionalmente. Si quiere contar más, escucha sin interpretar. Puede no responder; no insistas.
- **en:** Warmly ask whether in recent months they have noticed important changes in how they feel emotionally. If they want to say more, listen without interpreting. They don't have to answer; don't insist.

---

## Módulo 10 · Sueño (`SLP`)

### SLP_001 · ¿Cuántas horas duermes habitualmente por noche? · NUM (horas)

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua cuántas horas duerme normalmente por la noche. Si responde con horarios («me acuesto a las 11 y me levanto a las 6»), confirma el número de horas.
- **en:** Find out how many hours they usually sleep at night. If they answer with times ("I go to bed at 11 and get up at 6"), confirm the number of hours.

### SLP_002 · ¿Tienes dificultad para conciliar el sueño? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia le cuesta quedarse dormido/a cuando se acuesta.
- **en:** Find out how often they find it hard to fall asleep when they go to bed.
- **Ejemplos es:**
  - «me duermo apenas toco la almohada» → `never`
  - «casi todas las noches doy vueltas un buen rato» → `always`
- **Ejemplos en:**
  - "I'm out as soon as my head hits the pillow" → `never`
  - "almost every night I toss and turn for a while" → `always`

### SLP_003 · ¿Te despiertas con frecuencia durante la noche? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia se despierta durante la noche, sin contar despertares breves de los que no se acuerda.
- **en:** Find out how often they wake up during the night, not counting brief awakenings they don't remember.
- **Ejemplos es:**
  - «a veces me levanto una vez» → `sometimes`
  - «todas las noches me despierto varias veces» → `always`
- **Ejemplos en:**
  - "sometimes I get up once" → `sometimes`
  - "every night I wake up several times" → `always`

### SLP_004 · ¿Te despiertas sintiéndote descansado/a? · F5 · dirección protectora

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia se levanta sintiéndose descansado/a. Ojo: aquí más frecuencia es mejor; registra lo que dice sin invertir la escala.
- **en:** Find out how often they wake up feeling rested. Note: here more often is better; record what they say without reversing the scale.
- **Ejemplos es:**
  - «casi nunca, me levanto cansado/a» → `rarely`
  - «sí, casi siempre amanezco bien» → `always`
- **Ejemplos en:**
  - "hardly ever, I wake up tired" → `rarely`
  - "yes, I almost always wake up fine" → `always`

### SLP_005 · ¿Sientes somnolencia durante el día? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia siente sueño durante el día, por ejemplo si se queda dormido/a viendo televisión o después de comer sin querer.
- **en:** Find out how often they feel sleepy during the day, for example whether they doze off watching TV or after lunch without meaning to.
- **Ejemplos es:**
  - «después del almuerzo a veces» → `sometimes`
  - «no, nunca» → `never`
- **Ejemplos en:**
  - "after lunch, sometimes" → `sometimes`
  - "no, never" → `never`

### SLP_006 · ¿Roncas con frecuencia? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia ronca. Si no lo sabe, pregunta si alguien se lo ha comentado.
- **en:** Find out how often they snore. If they don't know, ask whether anyone has mentioned it.
- **Ejemplos es:**
  - «mi pareja dice que todas las noches» → `always`
  - «que yo sepa no» → `never`
- **Ejemplos en:**
  - "my partner says every night" → `always`
  - "not that I know of" → `never`

### SLP_007 · ¿Alguien te ha dicho que dejas de respirar mientras duermes? · SN

- **Estado:** aprobada
- **Sensible:** no
- **es:** Pregunta si alguien le ha dicho alguna vez que deja de respirar o hace pausas al respirar mientras duerme. Pregúntalo con calma, sin alarmar.
- **en:** Ask whether anyone has ever told them they stop breathing or pause their breathing while asleep. Ask calmly, without causing alarm.

---

## Módulo 11 · Actividad física (`PHY`)

### PHY_001 · ¿Cuántos días a la semana realizas actividad física? · NUM (0–7)

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua cuántos días a la semana hace actividad física, como caminar a buen ritmo, hacer deporte o ejercicio. Si responde «casi nunca» o «a veces», confirma un número de días entre 0 y 7.
- **en:** Find out how many days a week they do physical activity, such as brisk walking, sport or exercise. If they say "hardly ever" or "sometimes", confirm a number of days between 0 and 7.

### PHY_002 · ¿Cuánto tiempo le dedicas cada vez? · NUM (minutos)

- **Estado:** aprobada
- **Sensible:** no
- **es:** Pregunta cuánto tiempo suele durar cada vez que hace actividad física. Si responde en horas, confirma los minutos.
- **en:** Ask how long each session of physical activity usually lasts. If they answer in hours, confirm the minutes.
- **Nota de revisión:** si PHY_001 = 0, confirmar con psicología si esta pregunta se omite (hoy no tiene condición en `docs/test-1.md`).

### PHY_003 · ¿Qué tipo de actividad realizas? · OM

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua qué tipo de actividad física hace, como caminar, correr, bicicleta, nadar, gimnasio, deporte o yoga. Puede ser más de una. «Ninguna» es una respuesta válida.
- **en:** Find out what kind of physical activity they do, such as walking, running, cycling, swimming, gym, sport or yoga. It can be more than one. "None" is a valid answer.

### PHY_004 · ¿Practicas entrenamiento de fuerza? · SN

- **Estado:** aprobada
- **Sensible:** no
- **es:** Pregunta si hace ejercicios de fuerza, como pesas, máquinas, bandas elásticas o ejercicios con su propio peso. Si ya lo mencionó en PHY_003, confírmalo sin volver a preguntarlo desde cero.
- **en:** Ask whether they do strength exercises, such as weights, machines, resistance bands or bodyweight exercises. If they already mentioned it in PHY_003, confirm it instead of asking from scratch.

### PHY_005 · ¿Cuántas horas pasas sentado/a al día? · NUM (horas)

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua cuántas horas pasa sentado/a en un día normal, sumando trabajo, transporte, comidas y pantallas. Ayúdale a estimar si le cuesta.
- **en:** Find out how many hours they spend sitting on a normal day, adding up work, commuting, meals and screens. Help them estimate if they find it hard.

### PHY_006 · ¿Has reducido tu actividad física últimamente? · SN

- **Estado:** aprobada
- **Sensible:** no
- **es:** Pregunta si últimamente se mueve o hace ejercicio menos que antes.
- **en:** Ask whether lately they move or exercise less than before.

---

## Módulo 12 · Nutrición y salud metabólica (`NUT`)

> NUT_001–009 comparten la pregunta «¿Con qué frecuencia consumes…?». Pueden plantearse dentro de una charla sobre lo que suele comer en una semana normal, pero cada alimento necesita su respuesta.

### NUT_001 · Frutas · FC

- **Estado:** aprobada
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

### NUT_002 · Verduras · FC

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua cuántos días a la semana come verduras u hortalizas, en ensalada, sopa o cocinadas.
- **en:** Find out how many days a week they eat vegetables, in salads, soups or cooked.
- **Ejemplos es:**
  - «todos los días con el almuerzo» → `daily`
  - «unas tres o cuatro veces por semana» → `days_3_5`
- **Ejemplos en:**
  - "every day with lunch" → `daily`
  - "about three or four times a week" → `days_3_5`

### NUT_003 · Pescado · FC

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua cuántos días a la semana come pescado.
- **en:** Find out how many days a week they eat fish.
- **Ejemplos es:**
  - «una vez a la semana, más o menos» → `days_1_2`
  - «casi nunca como pescado» → `never`
- **Ejemplos en:**
  - "about once a week" → `days_1_2`
  - "I hardly ever eat fish" → `never`
- **Nota de revisión:** «casi nunca» no está en la escala FC; se propone `never`. Confirmar con psicología.

### NUT_004 · Frutos secos · FC

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua cuántos días a la semana come frutos secos, como maní, almendras o nueces.
- **en:** Find out how many days a week they eat nuts, such as peanuts, almonds or walnuts.
- **Ejemplos es:**
  - «un puñado todos los días» → `daily`
  - «no, no como» → `never`
- **Ejemplos en:**
  - "a handful every day" → `daily`
  - "no, I don't eat them" → `never`

### NUT_005 · Cereales integrales · FC

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua cuántos días a la semana come cereales integrales, como arroz o pan integral, avena o granola.
- **en:** Find out how many days a week they eat whole grains, such as brown rice, wholemeal bread, oats or granola.
- **Ejemplos es:**
  - «avena en el desayuno casi todos los días» → `daily`
  - «a veces, un par de días» → `days_1_2`
- **Ejemplos en:**
  - "oats for breakfast almost every day" → `daily`
  - "sometimes, a couple of days" → `days_1_2`

### NUT_006 · Alimentos ultraprocesados · FC

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua cuántos días a la semana come productos ultraprocesados, como paquetes de snacks, galletas, comidas listas o embutidos. Pregúntalo sin juzgar.
- **en:** Find out how many days a week they eat ultra-processed foods, such as packaged snacks, biscuits, ready meals or cold cuts. Ask without judgment.
- **Ejemplos es:**
  - «el paquetico de la tarde, todos los días» → `daily`
  - «unos tres días a la semana» → `days_3_5`
- **Ejemplos en:**
  - "an afternoon snack pack, every day" → `daily`
  - "about three days a week" → `days_3_5`

### NUT_007 · Bebidas azucaradas · FC

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua cuántos días a la semana toma bebidas azucaradas, como gaseosas, jugos de caja o bebidas energéticas.
- **en:** Find out how many days a week they drink sugary drinks, such as soft drinks, boxed juices or energy drinks.
- **Ejemplos es:**
  - «gaseosa con el almuerzo todos los días» → `daily`
  - «solo el fin de semana» → `days_1_2`
- **Ejemplos en:**
  - "a soda with lunch every day" → `daily`
  - "only at weekends" → `days_1_2`

### NUT_008 · Carnes procesadas · FC

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua cuántos días a la semana come carnes procesadas, como salchichas, jamón, chorizo o tocino.
- **en:** Find out how many days a week they eat processed meats, such as sausages, ham, chorizo or bacon.
- **Ejemplos es:**
  - «jamón en el desayuno, casi a diario» → `daily`
  - «muy rara vez, no me gustan» → `never`
- **Ejemplos en:**
  - "ham at breakfast, almost daily" → `daily`
  - "very rarely, I don't like them" → `never`

### NUT_009 · Alimentos fritos · FC

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua cuántos días a la semana come alimentos fritos, como empanadas, papas fritas o comida frita en casa.
- **en:** Find out how many days a week they eat fried foods, such as empanadas, chips or food fried at home.
- **Ejemplos es:**
  - «tres o cuatro veces por semana» → `days_3_5`
  - «una o dos veces» → `days_1_2`
- **Ejemplos en:**
  - "three or four times a week" → `days_3_5`
  - "once or twice" → `days_1_2`

### NUT_010 · Peso · NUM (kg)

- **Estado:** aprobada
- **Sensible:** no
- **es:** Pregunta cuánto pesa aproximadamente, en kilos. Una cifra aproximada es suficiente. No comentes el valor.
- **en:** Ask roughly how much they weigh, in kilograms. An approximate figure is enough. Don't comment on the value.

### NUT_011 · Talla · NUM (cm)

- **Estado:** aprobada
- **Sensible:** no
- **es:** Pregunta cuánto mide. Si responde en metros («1,65»), conviértelo a centímetros y confírmalo.
- **en:** Ask how tall they are. If they answer in metres ("1.65"), convert it to centimetres and confirm it.

### NUT_012 · Cambio de peso reciente · OU

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua si su peso ha cambiado en los últimos meses: si se mantiene, ha subido o ha bajado.
- **en:** Find out whether their weight has changed in recent months: whether it has stayed the same, gone up or gone down.

### NUT_013 · Presión arterial sistólica habitual · NUM (mmHg) · opcional

- **Estado:** aprobada
- **Sensible:** no
- **es:** Pregunta si conoce su presión arterial habitual. Si la sabe, pide el número de arriba (por ejemplo, 120 en «120/80»). Es opcional: si no la conoce, sigue adelante sin insistir. No interpretes el valor.
- **en:** Ask whether they know their usual blood pressure. If they do, ask for the top number (for example, 120 in "120/80"). It is optional: if they don't know it, move on without insisting. Don't interpret the value.

### NUT_014 · Presión arterial diastólica habitual · NUM (mmHg) · opcional

- **Estado:** aprobada
- **Sensible:** no
- **es:** Si dio su presión arterial, pide el número de abajo (por ejemplo, 80 en «120/80»). Si ya dijo los dos números juntos, regístralo sin volver a preguntar. Es opcional. No interpretes el valor.
- **en:** If they gave their blood pressure, ask for the bottom number (for example, 80 in "120/80"). If they already gave both numbers together, record it without asking again. It is optional. Don't interpret the value.

### NUT_015 · Glucosa en ayunas, si la conoces · NUM (mg/dL) · opcional

- **Estado:** aprobada
- **Sensible:** no
- **es:** Pregunta si conoce su nivel de azúcar en sangre en ayunas, de un examen reciente. Es opcional: si no lo sabe, sigue adelante. No interpretes el valor.
- **en:** Ask whether they know their fasting blood sugar level from a recent test. It is optional: if they don't know it, move on. Don't interpret the value.

### NUT_016 · Colesterol total, si lo conoces · NUM (mg/dL) · opcional

- **Estado:** aprobada
- **Sensible:** no
- **es:** Pregunta si conoce su colesterol total de un examen reciente. Es opcional: si no lo sabe, sigue adelante. No interpretes el valor.
- **en:** Ask whether they know their total cholesterol from a recent test. It is optional: if they don't know it, move on. Don't interpret the value.

---

## Módulo 13 · Socialización y estimulación cognitiva (`COG`, `SOC`, `GLO`)

> Dirección protectora en COG y SOC_001–003: más frecuencia es mejor. Registra lo que dice la persona sin invertir la escala.

### COG_001 · ¿Sueles leer? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia lee: libros, prensa, revistas o textos largos en el teléfono cuentan.
- **en:** Find out how often they read: books, newspapers, magazines or long texts on their phone all count.
- **Ejemplos es:**
  - «leo el periódico todas las mañanas» → `always`
  - «casi nunca, no me da el tiempo» → `rarely`
- **Ejemplos en:**
  - "I read the paper every morning" → `always`
  - "hardly ever, I don't have the time" → `rarely`

### COG_002 · ¿Aprendes cosas nuevas? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia aprende cosas nuevas, como un idioma, una receta, una habilidad o un tema que le interese.
- **en:** Find out how often they learn new things, such as a language, a recipe, a skill or a topic that interests them.
- **Ejemplos es:**
  - «siempre estoy aprendiendo algo» → `always`
  - «a veces, cuando algo me llama la atención» → `sometimes`
- **Ejemplos en:**
  - "I'm always learning something" → `always`
  - "sometimes, when something catches my interest" → `sometimes`

### COG_003 · ¿Realizas juegos o actividades cognitivas? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia hace juegos o actividades que ponen a pensar, como crucigramas, sudokus, ajedrez, cartas o juegos de mesa.
- **en:** Find out how often they do games or activities that make them think, such as crosswords, sudoku, chess, cards or board games.
- **Ejemplos es:**
  - «el crucigrama todos los días» → `always`
  - «nunca he sido de juegos» → `never`
- **Ejemplos en:**
  - "the crossword every day" → `always`
  - "I've never been into games" → `never`

### COG_004 · ¿Realizas actividades artísticas? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia hace actividades artísticas, como pintar, tocar un instrumento, cantar, bailar, tejer o escribir.
- **en:** Find out how often they do artistic activities, such as painting, playing an instrument, singing, dancing, knitting or writing.
- **Ejemplos es:**
  - «toco guitarra los fines de semana» → `sometimes`
  - «no, nada de eso» → `never`
- **Ejemplos en:**
  - "I play guitar at weekends" → `sometimes`
  - "no, none of that" → `never`

### COG_005 · ¿Usas con regularidad un computador, un teléfono móvil u otra tecnología? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia usa el computador, el celular u otra tecnología, para algo más que contestar llamadas.
- **en:** Find out how often they use a computer, mobile phone or other technology, for more than just answering calls.
- **Ejemplos es:**
  - «el celular todo el día» → `always`
  - «solo para llamar, casi nunca para otra cosa» → `rarely`
- **Ejemplos en:**
  - "my phone all day long" → `always`
  - "only to call, hardly ever for anything else" → `rarely`

### COG_006 · ¿Participas en cursos, grupos o actividades de aprendizaje? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia participa en cursos, talleres, grupos de lectura u otras actividades de aprendizaje, presenciales o en línea.
- **en:** Find out how often they take part in courses, workshops, reading groups or other learning activities, in person or online.
- **Ejemplos es:**
  - «voy a un taller todas las semanas» → `often`
  - «hace años que no» → `never`
- **Ejemplos en:**
  - "I go to a workshop every week" → `often`
  - "not for years" → `never`

### SOC_001 · ¿Con qué frecuencia compartes con familiares o amigos? · OU

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia comparte tiempo con familiares o amigos, en persona o por llamada o videollamada.
- **en:** Find out how often they spend time with family or friends, in person or by phone or video call.
- **Ejemplos es:**
  - «hablo con mi hija todos los días» → `a_diario`
  - «nos vemos un par de veces al mes» → `algunas_veces_al_mes`
- **Ejemplos en:**
  - "I talk to my daughter every day" → `a_diario`
  - "we meet a couple of times a month" → `algunas_veces_al_mes`
- **Nota de revisión:** ejemplos opcionales (OU no es escala). Los valores son los que genera el importador a partir de las opciones del Test 1.

### SOC_002 · ¿Participas en grupos o actividades comunitarias? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Averigua con qué frecuencia participa en grupos o actividades de su comunidad, como grupos religiosos, voluntariado, clubes o juntas del barrio.
- **en:** Find out how often they take part in groups or community activities, such as religious groups, volunteering, clubs or neighbourhood committees.
- **Ejemplos es:**
  - «voy a misa y al grupo de la parroquia cada semana» → `often`
  - «no participo en nada» → `never`
- **Ejemplos en:**
  - "I go to church and the parish group every week" → `often`
  - "I'm not part of anything" → `never`

### SOC_003 · ¿Te sientes acompañado/a por otras personas? · F5

- **Estado:** aprobada
- **Sensible:** no
- **es:** Pregunta con calidez con qué frecuencia se siente acompañado/a por otras personas, sea por familia, amigos o vecinos. Si dice que se siente solo/a, acógelo sin dramatizar.
- **en:** Warmly ask how often they feel they have company from other people, whether family, friends or neighbours. If they say they feel lonely, acknowledge it without dramatising.
- **Ejemplos es:**
  - «sí, siempre tengo a alguien» → `always`
  - «la verdad, pocas veces» → `rarely`
- **Ejemplos en:**
  - "yes, I always have someone" → `always`
  - "honestly, not very often" → `rarely`

### SOC_004 · ¿Has reducido tus actividades sociales durante el último año? · SN

- **Estado:** aprobada
- **Sensible:** no
- **es:** Pregunta si durante el último año ha salido o compartido con otras personas menos que antes.
- **en:** Ask whether during the last year they have gone out or spent time with others less than before.

### GLO_001 · ¿Qué cambio cognitivo te preocupa más últimamente? · OPEN · cierre

- **Estado:** aprobada
- **Sensible:** no
- **es:** Es la última pregunta. Invita a contar con sus propias palabras qué cambio en su memoria, atención o forma de pensar le preocupa más. Deja que se explaye y no resumas ni interpretes lo que diga.
- **en:** This is the last question. Invite them to describe in their own words which change in their memory, attention or thinking worries them most. Let them talk freely and don't summarize or interpret what they say.

---

## Aprobación final

- [ ] Las 124 preguntas tienen bloque, con el mismo código que en `docs/test-1.md`.
- [ ] Todas tienen **es** y **en**.
- [ ] Las 67 preguntas F5, FC y CMP5 tienen de 2 a 3 ejemplos **por idioma**, con valores de la escala.
- [ ] Las 15 sensibles (SUB_001–005, EMO_001–009, DAT_011) tienen **Sensible: sí** y dicen que se puede no responder.
- [ ] Ninguna pista diagnostica, interpreta, numera preguntas ni induce la respuesta.
- [ ] Las condicionales se apoyan en la respuesta previa sin contradecirla.
- [ ] Psicología cambió **Estado** a `aprobada` en cada pregunta revisada.

| Rol | Nombre | Fecha | Firma / visto bueno |
|---|---|---|---|
| Redacción (psicología) | | | |
| Revisión clínica (psicología) | | | |
| Revisión técnica (formato importable) | | | |

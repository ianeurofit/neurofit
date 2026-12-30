// HU017: how people say it in Spanish. Written without accents and in lower case, which is how
// text is compared. First list, to be reviewed by the psychologist.

export const FREQUENCY: Record<string, string[]> = {
  never: ['nunca', 'jamas', 'en ningun momento'],
  rarely: ['casi nunca', 'rara vez', 'raras veces', 'pocas veces', 'muy pocas veces', 'casi no', 'muy poco'],
  sometimes: ['a veces', 'algunas veces', 'de vez en cuando', 'en ocasiones', 'ocasionalmente', 'de cuando en cuando'],
  often: ['a menudo', 'con frecuencia', 'frecuentemente', 'muchas veces', 'casi siempre', 'casi todos los dias', 'seguido', 'muy seguido'],
  always: ['siempre', 'todo el tiempo', 'todos los dias', 'a diario', 'cada rato', 'constantemente', 'cada vez'],
}

export const DAYS: Record<string, string[]> = {
  never: ['nunca', 'ningun dia', 'jamas'],
  days_1_2: ['uno o dos dias', '1 o 2 dias', 'un par de dias', 'uno a dos dias', '1 a 2 dias'],
  days_3_5: ['tres a cinco dias', '3 a 5 dias', 'tres o cuatro dias', 'cuatro o cinco dias', '3 o 4 dias', '4 o 5 dias'],
  daily: ['a diario', 'todos los dias', 'cada dia', 'diariamente', 'los siete dias'],
}

export const COMPARISON: Record<string, string[]> = {
  much_better: ['mucho mejor'],
  slightly_better: ['un poco mejor', 'algo mejor', 'ligeramente mejor'],
  same: ['igual', 'lo mismo', 'sin cambios'],
  slightly_worse: ['un poco peor', 'algo peor', 'ligeramente peor'],
  much_worse: ['mucho peor'],
}

export const AGREEMENT: Record<string, string[]> = {
  1: ['totalmente en desacuerdo', 'muy en desacuerdo', 'nada de acuerdo'],
  2: ['en desacuerdo', 'no estoy de acuerdo'],
  3: ['neutral', 'ni de acuerdo ni en desacuerdo'],
  4: ['de acuerdo'],
  5: ['totalmente de acuerdo', 'muy de acuerdo', 'completamente de acuerdo'],
}

/** No single answer: it has to be asked again. */
export const UNCLEAR = ['depende', 'no se', 'no estoy segur', 'tal vez', 'quizas', 'a veces', 'no mucho', 'mas o menos', 'puede ser', 'no siempre', 'si y no']

/**
 * Telling it is another way of saying yes: "me lo diagnosticaron", "lo tengo". Only about
 * oneself; without "lo/la", only when nothing else is named after the verb.
 */
export const STATEMENT = '(?:me (?:lo|la|los|las) (?:han )?(?:diagnosticaron|diagnosticado|detectaron|detectado|encontraron|encontrado|dijeron|dicho)'
  + '|me (?:han )?(?:diagnosticaron|diagnosticado|detectaron|detectado)(?=$| hace| el ano| en \\d| desde)'
  + '|(?:lo|la|los|las) (?:tengo|padezco|sufro|tuve|he tenido))(?![a-z])'
/** What may come before the statement. */
export const LEAD = '(?:(?:si|ya|pues|bueno|claro|a mi|el ano pasado|este ano|hace [a-z0-9]+ (?:anos?|meses)) )*'
export const DENIAL = '(?:no|nunca|jamas|tampoco)'
/** Doubt, or about somebody else: ask again. */
export const DOUBT = ['creo', 'parece', 'podria', 'puede que', 'a lo mejor', 'no era', 'se lo', 'se la', 'todavia no se']

export const YES = ['si', 'claro', 'claro que si', 'por supuesto', 'asi es', 'correcto', 'exacto', 'efectivamente', 'desde luego']
export const NO = ['no', 'nunca', 'jamas', 'para nada', 'en absoluto', 'claro que no', 'nada']

export const NUMBERS: Record<string, number> = {
  cero: 0, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
  once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19,
  veinte: 20, veintiuno: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25,
  treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100,
}

/** Other ways to mention an option, by its value. */
export const OPTION_WORDS: Record<string, string[]> = {
  caminar: ['camino', 'caminata', 'caminatas'],
  walk: ['camino', 'caminar'],
  correr: ['corro', 'troto', 'trotar'],
  run: ['corro', 'correr'],
  nadar: ['nado', 'natacion'],
  swim: ['nado', 'nadar', 'natacion'],
  bicicleta: ['bici', 'ciclismo', 'monto en bicicleta'],
  entrenamiento_de_fuerza: ['pesas', 'gimnasio'],
  madre: ['mama'],
  padre: ['papa'],
  hermano_a: ['hermano', 'hermana'],
  abuelo_a: ['abuelo', 'abuela'],
}

export const FILLERS = ['tambien', 'ademas', 'hago', 'practico', 'juego', 'tengo', 'voy', 'al', 'a', 'me', 'la', 'el', 'un', 'una', 'mi']
export const NEGATIONS = ['no', 'nunca', 'jamas', 'sin', 'tampoco']

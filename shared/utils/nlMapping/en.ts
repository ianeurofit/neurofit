// HU017: how people say it in English. Lower case. First list, to be reviewed.

export const FREQUENCY: Record<string, string[]> = {
  never: ['never', 'not at all'],
  rarely: ['rarely', 'almost never', 'hardly ever', 'seldom', 'very little'],
  sometimes: ['sometimes', 'now and then', 'once in a while', 'occasionally', 'from time to time'],
  often: ['often', 'frequently', 'almost always', 'a lot of the time', 'many times', 'almost every day'],
  always: ['always', 'all the time', 'every time', 'every day', 'constantly'],
}

export const DAYS: Record<string, string[]> = {
  never: ['never', 'not a single day', 'no days'],
  days_1_2: ['one or two days', '1 or 2 days', 'a couple of days', '1 to 2 days'],
  days_3_5: ['three to five days', '3 to 5 days', 'three or four days', 'four or five days'],
  daily: ['daily', 'every day', 'each day', 'seven days'],
}

export const COMPARISON: Record<string, string[]> = {
  much_better: ['much better', 'a lot better'],
  slightly_better: ['slightly better', 'a bit better', 'a little better'],
  same: ['the same', 'no change'],
  slightly_worse: ['slightly worse', 'a bit worse', 'a little worse'],
  much_worse: ['much worse', 'a lot worse'],
}

export const AGREEMENT: Record<string, string[]> = {
  1: ['strongly disagree', 'totally disagree'],
  2: ['disagree', 'do not agree'],
  3: ['neutral', 'neither agree nor disagree'],
  4: ['agree'],
  5: ['strongly agree', 'totally agree', 'completely agree'],
}

export const UNCLEAR = ['it depends', 'depends', 'not sure', 'don\'t know', 'do not know', 'maybe', 'perhaps', 'sometimes', 'not really', 'not always', 'kind of', 'yes and no']

export const STATEMENT = '(?:i (?:was|have been|got) diagnosed(?=$| with it| with that| last| in \\d| \\w+ (?:years?|months?) ago)'
  + '|i (?:have|have had|had) (?:it|that)|they (?:diagnosed me with|found) (?:it|that))(?![a-z])'
export const LEAD = '(?:(?:yes|yeah|well|so|last year) )*'
export const DENIAL = '(?:i (?:was|have) never|i was not|i wasn\'t|i have not been|never)'
export const DOUBT = ['i think', 'i guess', 'it seems', 'might', 'my mother', 'my father']

export const YES = ['yes', 'yeah', 'yep', 'of course', 'sure', 'correct', 'that is right', 'exactly']
export const NO = ['no', 'nope', 'never', 'not at all', 'of course not']

export const NUMBERS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100,
}

export const OPTION_WORDS: Record<string, string[]> = {
  walk: ['walking'],
  swim: ['swimming'],
  run: ['running', 'jogging'],
  caminar: ['walk', 'walking'],
  correr: ['run', 'running'],
  nadar: ['swim', 'swimming'],
  bicicleta: ['bike', 'cycling'],
  entrenamiento_de_fuerza: ['weights', 'gym'],
  madre: ['mother', 'mom'],
  padre: ['father', 'dad'],
  hermano_a: ['brother', 'sister'],
  abuelo_a: ['grandfather', 'grandmother'],
}

export const FILLERS = ['also', 'i', 'do', 'play', 'go', 'have', 'the', 'a', 'an', 'my']
export const NEGATIONS = ['no', 'not', 'never', 'don\'t', 'without', 'neither']

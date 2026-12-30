import type { Scale } from '../../shared/types/assessment'

// HU031: the scale catalogue as the migration 20261120110000_create_scales.sql seeds it.

const scale = (code: string, labels: Array<[string, string, string, number | null]>): Scale => ({
  code,
  name: { es: code, en: code },
  options: labels.map(([value, es, en, score], index) => ({ value, label: { es, en }, score, position: index + 1 })),
})

export const scaleCatalogue: Scale[] = [
  scale('F5', [
    ['never', 'Nunca', 'Never', 0], ['rarely', 'Rara vez', 'Rarely', 1], ['sometimes', 'A veces', 'Sometimes', 2],
    ['often', 'A menudo', 'Often', 3], ['always', 'Siempre', 'Always', 4],
  ]),
  scale('IND', [['independent', 'Independiente', 'Independent', 0], ['needs_help', 'Necesita ayuda', 'Needs help', 1]]),
  scale('SNN', [['yes', 'Sí', 'Yes', null], ['no', 'No', 'No', null], ['unknown', 'No lo sé', 'I don\'t know', null]]),
  scale('FC', [
    ['never', 'Nunca', 'Never', 0], ['days_1_2', '1–2 días/semana', '1–2 days a week', 1],
    ['days_3_5', '3–5 días/semana', '3–5 days a week', 2], ['daily', 'Todos los días', 'Every day', 3],
  ]),
  scale('CMP5', [
    ['much_better', 'Mucho mejor', 'Much better', 0], ['slightly_better', 'Un poco mejor', 'A little better', 1],
    ['same', 'Igual', 'The same', 2], ['slightly_worse', 'Un poco peor', 'A little worse', 3], ['much_worse', 'Mucho peor', 'Much worse', 4],
  ]),
]

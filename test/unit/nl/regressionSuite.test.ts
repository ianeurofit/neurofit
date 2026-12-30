import { describe, expect, it } from 'vitest'
import { extractNumber, mapFrequency, mapYesNo } from '../../../shared/utils/nlMapping'
import en from '../../fixtures/nl-mapping.en.json'
import es from '../../fixtures/nl-mapping.es.json'

const DAYS = ['never', 'days_1_2', 'days_3_5', 'daily']

function read(kind: string, text: string, locale: 'es' | 'en') {
  if (kind === 'yesno') return mapYesNo(text, locale)
  if (kind === 'number') return extractNumber(text, locale)?.value ?? null
  return mapFrequency(text, locale, [], kind === 'days' ? DAYS : undefined)?.value ?? null
}

describe('natural language regression suite', () => {
  it.each([['es', es], ['en', en]] as const)('T-HU017-06 gets at least 90 %% right in %s', (locale, cases) => {
    const wrong = cases.filter(item => read(item.kind, item.text, locale) !== item.expected).map(item => `${item.kind}: ${item.text}`)

    expect((cases.length - wrong.length) / cases.length, `wrong: ${wrong.join(' · ')}`).toBeGreaterThanOrEqual(0.9)
  })
})

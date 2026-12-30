import { describe, expect, it } from 'vitest'
import { listFiles, read } from '../architecture/rules'
import { seededAlertRules } from '../../fixtures/alertRules'

/**
 * HU036 RF-04 / CA-04: the alert rules and their thresholds live in alert_rules (the database),
 * so the application code never names them. Only migrations, pgTAP and tests may.
 */
export function hardcodedRuleCodes(files: string[], codes: string[], readFile: (file: string) => string = read) {
  return files.flatMap(file => codes.filter(code => readFile(file).includes(code)).map(code => `${file}: ${code}`))
}

const RULE_CODES = seededAlertRules.map(rule => rule.code)
// The value that triggers RAPID_DECLINE is a threshold too.
const THRESHOLDS = [...RULE_CODES, 'han_empeorado_rapidamente']

describe('repo: no alert thresholds in the code', () => {
  it('T-HU036-04 shared/ and server/ do not name any alert rule nor its trigger value', () => {
    const files = [...listFiles('shared'), ...listFiles('server'), ...listFiles('app')]

    expect(files.length).toBeGreaterThan(0)
    expect(hardcodedRuleCodes(files, THRESHOLDS)).toEqual([])
  })

  it('T-HU036-04 the search catches a rule code written in a file', () => {
    const fake = (file: string) => (file === 'shared/utils/bad.ts' ? `if (rule === '${RULE_CODES[0]}') {}` : '')

    expect(hardcodedRuleCodes(['shared/utils/bad.ts', 'shared/utils/good.ts'], RULE_CODES, fake))
      .toEqual([`shared/utils/bad.ts: ${RULE_CODES[0]}`])
  })
})

import { describe, expect, it } from 'vitest'
import { parseTestMarkdown, planUpsert, toExistingQuestion } from '../../../shared/utils/importer'
import type { ExistingQuestion, TestImport } from '../../../shared/utils/importer'
import { test1 } from '../../fixtures/test-1'
import { scales, twoModules } from './fixtures'

/** What the database would hold after importing `test`. */
function stored(test: TestImport): ExistingQuestion[] {
  return test.sections.flatMap(section => section.questions.map((question, index) => toExistingQuestion({
    id: `id-${question.code}`, sectionCode: section.code, position: index + 1, ...question,
  })))
}

describe('planUpsert', () => {
  it('T-HU008-05 reimporting the same file leaves everything unchanged', () => {
    const { test } = parseTestMarkdown(twoModules, { scales })
    const plan = planUpsert(stored(test), [{ code: 'MEM', title: 'Memoria' }, { code: 'SLP', title: 'Sueño' }], test)

    expect(plan.questions.create).toEqual([])
    expect(plan.questions.update).toEqual([])
    expect(plan.questions.unchanged).toHaveLength(5)
    expect(plan.sections).toEqual({ create: [], update: [], unchanged: ['MEM', 'SLP'] })
  })

  it('T-HU008-06 a changed text and a new question give 1 update and 1 create', () => {
    const before = parseTestMarkdown(twoModules, { scales }).test
    const changed = twoModules
      .replace('¿Roncas?', '¿Roncas por la noche?')
      .concat('\n| SLP_003 | P56 | ¿Te despiertas de noche? | F5 |')
    const after = parseTestMarkdown(changed, { scales }).test

    const plan = planUpsert(stored(before), [{ code: 'MEM', title: 'Memoria' }, { code: 'SLP', title: 'Sueño' }], after)

    expect(plan.questions.update.map(item => item.code)).toEqual(['SLP_001'])
    expect(plan.questions.update[0]!.id).toBe('id-SLP_001')
    expect(plan.questions.create.map(item => item.code)).toEqual(['SLP_003'])
    expect(plan.questions.unchanged).toHaveLength(4)
  })

  it('HU008 new sections are created and questions not in the file are left alone', () => {
    const { test } = parseTestMarkdown(twoModules, { scales })
    const extra = { ...stored(test)[0]!, id: 'id-OLD', code: 'OLD_001' }

    const plan = planUpsert([extra], [{ code: 'MEM', title: 'Memoria antigua' }], test)

    expect(plan.sections).toEqual({ create: ['SLP'], update: ['MEM'], unchanged: [] })
    expect(plan.questions.create).toHaveLength(5)
    expect(plan.questions.untouched).toEqual(['OLD_001'])
  })

  it('T-HU030-06 planning Test 1 twice: the second time everything is unchanged', () => {
    const first = planUpsert([], [], test1.test)
    expect(first.sections.create).toHaveLength(13)
    expect(first.questions.create).toHaveLength(124)

    // The database after the first import holds exactly what the first plan created.
    const sections = test1.test.sections.map(section => ({ code: section.code, title: section.title }))
    const second = planUpsert(stored(test1.test), sections, test1.test)

    expect(second.sections).toEqual({ create: [], update: [], unchanged: sections.map(section => section.code) })
    expect(second.questions.create).toEqual([])
    expect(second.questions.update).toEqual([])
    expect(second.questions.unchanged).toHaveLength(124)
  })

  it('HU032 a changed condition is an update; a file without conditions keeps the stored ones', () => {
    const withCondition = [
      '## Módulo 1 · Sueño (`SLP`)', '', '| ID | Ref | Pregunta | Tipo | Condición |', '|---|---|---|---|---|',
      '| SLP_001 | — | ¿Roncas? | SN | |', '| SLP_002 | — | ¿Desde cuándo? | OPEN | SLP_001 = Sí |',
    ].join('\n')
    const before = parseTestMarkdown(withCondition, { scales }).test
    const sections = [{ code: 'SLP', title: 'Sueño' }]

    const changed = parseTestMarkdown(withCondition.replace('SLP_001 = Sí', 'SLP_001 = No'), { scales }).test
    expect(planUpsert(stored(before), sections, changed).questions.update.map(item => item.code)).toEqual(['SLP_002'])

    const without = parseTestMarkdown(withCondition.replace(' | Condición |', ' |').replace('|---|---|---|---|---|', '|---|---|---|---|')
      .replace(' | SLP_001 = Sí |', ' |').replace('| SN | |', '| SN |'), { scales }).test
    expect(without.sections[0]!.questions[1]!.dependsOn).toBeUndefined()
    expect(planUpsert(stored(before), sections, without).questions.unchanged).toEqual(['SLP_001', 'SLP_002'])
  })
})

import { describe, expect, it } from 'vitest'
import { validateTest1 } from '../../../shared/utils/publish'
import type { TestTree } from '../../../shared/types/assessment'
import { test1Tree } from '../../fixtures/test-1'

function withoutSection(tree: TestTree, code: string): TestTree {
  return { ...tree, sections: tree.sections.filter(section => section.code !== code) }
}

function editQuestion(tree: TestTree, code: string, change: (question: TestTree['sections'][number]['questions'][number]) => void): TestTree {
  const copy = structuredClone(tree)
  const question = copy.sections.flatMap(section => section.questions).find(item => item.code === code)!
  change(question)
  return copy
}

describe('validateTest1', () => {
  it('T-HU034-01 the Test 1 of docs/test-1.md with its hints approved has no errors and warns about EMO', () => {
    const { errors, warnings } = validateTest1(test1Tree())

    expect(errors).toEqual([])
    expect(warnings).toEqual([{ sectionCode: 'EMO', code: 'draft_content', count: 9 }])
  })

  it('T-HU034-01 a draft module warns even when only its questions carry the draft mark', () => {
    const tree = test1Tree()
    tree.sections.find(section => section.code === 'EMO')!.is_draft_content = false

    expect(validateTest1(tree).warnings).toEqual([{ sectionCode: 'EMO', code: 'draft_content', count: 9 }])
  })

  it('T-HU034-02 without the NUT section it reports missing_section NUT', () => {
    const { errors } = validateTest1(withoutSection(test1Tree(), 'NUT'))

    expect(errors).toEqual([{ sectionCode: 'NUT', code: 'missing_section' }])
  })

  it('RF-01 a section the Test 1 does not have is reported', () => {
    const tree = test1Tree()
    tree.sections.push({ ...structuredClone(tree.sections[0]!), id: 's-XTRA', code: 'XTRA', position: 14, questions: [] })

    expect(validateTest1(tree).errors).toContainEqual({ sectionCode: 'XTRA', code: 'unexpected_section' })
  })

  it('T-HU034-03 a condition on XXX_999 reports unknown_question', () => {
    const tree = editQuestion(test1Tree(), 'DAT_014', (question) => {
      question.depends_on = { questionCode: 'XXX_999', op: 'eq', value: 'x' }
    })

    expect(validateTest1(tree).errors).toEqual([
      { sectionCode: 'DAT', questionCode: 'DAT_014', field: 'dependsOn.questionCode', code: 'unknown_question' },
    ])
  })

  it('RF-01 a code used twice is reported once per extra use', () => {
    const tree = editQuestion(test1Tree(), 'NUT_016', (question) => {
      question.code = 'MEM_001'
    })

    expect(validateTest1(tree).errors).toContainEqual({ sectionCode: 'NUT', questionCode: 'MEM_001', code: 'duplicate_code' })
  })

  it('CA-04 a draft item with a weight cannot be published: it must not count in the index', () => {
    const tree = editQuestion(test1Tree(), 'EMO_001', (question) => {
      question.weight = 1
    })

    expect(validateTest1(tree).errors).toEqual([{ sectionCode: 'EMO', questionCode: 'EMO_001', field: 'weight', code: 'draft_weighted' }])
  })

  it('RF-01 keeps the checks of HU007: an unapproved hint still blocks', () => {
    const tree = editQuestion(test1Tree(), 'SLP_001', (question) => {
      question.hint_status = 'draft'
    })

    expect(validateTest1(tree).errors).toEqual([
      { sectionCode: 'SLP', questionCode: 'SLP_001', field: 'conversationalHint', code: 'hint_not_approved' },
    ])
  })
})

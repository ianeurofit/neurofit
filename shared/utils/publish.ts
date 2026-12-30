import type { QuestionDetail, TestTree, TreeQuestion, TreeSection } from '../types/assessment'
import { conditionErrors, conditionSources } from './conditions'
import { validateHint } from './hints'
import { normalizeQuestionInput, questionToBody, toConditionTarget, validateQuestionInput } from './questions'
import { TEST_1_CODE, TEST_1_SECTIONS } from './test1'

// HU007: what must hold before a test is published, and how a new version is copied.

export type PublishErrorCode = 'no_sections' | 'empty_section' | 'inactive_dependency' | string

export interface PublishError {
  sectionCode?: string
  questionCode?: string
  /** The field of the question, as `validateQuestionInput` and `conditionErrors` name it. */
  field?: string
  code: PublishErrorCode
}

/** HU034 RF-04: what a superuser should know, but does not block publishing. */
export interface PublishWarning { sectionCode: string, code: 'draft_content', count: number }

export interface PublishReport { errors: PublishError[], warnings: PublishWarning[] }

function asDetail(question: TreeQuestion): QuestionDetail {
  return { ...question, id: question.id ?? '', test_id: question.test_id ?? '', section_id: question.section_id ?? '' }
}

const byPosition = <T extends { position: number }>(items: T[]) => [...items].sort((a, b) => a.position - b.position)

/**
 * RF-01: every reason the test cannot be published, in section and question order. Only active
 * questions are checked: an inactive one is not shown to anybody.
 */
export function validateForPublish(test: TestTree): PublishError[] {
  if (!test.sections.length) return [{ code: 'no_sections' }]

  const all = test.sections.flatMap(section => section.questions)
  const targets = all.map(question => toConditionTarget(asDetail(question)))
  const errors: PublishError[] = []

  for (const section of byPosition(test.sections)) {
    const active = byPosition(section.questions).filter(question => question.active)

    if (!active.length) {
      errors.push({ sectionCode: section.code, code: 'empty_section' })
      continue
    }

    for (const question of active) {
      const where = { sectionCode: section.code, questionCode: question.code }
      const input = normalizeQuestionInput(questionToBody(asDetail(question)))
      const found: Array<{ field: string, code: string }> = [
        ...validateQuestionInput(input).errors,
        ...conditionErrors(question.code, question.depends_on, targets),
      ]

      const dependencies = question.depends_on
        ? conditionSources(question.depends_on).map(code => all.find(item => item.code === code))
        : []
      if (!found.length && dependencies.some(dependency => dependency && !dependency.active)) {
        found.push({ field: 'dependsOn.questionCode', code: 'inactive_dependency' })
      }

      // HU033 RF-04: the hint must be approved, and still complete.
      if (question.hint_status !== 'approved') found.push({ field: 'conversationalHint', code: 'hint_not_approved' })
      else found.push(...validateHint(question))

      errors.push(...found.map(error => ({ ...where, field: error.field, code: error.code })))
    }
  }

  return errors
}

/**
 * RF-03: a draft copy whose parent is the original; no ids, nothing shared. Its version is
 * `version + 1`, or `nextVersion` when the code already has higher versions (e.g. an archived draft).
 */
export function cloneTestVersion(test: TestTree, nextVersion = test.version + 1): TestTree {
  const copy = structuredClone(test)

  return {
    ...copy,
    id: undefined,
    version: nextVersion,
    status: 'draft',
    parent_test_id: test.id ?? null,
    sections: copy.sections.map(({ id: _section, ...section }) => ({
      ...section,
      questions: section.questions.map(({ id: _id, test_id: _test, section_id: _sectionId, ...question }) => question),
    })),
  }
}

/** The JSON `public.create_test_version` inserts: the rows of the tree, options included. */
export function toVersionPayload(test: TestTree) {
  return {
    code: test.code,
    title: test.title,
    description: test.description,
    version: test.version,
    parent_test_id: test.parent_test_id,
    sections: byPosition(test.sections).map(section => ({
      code: section.code,
      title: section.title,
      domain: section.domain,
      position: section.position,
      is_draft_content: section.is_draft_content,
      questions: byPosition(section.questions).map(({ options, ...question }) => ({
        ...question,
        options: options.map(option => ({ value: option.value, label: option.label, score: option.score, is_exclusive: option.isExclusive })),
      })),
    })),
  }
}

interface TreeRows {
  test: Omit<TestTree, 'sections'>
  sections: Array<Omit<TestTree['sections'][number], 'questions'> & { id: string }>
  questions: Array<TreeQuestion & { section_id: string }>
}

/** Builds the tree from the rows of `tests`, `test_sections` and `questions`. */
export function assembleTestTree({ test, sections, questions }: TreeRows): TestTree {
  return {
    ...test,
    sections: byPosition(sections).map(section => ({
      ...section,
      questions: byPosition(questions.filter(question => question.section_id === section.id)),
    })),
  }
}

// --- HU034: the Test 1 ----------------------------------------------------------------------

const isDraftQuestion = (section: TreeSection, question: TreeQuestion) => section.is_draft_content || question.is_draft_content

/**
 * RF-04 / CA-04: draft items (Module 9) are published with a warning per section, and never
 * with a weight: they must not count in the index.
 */
function draftContent(test: TestTree): PublishReport {
  const errors: PublishError[] = []
  const warnings: PublishWarning[] = []

  for (const section of byPosition(test.sections)) {
    const drafts = byPosition(section.questions).filter(question => question.active && isDraftQuestion(section, question))
    if (!drafts.length) continue

    warnings.push({ sectionCode: section.code, code: 'draft_content', count: drafts.length })
    for (const question of drafts.filter(item => item.weight !== null)) {
      errors.push({ sectionCode: section.code, questionCode: question.code, field: 'weight', code: 'draft_weighted' })
    }
  }
  return { errors, warnings }
}

/** RF-01: the 13 sections with the expected codes, and codes used only once in the test. */
function test1Structure(test: TestTree): PublishError[] {
  const present = new Set(test.sections.map(section => section.code))
  const expected = new Set<string>(TEST_1_SECTIONS)
  const errors: PublishError[] = [
    ...TEST_1_SECTIONS.filter(code => !present.has(code)).map(code => ({ sectionCode: code, code: 'missing_section' })),
    ...byPosition(test.sections).filter(section => !expected.has(section.code)).map(section => ({ sectionCode: section.code, code: 'unexpected_section' })),
  ]

  const seen = new Set<string>()
  for (const section of byPosition(test.sections)) {
    for (const question of byPosition(section.questions)) {
      if (seen.has(question.code)) errors.push({ sectionCode: section.code, questionCode: question.code, code: 'duplicate_code' })
      seen.add(question.code)
    }
  }
  return errors
}

/**
 * RF-01: the checks of HU007 (types, options, conditions that point to existing codes, approved
 * hints) plus those of the Test 1: its 13 sections and unique codes. Draft items only warn.
 */
export function validateTest1(test: TestTree): PublishReport {
  const drafts = draftContent(test)
  return { errors: [...test1Structure(test), ...validateForPublish(test), ...drafts.errors], warnings: drafts.warnings }
}

/** What the publish endpoint and the screen check: the Test 1 has its own rules (HU034). */
export function publishReport(test: TestTree): PublishReport {
  if (test.code === TEST_1_CODE) return validateTest1(test)
  const drafts = draftContent(test)
  return { errors: [...validateForPublish(test), ...drafts.errors], warnings: drafts.warnings }
}

/** RF-02: the errors by section code, in the order they appear; errors of the whole test under ''. */
export function groupErrors(errors: PublishError[]): Record<string, PublishError[]> {
  const groups: Record<string, PublishError[]> = {}
  for (const error of errors) (groups[error.sectionCode ?? ''] ??= []).push(error)
  return groups
}

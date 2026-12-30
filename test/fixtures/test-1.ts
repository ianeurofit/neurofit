import { readFileSync } from 'node:fs'
import { parseTestMarkdown } from '../../shared/utils/importer'
import { parseHintsMarkdown } from '../../shared/utils/hints'
import { TEST_1_CODE, TEST_1_SECTION_CODES, TEST_1_TITLE } from '../../shared/utils/test1'
import type { TestTree, TreeQuestion } from '../../shared/types/assessment'
import { scaleCatalogue } from './scales'

// HU030 RF-06: the Test 1 of the tests comes from docs/test-1.md through the same parser that
// loads it into Supabase, so the tests never hold a hand-written copy of the questionnaire.

export const test1Markdown = readFileSync(new URL('../../docs/test-1.md', import.meta.url), 'utf8')

export const test1 = parseTestMarkdown(test1Markdown, { scales: scaleCatalogue, sectionCodes: TEST_1_SECTION_CODES })

export const test1Questions = test1.test.sections.flatMap(section => section.questions)

// HU034: the Test 1 as the publish check reads it (a TestTree), with the hints of
// docs/test-1-hints.md approved, as psychology will leave them before publishing.

export const test1HintsMarkdown = readFileSync(new URL('../../docs/test-1-hints.md', import.meta.url), 'utf8')

export function test1Tree(): TestTree {
  const hints = new Map(parseHintsMarkdown(test1HintsMarkdown).hints.map(hint => [hint.code, hint.hint]))

  return {
    id: 'test-1', code: TEST_1_CODE, title: TEST_1_TITLE, description: null, version: 1, status: 'draft', parent_test_id: null,
    sections: test1.test.sections.map(section => ({
      id: `s-${section.code}`, code: section.code, title: { es: section.title }, domain: section.code.toLowerCase(),
      position: section.position, is_draft_content: section.isDraftContent,
      questions: section.questions.map((question, index): TreeQuestion => ({
        id: `q-${question.code}`, test_id: 'test-1', section_id: `s-${section.code}`, code: question.code,
        prompt: { es: question.prompt }, type: question.type!, config: question.config, required: question.required,
        allows_decline: false, position: index + 1, variable: null, direction: question.direction, weight: null, source: null,
        conversational_hint: hints.get(question.code) ?? null, hint_status: 'approved', doc_ref: question.docRef,
        clinical_note: null, depends_on: question.dependsOn ?? null, active: true, options: question.options,
        alert_rule: null, is_draft_content: question.isDraftContent,
      })),
    })),
  }
}

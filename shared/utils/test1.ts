import type { LocalizedText } from '../types/assessment'

// HU030: identity of the Test 1 that `pnpm seed:test-1` loads from docs/test-1.md.

export const TEST_1_CODE = 'TEST_1'

export const TEST_1_TITLE: LocalizedText = {
  es: 'Evaluación inicial de salud cognitiva',
  en: 'Initial cognitive health assessment',
}

/** Modules 2 and 13 list several question prefixes; their section gets one code. */
export const TEST_1_SECTION_CODES: Record<number, string> = { 2: 'ANT', 13: 'SOCCOG' }

/** CA-01: the 13 sections, in order. */
export const TEST_1_SECTIONS = ['DAT', 'ANT', 'MEM', 'ATT', 'EXEC', 'LANG', 'ORI', 'FUNC', 'EMO', 'SLP', 'PHY', 'NUT', 'SOCCOG'] as const

import { describe, expect, it } from 'vitest'
import { previewImport } from '../../../shared/utils/importer'
import { TEST_1_SECTIONS } from '../../../shared/utils/test1'
import { test1, test1Questions } from '../../fixtures/test-1'

const question = (code: string) => test1Questions.find(item => item.code === code)!

describe('Test 1 structure (docs/test-1.md)', () => {
  it('T-HU030-01 has the 13 sections in order', () => {
    expect(test1.test.sections.map(section => section.code))
      .toEqual(['DAT', 'ANT', 'MEM', 'ATT', 'EXEC', 'LANG', 'ORI', 'FUNC', 'EMO', 'SLP', 'PHY', 'NUT', 'SOCCOG'])
    expect(TEST_1_SECTIONS).toEqual(test1.test.sections.map(section => section.code))
    expect(test1.test.sections.map(section => section.position)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13])
  })

  it('T-HU030-02 counts 14, 11, 11, 7, 8, 6, 5, 13, 9, 7, 6, 16, 11 questions (124)', () => {
    expect(test1.test.sections.map(section => section.questions.length)).toEqual([14, 11, 11, 7, 8, 6, 5, 13, 9, 7, 6, 16, 11])
    expect(test1Questions).toHaveLength(124)
    expect(new Set(test1Questions.map(item => item.code)).size).toBe(124)
  })

  it('T-HU030-03 keeps the references P1–P80 with no gaps', () => {
    const refs = new Set(test1Questions.map(item => item.docRef).filter(Boolean))
    expect([...refs].sort((a, b) => Number(a!.slice(1)) - Number(b!.slice(1))))
      .toEqual(Array.from({ length: 80 }, (_, index) => `P${index + 1}`))
    expect(question('DAT_012').docRef).toBe('P1')
    expect(question('GLO_001').docRef).toBe('P80')
    expect(question('DAT_001').docRef).toBeNull()
  })

  it('T-HU030-04 copies the scores of the scales: F5 0–4 and IND 0–1', () => {
    const mem = question('MEM_001')
    expect(mem.type).toBe('single_choice')
    expect(mem.options.map(option => [option.value, option.score]))
      .toEqual([['never', 0], ['rarely', 1], ['sometimes', 2], ['often', 3], ['always', 4]])

    const func = question('FUNC_001')
    expect(func.type).toBe('single_choice')
    expect(func.options.map(option => [option.value, option.score])).toEqual([['independent', 0], ['needs_help', 1]])
  })

  it('T-HU030-05 marks every EMO question as draft content, and only those', () => {
    const emo = test1.test.sections.find(section => section.code === 'EMO')!
    expect(emo.isDraftContent).toBe(true)
    expect(emo.questions.every(item => item.isDraftContent)).toBe(true)
    expect(test1Questions.filter(item => item.isDraftContent).map(item => item.code))
      .toEqual(emo.questions.map(item => item.code))
  })

  it('T-HU030-07 leaves every weight null (pending clinical validation)', () => {
    expect(test1Questions.every(item => item.weight === null)).toBe(true)
  })

  it('HU030 CA-02 keeps type, direction and whether the question is required', () => {
    expect(question('DAT_009').type).toBe('true_false')
    expect(question('HIS_001').type).toBe('multiple_choice')
    expect(question('HIS_001').config.exclusiveValues).toEqual(['ninguna'])
    expect(question('SLP_004').direction).toBe('higher_is_protective')
    expect(question('NUT_001').direction).toBe('higher_is_protective')
    expect(question('MEM_001').direction).toBe('higher_is_risk')
    expect(question('PHY_001').direction).toBe('higher_is_protective')
    expect(question('PHY_005').direction).toBe('higher_is_risk')
    expect(question('COG_001').direction).toBe('higher_is_protective')
    expect(question('SOC_003').direction).toBe('higher_is_protective')
    expect(question('SOC_004').direction).toBe('higher_is_risk')
    expect(question('DAT_006').options.length).toBeGreaterThanOrEqual(2)
    expect(question('DAT_007').options.length).toBeGreaterThanOrEqual(2)
    expect(question('NUT_013').required).toBe(false)
    expect(question('FUNC_013').required).toBe(false)
    expect(question('DAT_001').required).toBe(true)
  })

  it('HU030 CA-04 the file imports with no rejected rows', () => {
    const preview = previewImport(test1)
    expect(preview.errors).toEqual([])
    expect(preview.total).toBe(124)
  })
})

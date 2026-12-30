import type { Answer } from '../types/assessment'
import { itemValue } from './brainIndex'
import type { BrainIndex, IndexQuestion } from './brainIndex'
import { visibleQuestions } from './conditions'
import type { ScoringModel } from './scoringModel'

// HU021: what a patient can act on, what they cannot, and what protects them. A factor only
// shows when an answer supports it. No clinical cut-off lives here except the age bands.

export type FactorGroup = 'modifiable' | 'non_modifiable' | 'protective'
export type FactorLevel = 'low' | 'medium' | 'high'

export type FactorCode =
  | 'physical_inactivity' | 'sleep' | 'nutrition' | 'tobacco_alcohol' | 'isolation' | 'cardiometabolic' | 'emotional_health' | 'medication_review'
  | 'age' | 'family_history'
  | 'cognitive_activity' | 'social_activity' | 'artistic_activity' | 'physical_activity'

export const FACTOR_MAP: Record<FactorCode, { group: FactorGroup, questions: string[] }> = {
  physical_inactivity: { group: 'modifiable', questions: ['PHY_003', 'PHY_004', 'PHY_006'] },
  sleep: { group: 'modifiable', questions: ['SLP_002', 'SLP_003', 'SLP_004', 'SLP_005', 'SLP_006', 'SLP_007'] },
  nutrition: { group: 'modifiable', questions: ['NUT_001', 'NUT_002', 'NUT_003', 'NUT_004', 'NUT_005', 'NUT_006', 'NUT_007', 'NUT_008', 'NUT_009'] },
  tobacco_alcohol: { group: 'modifiable', questions: ['SUB_001', 'SUB_003', 'SUB_005'] },
  isolation: { group: 'modifiable', questions: ['SOC_001', 'SOC_002', 'SOC_003', 'SOC_004'] },
  cardiometabolic: { group: 'modifiable', questions: ['HIS_001'] },
  emotional_health: { group: 'modifiable', questions: ['HIS_001'] },
  medication_review: { group: 'modifiable', questions: ['MED_002'] },
  age: { group: 'non_modifiable', questions: ['DAT_001'] },
  family_history: { group: 'non_modifiable', questions: ['GEN_001'] },
  cognitive_activity: { group: 'protective', questions: ['COG_001', 'COG_002', 'COG_003', 'COG_005', 'COG_006'] },
  social_activity: { group: 'protective', questions: ['SOC_001', 'SOC_002', 'SOC_003'] },
  artistic_activity: { group: 'protective', questions: ['COG_004'] },
  physical_activity: { group: 'protective', questions: ['PHY_003', 'PHY_004'] },
}

/** HIS_001 options behind each factor: a diagnosis the patient was told, never a reading. */
const CONDITIONS: Partial<Record<FactorCode, string[]>> = {
  cardiometabolic: ['hipertension', 'diabetes', 'colesterol_alto', 'enfermedad_cardiovascular'],
  emotional_health: ['depresion', 'ansiedad'],
}

/** CA-04: isolated readings are shown as they are, without a level. */
const INFORMATIVE = ['NUT_013', 'NUT_014', 'NUT_015', 'NUT_016']

/** Ages from which the age factor shows. Pending clinical validation. */
const AGE_MEDIUM = 65
const AGE_HIGH = 75

export interface Factor { code: FactorCode, level: FactorLevel, evidence: string[] }
export interface Medication { name: string, cognitiveFlag: boolean }

export interface FactorReport extends Record<FactorGroup, Factor[]> {
  informative: Array<{ code: string, value: number }>
}

const levelOf = (strength: number): FactorLevel => (strength >= 2 / 3 ? 'high' : strength >= 1 / 3 ? 'medium' : 'low')

export function classifyFactors(answers: Answer[], questions: IndexQuestion[], model: ScoringModel, meds: Medication[] = []): FactorReport {
  const visible = new Set(visibleQuestions(questions, answers).map(question => question.code))
  const byCode = new Map(questions.map(question => [question.code, question]))
  const given = new Map(answers.filter(answer => answer.state === 'answered' && visible.has(answer.questionCode)).map(answer => [answer.questionCode, answer]))
  const report: FactorReport = { modifiable: [], non_modifiable: [], protective: [], informative: [] }

  /** The answer as a risk signal from 0 to 1, or null when it says nothing. */
  const risk = (code: string): number | null => {
    const answer = given.get(code)
    const question = byCode.get(code)
    if (!answer || !question) return null
    // PHY_003 carries no score: only "none" says something about risk.
    if (code === 'PHY_003') return Array.isArray(answer.value) ? Number(answer.value.includes('ninguna')) : null
    return itemValue(question, answer, model)
  }

  for (const [code, { group, questions: codes }] of Object.entries(FACTOR_MAP) as Array<[FactorCode, typeof FACTOR_MAP[FactorCode]]>) {
    let strength = 0
    let evidence: string[] = []

    if (CONDITIONS[code]) {
      const chosen = given.get('HIS_001')?.value
      const count = Array.isArray(chosen) ? chosen.filter(option => CONDITIONS[code]!.includes(option)).length : 0
      if (count) {
        strength = count > 1 ? 1 : 0.5
        evidence = codes
      }
    }
    else if (code === 'medication_review') {
      if (meds.some(medicine => medicine.cognitiveFlag)) {
        strength = 0.5
        evidence = codes
      }
    }
    else if (code === 'age') {
      const age = Number(given.get('DAT_001')?.value ?? 0)
      if (age >= AGE_MEDIUM) {
        strength = age >= AGE_HIGH ? 1 : 0.5
        evidence = codes
      }
    }
    else {
      const items = codes.flatMap((question) => {
        const value = risk(question)
        return value === null ? [] : [{ question, value: group === 'protective' ? 1 - value : value }]
      })
      // A protection counts from half strength up; a risk, as soon as something points to it.
      const threshold = group === 'protective' ? 0.5 : 0
      const supporting = items.filter(item => (group === 'protective' ? item.value >= threshold : item.value > threshold))
      if (supporting.length) {
        // A yes to smoking or to a family history is not diluted by the other answers.
        const values = (code === 'tobacco_alcohol' ? supporting : items).map(item => item.value)
        strength = values.reduce((sum, value) => sum + value, 0) / values.length
        evidence = supporting.map(item => item.question)
      }
    }

    if (evidence.length) report[group].push({ code, level: levelOf(strength), evidence })
  }

  report.informative = INFORMATIVE.flatMap((code) => {
    const value = given.get(code)?.value
    return typeof value === 'number' ? [{ code, value }] : []
  })

  return report
}

export interface RiskFactors {
  cognitive_signals: Array<{ area: string } & BrainIndex['areas'][string]>
  future_risk: FactorReport
}

/** CA-03: what shows today (the cognitive and daily-life areas) apart from what may come. */
export function buildRiskFactors(answers: Answer[], questions: IndexQuestion[], model: ScoringModel, index: BrainIndex, meds?: Medication[]): RiskFactors {
  return {
    cognitive_signals: model.areas
      .filter(area => area.subindex !== 'brain_health')
      .map(area => ({ area: area.code, ...index.areas[area.code]! })),
    future_risk: classifyFactors(answers, questions, model, meds),
  }
}

import { describe, expect, inject, it } from 'vitest'
import { chromium } from 'playwright-core'
import type { Page } from 'playwright-core'
import { profiles, scoringModel } from '../fixtures/profiles'
import { seededAlertRules } from '../fixtures/alertRules'
import { startPatient, env } from './support/world'
import type { Person } from './support/world'
import { rest } from './support/supabase'

const LEVELS = { Verde: 'green', Amarillo: 'yellow', Naranja: 'orange', Rojo: 'red' } as const

interface Row {
  brain_index: { overall: number, level: string, areas: Record<string, { score: number, level: string }> }
  findings: { areas: unknown[], alerts: Array<{ code: string, message: { es: string } }> }
  risk_factors: unknown
  recommendation_plan: unknown
}

const complete = profiles.filter(profile => profile.expected.overall !== null)

async function fill(patient: Person, assessmentId: string, profile: typeof complete[number]) {
  for (const answer of profile.answers) {
    const saved = await patient.api(`/api/assessments/${assessmentId}/answers/${answer.questionCode}`, { method: 'PUT', body: { value: answer.value } })
    expect(saved.status, answer.questionCode).toBe(200)
  }
  return patient.api<{ status: string }>(`/api/assessments/${assessmentId}/complete`, { method: 'POST' })
}

let done: { patient: Person, assessmentId: string } | undefined

describe('Test 1 by form', () => {
  it('has the three example profiles', () => {
    expect(complete.length).toBeGreaterThanOrEqual(3)
  })

  it.each(complete)('T-HU037-01 $name gives the expected result', async (profile) => {
    const { patient, assessmentId } = await startPatient()
    const finished = await fill(patient, assessmentId, profile)
    expect(finished.data.status).toBe('completed')

    const [row] = await rest<Row[]>(env, `/rest/v1/assessment_results?select=*&assessment_id=eq.${assessmentId}`)
    expect(row, 'a result was generated').toBeTruthy()
    const level = (profile.discrepancy?.computed_level ?? profile.expected.level) as keyof typeof LEVELS
    expect(Math.abs(row!.brain_index.overall - profile.expected.overall!)).toBeLessThanOrEqual(0.5)
    expect(row!.brain_index.level).toBe(LEVELS[level])
    for (const area of scoringModel.areas) {
      const expected = profile.expected.areas![area.name]!
      expect(Math.abs(row!.brain_index.areas[area.code]!.score - expected.score), area.name).toBeLessThanOrEqual(0.5)
      expect(row!.brain_index.areas[area.code]!.level, area.name).toBe(LEVELS[expected.level as keyof typeof LEVELS])
    }
    // Every expected alert is there, from the rules or from the model; none when none is expected.
    expect(row!.findings.alerts.length > 0).toBe(profile.expected.alerts.length > 0)
    // A rule of HU036 speaks for the model about the questions it reads.
    const raised = row!.findings.alerts
    const ruled = seededAlertRules.filter(rule => raised.some(alert => alert.code === rule.code)).map(rule => JSON.stringify(rule.expression)).join()
    for (const message of profile.expected.alerts) {
      const { code } = scoringModel.alerts.find(alert => alert.message === message)!
      expect(raised.some(alert => alert.message.es === message) || ruled.includes(`"${code}"`), message).toBe(true)
    }
    expect(row!.findings.areas.length).toBeGreaterThan(0)
    expect(row!.risk_factors).toBeTruthy()
    expect(row!.recommendation_plan).toBeTruthy()

    const shown = await patient.api(`/api/assessments/${assessmentId}/results`)
    expect(shown.status).toBe(200)
    done = { patient, assessmentId }
  })
})

/** Nothing wider than the screen. */
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

describe('the screens at 320 px', () => {
  it.each([['es', 'light'], ['es', 'dark'], ['en', 'light'], ['en', 'dark']] as const)('T-HU037-04 %s, %s theme', async (locale, theme) => {
    const app = inject('app')
    const open = await startPatient()
    const browser = await chromium.launch()
    const problems: string[] = []
    try {
      const context = await browser.newContext({ viewport: { width: 320, height: 700 }, colorScheme: theme, locale: locale === 'es' ? 'es-CO' : 'en-US' })
      await context.route(/googletagmanager|google-analytics/, route => route.abort())
      const prefix = locale === 'es' ? '' : '/en'
      const pages: Array<[Person | null, string]> = [
        [null, '/login'],
        [null, '/politicas'],
        [done!.patient, `/dashboard/resultados/${done!.assessmentId}`],
        [open.patient, `/dashboard/evaluacion/${open.assessmentId}`],
        [open.patient, `/dashboard/evaluacion/conversacion/${open.assessmentId}`],
      ]
      for (const [person, path] of pages) {
        await context.clearCookies()
        if (person) await context.addCookies(Object.entries(person.cookies).map(([name, value]) => ({ name, value, url: app })))
        const page = await context.newPage()
        page.on('pageerror', error => problems.push(`${path}: ${error.message}`))
        const response = await page.goto(app + prefix + path, { waitUntil: 'networkidle' })
        if (!response?.ok()) problems.push(`${path}: ${response?.status()}`)
        if (person && !page.url().includes(path)) problems.push(`${path}: ended in ${page.url()}`)
        const wide = await overflow(page)
        if (wide > 0) {
          const culprits = await page.evaluate(() => [...document.querySelectorAll('body *')]
            .filter(element => element.getBoundingClientRect().right > window.innerWidth + 0.5)
            .slice(-4).map(element => `${element.tagName.toLowerCase()}.${String(element.className).slice(0, 80)} "${element.textContent?.trim().slice(0, 30)}"`))
          problems.push(`${path}: ${wide}px wider than the screen ← ${culprits.join(' | ')}`)
        }
        const dark = await page.evaluate(() => document.documentElement.classList.contains('dark'))
        if (dark !== (theme === 'dark')) problems.push(`${path}: theme not applied`)
        await page.close()
      }
    }
    finally {
      await browser.close()
    }
    expect(problems).toEqual([])
  })
})

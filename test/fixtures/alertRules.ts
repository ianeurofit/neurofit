import type { AlertRule } from '../../shared/types/assessment'

// HU036 RF-02: the rules seeded by supabase/migrations/*_create_alert_rules.sql, with the same expressions
// that supabase/tests/alert_rules.test.sql checks. The application never holds them in code.

const activities = Array.from({ length: 10 }, (_, index) => `FUNC_${String(index + 1).padStart(3, '0')}`)

export const rapidDecline: AlertRule = {
  code: 'RAPID_DECLINE',
  level: 'orange',
  active: true,
  expression: { all: [{ code: 'DAT_014', eq: 'han_empeorado_rapidamente' }] },
  message: {
    es: 'Los cambios en memoria o concentración han empeorado rápidamente. Conviene una valoración prioritaria.',
    en: 'The changes in memory or concentration have worsened quickly. A priority review is advised.',
  },
}

export const newFunctionalLoss: AlertRule = {
  code: 'NEW_FUNCTIONAL_LOSS',
  level: 'orange',
  active: true,
  expression: { all: [{ code: 'FUNC_011', eq: true }, { count: { codes: activities, value: 'needs_help', gte: 2 } }] },
  message: {
    es: 'Dificultades nuevas en el último año: necesita ayuda en al menos dos actividades de la vida diaria.',
    en: 'New difficulties in the last year: needs help with at least two daily activities.',
  },
}

export const seededAlertRules: AlertRule[] = [rapidDecline, newFunctionalLoss]

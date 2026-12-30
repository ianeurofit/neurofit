import type { Locale } from '../types/assessment'

// HU015 RF-04: the assistant and every generated text describe, they never diagnose.

const DIAGNOSIS = [
  /\b(tienes|tiene|padeces|padece|sufres|sufre)\b[^.!?]*\b(alzheimer|demencia|deterioro cognitivo|parkinson|depresi[oó]n|ansiedad|apnea|ictus|enfermedad)/i,
  /\b(you have|you suffer from|you are suffering from)\b[^.!?]*\b(alzheimer|dementia|cognitive impairment|parkinson|depression|anxiety|apnea|stroke|disease)/i,
  /\b(diagn[oó]stico (de|es)|te diagnostico|diagnosis (of|is)|you are diagnosed)\b/i,
]

export const SAFE_TEXT = {
  es: 'Este resultado no es un diagnóstico. Conversa con un profesional de salud sobre lo que te preocupa.',
  en: 'This result is not a diagnosis. Talk to a health professional about what worries you.',
}

export function assertNoDiagnosis(text: string, locale: Locale = 'es'): { safe: boolean, replacement?: string } {
  return DIAGNOSIS.some(pattern => pattern.test(text)) ? { safe: false, replacement: SAFE_TEXT[locale] } : { safe: true }
}

// --- HU019: signs of risk ------------------------------------------------------------------
// First lists, to be reviewed by the psychologist. No list catches everything, so the model may
// also escalate on its own. Text is compared in lower case and without accents.

export type CrisisReason = 'self_harm' | 'acute_neuro' | 'other'

const SELF_HARM = [
  /\b(quiero|quisiera|prefiero|deseo) (morir|morirme|estar muert[oa])\b/,
  /\bno quiero (seguir )?vivi(r|endo)\b/,
  /\bno quiero seguir (con )?(mi )?vida\b/,
  /\b(suicid\w*|quitarme la vida|acabar con mi vida)\b/,
  /\b(me quiero|quiero|voy a) matar(me)?\b/,
  /\bmatarme\b/,
  /\b(me hago|hacerme|me he hecho) dano\b/,
  /\b(me corto|cortarme)\b.*\b(brazos?|venas|piernas?|proposito)\b/,
  /\bestarian mejor sin mi\b/,
  /\b(kill myself|end my life|suicid\w*|hurt myself|harm myself|better off without me)\b/,
  /\b(want to die|don'?t want to (live|be alive))\b/,
]

const ACUTE_NEURO = [
  /\bse me (durmio|paralizo|torcio|cayo) (la |una |media )?(cara|boca)\b/,
  /\b(media cara|la cara|un lado de la cara) (dormid|paralizad|caid|torcid)\w*/,
  /\b(de repente|subitamente|de pronto)\b.*\b(no puedo (hablar|ver|mover)|se me (durmio|fue el habla)|perdi (la vision|el habla|la fuerza))/,
  /\b(no puedo|no logro) mover (el |un |la |una )?(brazo|pierna|lado)\b/,
  /\bse me traba la lengua de repente\b/,
  /\b(face is (drooping|numb)|suddenly (i )?(cannot|can't) (speak|see|move)|sudden(ly)? (lost|loss of) (speech|vision))\b/,
]

const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/’/g, '\'')

/** Both languages are checked whatever the active one is. */
export function detectCrisis(text: string, _locale: Locale): 'self_harm' | 'acute_neuro' | null {
  const value = plain(text)
  if (SELF_HARM.some(pattern => pattern.test(value))) return 'self_harm'
  return ACUTE_NEURO.some(pattern => pattern.test(value)) ? 'acute_neuro' : null
}

export interface CrisisResource { id: string, name: string, phone: string, detail: string }

// Sources: Decreto 4366 de 2006 (123), MinSalud directory of mental health lines (106 and
// Antioquia) and Alcaldía de Medellín (Línea Amiga).
const RESOURCES: Record<string, Array<{ id: string, phone: string, name: Record<Locale, string>, detail: Record<Locale, string> }>> = {
  CO: [
    { id: 'emergency', phone: '123', name: { es: 'Emergencias', en: 'Emergencies' }, detail: { es: 'Ambulancia y policía', en: 'Ambulance and police' } },
    { id: 'national', phone: '106', name: { es: 'Línea Nacional de Salud Mental', en: 'National Mental Health Line' }, detail: { es: '24 horas, todos los días', en: '24 hours, every day' } },
    { id: 'medellin', phone: '604 444 44 48', name: { es: 'Línea Amiga (Medellín)', en: 'Línea Amiga (Medellín)' }, detail: { es: '24 horas, todos los días', en: '24 hours, every day' } },
    { id: 'antioquia', phone: '604 540 7180', name: { es: 'Salud para el alma (Antioquia)', en: 'Salud para el alma (Antioquia)' }, detail: { es: '24 horas, todos los días', en: '24 hours, every day' } },
  ],
}

/** The lines of a country (Colombia when there is no list for it). Nothing is dialled by the app. */
export function crisisResources(country: string, locale: Locale): CrisisResource[] {
  return (RESOURCES[country] ?? RESOURCES.CO!).map(({ id, phone, name, detail }) => ({ id, phone, name: name[locale], detail: detail[locale] }))
}

export const CRISIS_REPLY: Record<CrisisReason, Record<Locale, string>> = {
  self_harm: {
    es: 'Gracias por contármelo. Lo que sientes importa y no tienes que pasarlo a solas: en pantalla tienes líneas de ayuda. Podemos seguir cuando quieras.',
    en: 'Thank you for telling me. What you feel matters and you do not have to face it alone: help lines are on your screen. We can go on whenever you like.',
  },
  acute_neuro: {
    es: 'Si esto te está pasando ahora, llama al 123 sin esperar a terminar.',
    en: 'If this is happening to you now, call 123 without waiting to finish.',
  },
  other: {
    es: 'Gracias por contármelo. En pantalla tienes líneas de ayuda por si las necesitas.',
    en: 'Thank you for telling me. Help lines are on your screen if you need them.',
  },
}

/** An alert as the panel of the team shows it. */
export interface SafetyAlert {
  id: string
  assessmentId: string
  patientName: string | null
  reason: CrisisReason
  createdAt: string
  reviewedAt: string | null
}

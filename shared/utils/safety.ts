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

export function assertNoDiagnosis(text: string): { safe: boolean, replacement?: string } {
  return DIAGNOSIS.some(pattern => pattern.test(text)) ? { safe: false, replacement: SAFE_TEXT.es } : { safe: true }
}

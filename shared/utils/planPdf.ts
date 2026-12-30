import { HORIZONS } from './plan'
import type { Horizon, PlanLocale, RecommendationPlan } from './plan'

// HU023 CA-06: a text-only PDF written by hand, so no PDF library is added (D-18 pending).
// Helvetica with WinAnsi encoding covers Spanish and English.

export interface PdfLabels {
  title: string
  disclaimer: string
  referral: string
  horizon: (days: Horizon) => string
  factor: (code: string) => string
}

interface Line { text: string, size: number, bold?: boolean }

const PAGE = { width: 595, height: 842, margin: 56 }

function wrap(line: Line): Line[] {
  // Average Helvetica glyph is about half the font size.
  const max = Math.floor((PAGE.width - 2 * PAGE.margin) / (line.size * 0.52))
  const lines: string[] = []
  for (const word of line.text.split(/\s+/)) {
    const last = lines.at(-1)
    if (last !== undefined && last.length + word.length + 1 <= max) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  return lines.map(text => ({ ...line, text }))
}

/** WinAnsi is latin1 for what we write; anything else becomes "?". */
const escape = (text: string) => [...text]
  .map(char => (char.charCodeAt(0) > 255 ? '?' : char))
  .join('')
  .replace(/[\\()]/g, '\\$&')

function paginate(lines: Line[]): string[] {
  const pages: string[] = []
  let commands: string[] = []
  let y = PAGE.height - PAGE.margin

  for (const line of lines) {
    const step = line.size * 1.5
    if (y - step < PAGE.margin) {
      pages.push(commands.join('\n'))
      commands = []
      y = PAGE.height - PAGE.margin
    }
    y -= step
    commands.push(`BT /${line.bold ? 'F2' : 'F1'} ${line.size} Tf ${PAGE.margin} ${y.toFixed(1)} Td (${escape(line.text)}) Tj ET`)
  }
  return [...pages, commands.join('\n')]
}

export function planPdf(plan: RecommendationPlan, locale: PlanLocale, labels: PdfLabels): Uint8Array {
  const gap: Line = { text: '', size: 8 }
  const lines: Line[] = [
    { text: labels.title, size: 18, bold: true },
    { text: labels.disclaimer, size: 9 },
    gap,
    { text: labels.referral, size: 12, bold: true },
    ...HORIZONS.flatMap((days) => {
      const goals = plan.goals.filter(goal => goal.horizonDays === days)
      if (!goals.length) return []
      return [gap, { text: labels.horizon(days), size: 14, bold: true }, ...goals.flatMap(goal => [
        { text: `${labels.factor(goal.factor)}: ${goal.text[locale].goal}`, size: 11, bold: true },
        { text: goal.text[locale].action, size: 11 },
      ])]
    }),
  ].flatMap(line => (line.text ? wrap(line) : [line]))

  const pages = paginate(lines)
  // 1 catalog, 2 page tree, 3 and 4 fonts, then a page and its content per page.
  const font = (name: string) => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${pages.map((_, i) => `${5 + 2 * i} 0 R`).join(' ')}] /Count ${pages.length} >>`,
    font('Helvetica'),
    font('Helvetica-Bold'),
    ...pages.flatMap((content, i) => [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE.width} ${PAGE.height}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + 2 * i} 0 R >>`,
      `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    ]),
  ]

  // Every character is one byte, so string offsets are byte offsets.
  let body = '%PDF-1.4\n'
  const offsets = objects.map((object, i) => {
    const offset = body.length
    body += `${i + 1} 0 obj\n${object}\nendobj\n`
    return offset
  })
  const xref = body.length
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  body += offsets.map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`

  return Uint8Array.from(body, char => char.charCodeAt(0))
}

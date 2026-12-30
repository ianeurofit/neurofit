import { describe, expect, it } from 'vitest'
import { buildExport } from '../../../shared/utils/privacy'

const source = {
  userId: 'p1',
  profile: [{ id: 'p1', email: 'uno@x.com', full_name: 'Uno' }, { id: 'p2', email: 'dos@x.com', full_name: 'Dos' }],
  consents: [{ patient_id: 'p1', version: '1.0.0' }, { patient_id: 'p2', version: '9.9.9' }],
  assessments: [{ id: 'a1', patient_id: 'p1' }, { id: 'a2', patient_id: 'p2' }],
  answers: [{ assessment_id: 'a1', value: { v: 'mío' } }, { assessment_id: 'a2', value: { v: 'ajeno' } }],
  results: [{ assessment_id: 'a1', alert_level: 'green' }, { assessment_id: 'a2', alert_level: 'red' }],
  reminders: [{ patient_id: 'p2', due_at: '2027-01-01' }],
  messages: [{ assessment_id: 'a1', role: 'user', content: 'duermo poco' }, { assessment_id: 'a2', role: 'user', content: 'palabras de otra persona' }],
}

describe('data export', () => {
  it('T-HU025-01 contains only the data of the requester', () => {
    const file = buildExport(source)
    const json = JSON.stringify(file)

    expect(file.profile).toMatchObject({ email: 'uno@x.com' })
    expect(file.assessments).toHaveLength(1)
    expect(file.answers).toHaveLength(1)
    expect(file.results).toHaveLength(1)
    // HU016: what was said to the assistant goes too.
    expect(file.messages).toEqual([source.messages[0]])
    for (const other of ['p2', 'dos@x.com', '9.9.9', 'ajeno', 'red', '2027-01-01', 'otra persona']) expect(json).not.toContain(other)
  })
})

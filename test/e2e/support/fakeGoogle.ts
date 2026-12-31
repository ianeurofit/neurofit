import { createServer } from 'node:http'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { encodeWav } from '../../../shared/utils/audio'

// HU037 RF-02: stands in for Google on this machine. A test tells it what to "understand"
// with `POST /__script`; it answers in the formats the real adapters read.

export interface Script {
  /** What `save_answer` is called with when the patient speaks. */
  saves: Array<{ question_code: string, value: unknown, confidence: number, evidence: string }>
  /** What a recording is transcribed to. */
  transcript: string
}

interface Message { role: string, content?: unknown }

const read = (request: IncomingMessage) => new Promise<string>((resolve) => {
  let body = ''
  request.on('data', chunk => (body += chunk))
  request.on('end', () => resolve(body))
})

const json = (response: ServerResponse, body: unknown) => {
  response.writeHead(200, { 'content-type': 'application/json' })
  response.end(JSON.stringify(body))
}

function stream(response: ServerResponse, delta: unknown, reason: string) {
  response.writeHead(200, { 'content-type': 'text/event-stream' })
  response.end(`data: ${JSON.stringify({ choices: [{ delta, finish_reason: reason }] })}\n\ndata: [DONE]\n\n`)
}

const calls = (list: Array<[string, unknown]>) => ({
  tool_calls: list.map(([name, args], index) => ({ index, id: `call-${Date.now()}-${index}`, type: 'function', function: { name, arguments: JSON.stringify(args) } })),
})

export async function startFakeGoogle() {
  let script: Script = { saves: [], transcript: '' }

  const server = createServer(async (request, response) => {
    const body = JSON.parse(await read(request) || '{}') as { messages?: Message[] }
    if (request.url === '/__script') {
      script = body as unknown as Script
      return json(response, {})
    }
    if (request.url === '/interactions') {
      const data = Buffer.from(encodeWav(new Float32Array(800), 16000)).toString('base64')
      return json(response, { steps: [{ content: [{ type: 'audio', data }] }] })
    }

    const last = body.messages!.at(-1)!
    // A recording to transcribe.
    if (Array.isArray(last.content)) return json(response, { choices: [{ message: { content: script.transcript } }] })
    // After its tools ran, it only talks.
    if (last.role === 'tool') return stream(response, { content: 'Anotado. ¿Es correcto lo que te resumí?' }, 'stop')
    if (/^(s[ií]|yes)($|[\s.,!])/i.test(String(last.content))) return stream(response, calls([['finish_assessment', {}]]), 'tool_calls')
    return stream(response, calls(script.saves.map(save => ['save_answer', save])), 'tool_calls')
  })

  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as { port: number }
  return { url: `http://127.0.0.1:${port}`, close: () => new Promise(resolve => server.close(resolve)) }
}

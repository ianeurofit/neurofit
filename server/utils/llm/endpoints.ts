// HU045: where each provider without SDK is, and which format it speaks (checked 2026-12-30).

export const ENDPOINTS: Record<string, { baseUrl: string, format: 'responses' | 'chat' }> = {
  openai: { baseUrl: 'https://api.openai.com/v1', format: 'responses' },
  google: { baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', format: 'chat' },
  xai: { baseUrl: 'https://api.grok.com/v1', format: 'chat' },
  deepseek: { baseUrl: 'https://api.deepseek.com', format: 'chat' },
  mistral: { baseUrl: 'https://api.mistral.ai/v1', format: 'chat' },
  openrouter: { baseUrl: 'https://openrouter.ai/api/v1', format: 'chat' },
}

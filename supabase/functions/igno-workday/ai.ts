import { type JsonSchema, toGeminiSchema } from '../_shared/prompts.ts'

/*
 * The AI that writes the lead's words. Gemini first (models tried in turn, busy ones benched
 * for a while), Claude when only an Anthropic key is set. Keys live in Edge Function secrets.
 * Every answer is JSON in a schema with no verdict or score field: the caller keeps only text.
 */

const GEMINI_PRIMARY_MODEL = Deno.env.get('GEMINI_MODEL')?.trim() || 'gemini-4-hydrogen'
const GEMINI_FAST_MODEL = Deno.env.get('GEMINI_FAST_MODEL')?.trim() || 'gemini-3.5-flash-lite'
const GEMINI_FALLBACK_MODEL = 'gemini-3.5-flash-lite'
/** Tried after the configured models; the "-latest" aliases follow Google's current Flash models. */
const GEMINI_STABLE_FALLBACKS = ['gemini-flash-latest', 'gemini-flash-lite-latest']

const CLAUDE_MODELS = [
  ...(Deno.env.get('CLAUDE_MODEL')?.trim() ? [Deno.env.get('CLAUDE_MODEL')!.trim()] : []),
  'claude-sonnet-5-5',
  'claude-haiku-5-5',
  'claude-sonnet-4-6',
  'claude-haiku-4-5-20251001',
]

/* ---------- Gemini model health (kept per function instance) ---------- */
const benchedUntil = new Map<string, number>()
let lastGoodModel: string | null = null
let discoveredModels: string[] = []
let discoveredAt = 0

const BENCH_QUOTA_MS = 10 * 60 * 1000
const BENCH_BUSY_MS = 45 * 1000
const BENCH_MISSING_MS = 6 * 60 * 60 * 1000

function bench(model: string, ms: number) {
  benchedUntil.set(model, Date.now() + ms)
  if (lastGoodModel === model) lastGoodModel = null
}

function isBenched(model: string): boolean {
  const until = benchedUntil.get(model)
  if (!until) return false
  if (Date.now() >= until) {
    benchedUntil.delete(model)
    return false
  }
  return true
}

/**
 * The Flash text models this key can call, newest first. Listed once an hour. Only Flash: when
 * the configured models are busy or over quota the call must not slide onto a dearer tier.
 */
async function discoverGeminiModels(apiKey: string): Promise<string[]> {
  if (Date.now() - discoveredAt < 60 * 60 * 1000) return discoveredModels
  discoveredAt = Date.now()
  try {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', {
      headers: { 'x-goog-api-key': apiKey },
      signal: AbortSignal.timeout(3_000),
    })
    if (!response.ok) return discoveredModels
    const payload = await response.json().catch(() => null)
    const models = Array.isArray(payload?.models) ? payload.models : []
    const skip = /(image|tts|audio|live|embed|vision|learnlm|gemma|aqa|robotics|computer|thinking|exp|preview|native)/i
    const names = models
      .filter(
        (m: { supportedGenerationMethods?: string[] }) =>
          Array.isArray(m?.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'),
      )
      .map((m: { name: string }) => String(m.name).replace(/^models\//, ''))
      .filter((name: string) => name.startsWith('gemini-') && name.includes('flash') && !skip.test(name))
    const version = (name: string) => Number(name.match(/gemini-(\d+(?:\.\d+)?)/)?.[1] ?? 0)
    const tier = (name: string) => (name.includes('flash-lite') ? 1 : name.includes('flash') ? 0 : 2)
    names.sort((a: string, b: string) => tier(a) - tier(b) || version(b) - version(a))
    discoveredModels = names.slice(0, 8)
  } catch {
    // keep the previous list
  }
  return discoveredModels
}

function retryDelayMs(payload: unknown): number | null {
  const details = (payload as { error?: { details?: Array<{ retryDelay?: string }> } })?.error?.details
  const delay = Array.isArray(details) ? details.find((d) => d?.retryDelay)?.retryDelay : undefined
  const seconds = delay ? Number.parseFloat(delay) : NaN
  return Number.isFinite(seconds) ? seconds * 1000 : null
}

class GeminiCallError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly retryAfterMs: number | null,
  ) {
    super(message)
  }
}

function geminiKey(): string {
  const key = Deno.env.get('GEMINI_API_KEY')?.trim() || ''
  return key && key !== 'your_gemini_api_key_here' ? key : ''
}

function claudeKey(): string {
  const key = (Deno.env.get('ANTHROPIC_API_KEY') || Deno.env.get('CLAUDE_API_KEY'))?.trim() || ''
  return key && key !== 'your_anthropic_api_key_here' ? key : ''
}

export function aiProvider(): 'gemini' | 'claude' | null {
  const preferred = Deno.env.get('AI_PROVIDER')?.trim().toLowerCase()
  if (preferred === 'claude' && claudeKey()) return 'claude'
  if (preferred === 'gemini' && geminiKey()) return 'gemini'
  if (geminiKey()) return 'gemini'
  if (claudeKey()) return 'claude'
  return null
}

export interface AiImage {
  base64: string
  mimeType: string
}

export interface AiRequest {
  system: string
  prompt: string
  schema: JsonSchema
  image?: AiImage | null
  /** Short answers (chat): fast models first, a tighter time budget. */
  fast?: boolean
}

async function geminiJson(req: AiRequest): Promise<{ data: unknown; modelUsed: string }> {
  const apiKey = geminiKey()
  const timeoutMs = req.fast ? 12_000 : 18_000
  const deadline = Date.now() + (req.fast ? 24_000 : 26_000)
  const preferred = req.fast ? [GEMINI_FAST_MODEL, GEMINI_PRIMARY_MODEL] : [GEMINI_PRIMARY_MODEL, GEMINI_FALLBACK_MODEL]
  const discovered = await discoverGeminiModels(apiKey)
  const chain = Array.from(
    new Set([lastGoodModel, ...preferred, ...discovered, ...GEMINI_STABLE_FALLBACKS].filter((m): m is string => Boolean(m))),
  )
  const candidates = [...chain.filter((m) => !isBenched(m)), ...chain.filter((m) => isBenched(m))]
  const parts: Array<{ text: string } | { inline_data: { mime_type: string; data: string } }> = [{ text: req.prompt }]
  if (req.image) parts.push({ inline_data: { mime_type: req.image.mimeType, data: req.image.base64 } })
  const responseSchema = toGeminiSchema(req.schema)

  const callModel = async (model: string, callTimeout: number) => {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        signal: AbortSignal.timeout(callTimeout),
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: req.system }] },
          contents: [{ role: 'user', parts }],
          generationConfig: { responseMimeType: 'application/json', responseSchema, temperature: 0.45 },
        }),
      },
    )
    const payload = await response.json().catch(() => null)
    if (!response.ok) {
      const errStatus = String(payload?.error?.status || response.status)
      const errMsg = String(payload?.error?.message || `HTTP ${response.status}`)
      throw new GeminiCallError(`${response.status} ${errStatus}: ${errMsg}`, response.status, retryDelayMs(payload))
    }
    const candidateParts = payload?.candidates?.[0]?.content?.parts
    const text = Array.isArray(candidateParts) ? candidateParts.map((p: { text?: string }) => p?.text || '').join('') : ''
    if (!text) throw new Error('empty response')
    return { data: JSON.parse(text) as unknown, modelUsed: model }
  }

  const failures: string[] = []
  for (const model of candidates) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const remaining = deadline - Date.now()
      if (remaining < 1_500) break
      try {
        const result = await callModel(model, Math.min(timeoutMs, remaining))
        lastGoodModel = model
        benchedUntil.delete(model)
        return result
      } catch (err: unknown) {
        const e = err instanceof Error ? err : new Error(String(err))
        const timedOut = e.name === 'TimeoutError' || e.name === 'AbortError'
        const status = e instanceof GeminiCallError ? e.status : 0
        failures.push(`${model}: ${(timedOut ? 'timed out' : e.message).slice(0, 160)}`)
        if (status === 429) {
          bench(model, (e as GeminiCallError).retryAfterMs ?? BENCH_QUOTA_MS)
          break
        }
        if (status === 404 || status === 403 || (status === 400 && /not (found|supported)/i.test(e.message))) {
          bench(model, BENCH_MISSING_MS)
          break
        }
        const busy = timedOut || status === 503 || status === 500 || /high demand|overloaded/i.test(e.message)
        if (busy && attempt === 0 && deadline - Date.now() > 4_000) {
          await new Promise((resolve) => setTimeout(resolve, 600))
          continue
        }
        if (busy) bench(model, BENCH_BUSY_MS)
        break
      }
    }
    if (deadline - Date.now() < 1_500) break
  }
  throw new Error(failures.length ? failures.join(' | ') : 'no Gemini model answered')
}

async function claudeJson(req: AiRequest): Promise<{ data: unknown; modelUsed: string }> {
  const content: Array<
    { type: 'text'; text: string } | { type: 'image'; source: { type: 'base64'; media_type: string; data: string } }
  > = [{ type: 'text', text: req.prompt }]
  if (req.image) {
    content.push({ type: 'image', source: { type: 'base64', media_type: req.image.mimeType, data: req.image.base64 } })
  }
  let lastError: Error | null = null
  for (const model of CLAUDE_MODELS) {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal: AbortSignal.timeout(req.fast ? 20_000 : 28_000),
      headers: { 'content-type': 'application/json', 'x-api-key': claudeKey(), 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        system: req.system,
        messages: [{ role: 'user', content }],
        output_config: { format: { type: 'json_schema', schema: req.schema } },
      }),
    })
    const payload = await response.json().catch(() => null)
    if (!response.ok) {
      const errType = String(payload?.error?.type || '')
      lastError = new Error(`${errType || response.status}: ${String(payload?.error?.message || `HTTP ${response.status}`)}`)
      if ([404, 503, 529].includes(response.status) || errType === 'not_found_error' || errType === 'overloaded_error') continue
      throw lastError
    }
    const blocks = Array.isArray(payload?.content) ? payload.content : []
    const text = blocks
      .filter((b: { type?: string; text?: string }) => b.type === 'text' && typeof b.text === 'string')
      .map((b: { text?: string }) => b.text || '')
      .join('')
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
    if (!text) throw new Error('empty response')
    return { data: JSON.parse(text) as unknown, modelUsed: model }
  }
  throw lastError ?? new Error('no Claude model answered')
}

/** The AI's JSON, or null when no provider is set or every model failed (callers fall back). */
export async function generateJson(req: AiRequest): Promise<{ data: unknown; modelUsed: string } | null> {
  const provider = aiProvider()
  if (!provider) return null
  try {
    return provider === 'claude' ? await claudeJson(req) : await geminiJson(req)
  } catch (err) {
    console.warn('[igno-workday] AI unavailable, using the fallback text:', err instanceof Error ? err.message : err)
    return null
  }
}

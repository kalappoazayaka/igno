import type { Schema } from '@google/genai'
import type {
  AttachedImage,
  ChatMessage,
  CompetencyLevel,
  CompetencyScores,
  DecisionOption,
  IgniumReport,
  LeadReview,
  ProcessLogEntry,
  TaskDraft,
  TaskScenario,
  TrackCategory,
} from '@/workstation/types/simulation'

export type ApiMode = 'server' | 'supabase' | 'static-byok'
export type AiProvider = 'gemini' | 'claude'

const SUPABASE_FUNCTION_URL = (import.meta.env.VITE_SUPABASE_FUNCTION_URL || '').trim().replace(/\/+$/, '')
const SUPABASE_PUBLISHABLE_KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim()

const BROWSER_PROVIDER_STORAGE = 'igno_browser_ai_provider_v1'
const BROWSER_GEMINI_KEY_STORAGE = 'igno_browser_gemini_key_v1'
const BROWSER_CLAUDE_KEY_STORAGE = 'igno_browser_claude_key_v1'

const GEMINI_PRIMARY_MODEL = 'gemini-4-hydrogen'
const GEMINI_FALLBACK_MODEL = 'gemini-3.5-flash-lite'
const CLAUDE_MODELS = [
  'claude-sonnet-5-5',
  'claude-haiku-5-5',
  'claude-sonnet-4-6',
  'claude-haiku-4-5-20251001',
]

const isInitialLocalHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')

let detectedMode: ApiMode = !isInitialLocalHost && SUPABASE_FUNCTION_URL ? 'supabase' : 'server'

export class ApiClientError extends Error {
  code: string
  detail?: string

  constructor(message: string, code = 'API_ERROR', detail?: string) {
    super(message)
    this.name = 'ApiClientError'
    this.code = code
    this.detail = detail
  }
}

export function detectProviderFromKey(key: string): AiProvider | null {
  const trimmed = key.trim()
  if (trimmed.startsWith('sk-ant-')) return 'claude'
  if (trimmed.startsWith('AIza') || trimmed.startsWith('AQ.')) return 'gemini'
  return null
}

export function getBrowserApiKey(provider?: AiProvider): string {
  try {
    const target = provider ?? getBrowserAiProvider()
    const storageKey = target === 'claude' ? BROWSER_CLAUDE_KEY_STORAGE : BROWSER_GEMINI_KEY_STORAGE
    return window.localStorage.getItem(storageKey)?.trim() || ''
  } catch {
    return ''
  }
}

export function getBrowserAiProvider(): AiProvider {
  try {
    const saved = window.localStorage.getItem(BROWSER_PROVIDER_STORAGE)
    if (saved === 'claude' || saved === 'gemini') return saved
    const hasClaude = Boolean(window.localStorage.getItem(BROWSER_CLAUDE_KEY_STORAGE)?.trim())
    const hasGemini = Boolean(window.localStorage.getItem(BROWSER_GEMINI_KEY_STORAGE)?.trim())
    if (hasClaude && !hasGemini) return 'claude'
  } catch {
    // Ignore storage read errors
  }
  return 'gemini'
}

export function setBrowserAiProvider(provider: AiProvider): void {
  try {
    window.localStorage.setItem(BROWSER_PROVIDER_STORAGE, provider)
  } catch {
    // Ignore storage quota errors
  }
}

export function setBrowserApiKey(provider: AiProvider, key: string): void {
  try {
    const storageKey = provider === 'claude' ? BROWSER_CLAUDE_KEY_STORAGE : BROWSER_GEMINI_KEY_STORAGE
    const trimmed = key.trim()
    if (trimmed) {
      window.localStorage.setItem(storageKey, trimmed)
    } else {
      window.localStorage.removeItem(storageKey)
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function clearBrowserApiKey(provider: AiProvider): void {
  try {
    const storageKey = provider === 'claude' ? BROWSER_CLAUDE_KEY_STORAGE : BROWSER_GEMINI_KEY_STORAGE
    window.localStorage.removeItem(storageKey)
  } catch {
    // Ignore
  }
}

function getSupabaseHeaders(): Record<string, string> {
  return SUPABASE_PUBLISHABLE_KEY ? { apikey: SUPABASE_PUBLISHABLE_KEY } : {}
}

async function postJson<T>(
  url: string,
  body: unknown,
  extraHeaders?: Record<string, string>,
  networkErrorMessage = 'API 서버(localhost:3001)에 연결할 수 없습니다. 백엔드 서버가 실행 중인지 확인한 뒤 다시 시도해 주세요.',
  timeoutMs = 35_000,
): Promise<T> {
  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs)
  let response: Response
  try {
    response = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(extraHeaders ?? {}),
      },
      body: JSON.stringify(body),
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiClientError(
        'AI 팀장 응답이 지연되고 있습니다. 잠시 후 다시 시도해 주세요.',
        'REQUEST_TIMEOUT',
      )
    }
    throw new ApiClientError(networkErrorMessage, 'NETWORK_ERROR')
  } finally {
    window.clearTimeout(timeoutId)
  }

  const contentType = response.headers.get('content-type') || ''
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : null
  if (!response.ok) {
    const err = payload?.error
    throw new ApiClientError(
      err?.message || `요청 처리 중 오류가 발생했습니다. (HTTP ${response.status})`,
      err?.code || `HTTP_${response.status}`,
      err?.detail,
    )
  }
  if (payload === null) {
    throw new ApiClientError(
      'AI 응답 서버 형식이 올바르지 않습니다. 잠시 후 다시 시도해 주세요.',
      'INVALID_RESPONSE',
    )
  }

  return payload as T
}

export async function checkServerHealth(): Promise<{
  ok: boolean
  mode: ApiMode
  provider: AiProvider
  geminiConfigured: boolean
  claudeConfigured: boolean
  aiConfigured: boolean
  primaryModel: string
}> {
  const isLocalHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')

  if (isLocalHost || !SUPABASE_FUNCTION_URL) {
    try {
      const response = await fetch('/api/health')
      const contentType = response.headers.get('content-type') || ''
      if (response.ok && contentType.includes('application/json')) {
        const data = (await response.json()) as {
          ok?: boolean
          provider?: AiProvider
          geminiConfigured?: boolean
          claudeConfigured?: boolean
          aiConfigured?: boolean
          primaryModel?: string
        }
        if (data?.ok) {
          detectedMode = 'server'
          const provider: AiProvider = data.provider === 'claude' ? 'claude' : 'gemini'
          const geminiConfigured = Boolean(data.geminiConfigured)
          const claudeConfigured = Boolean(data.claudeConfigured)
          return {
            ok: true,
            mode: 'server',
            provider,
            geminiConfigured,
            claudeConfigured,
            aiConfigured: Boolean(data.aiConfigured ?? (geminiConfigured || claudeConfigured)),
            primaryModel: data.primaryModel || GEMINI_PRIMARY_MODEL,
          }
        }
      }
    } catch {
      // Fall through to Supabase or static BYOK mode
    }
  }

  if (SUPABASE_FUNCTION_URL) {
    try {
      const response = await fetch(`${SUPABASE_FUNCTION_URL}/health`, {
        headers: getSupabaseHeaders(),
      })
      const contentType = response.headers.get('content-type') || ''
      if (response.ok && contentType.includes('application/json')) {
        const data = (await response.json()) as {
          ok?: boolean
          provider?: AiProvider
          geminiConfigured?: boolean
          claudeConfigured?: boolean
          aiConfigured?: boolean
          primaryModel?: string
        }
        if (data?.ok) {
          detectedMode = 'supabase'
          const provider: AiProvider = data.provider === 'claude' ? 'claude' : 'gemini'
          const geminiConfigured = Boolean(data.geminiConfigured)
          const claudeConfigured = Boolean(data.claudeConfigured)
          return {
            ok: true,
            mode: 'supabase',
            provider,
            geminiConfigured,
            claudeConfigured,
            aiConfigured: Boolean(data.aiConfigured ?? (geminiConfigured || claudeConfigured)),
            primaryModel: data.primaryModel || GEMINI_PRIMARY_MODEL,
          }
        }
      }
    } catch {
      // Fall through to static BYOK mode when Supabase Edge Function is unreachable
    }
  }

  detectedMode = 'static-byok'
  const provider = getBrowserAiProvider()
  const geminiConfigured = Boolean(getBrowserApiKey('gemini'))
  const claudeConfigured = Boolean(getBrowserApiKey('claude'))
  return {
    ok: true,
    mode: 'static-byok',
    provider,
    geminiConfigured,
    claudeConfigured,
    aiConfigured: provider === 'claude' ? claudeConfigured : geminiConfigured,
    primaryModel: provider === 'claude' ? CLAUDE_MODELS[0] : GEMINI_PRIMARY_MODEL,
  }
}

async function callBrowserGeminiJson<T>(
  promptText: string,
  systemInstruction: string,
  buildGeminiSchema: (TypeEnum: typeof import('@google/genai').Type) => Schema,
  attachedImage?: AttachedImage | null,
): Promise<{ data: T; modelUsed: string }> {
  const apiKey = getBrowserApiKey('gemini')
  if (!apiKey) {
    throw new ApiClientError(
      'GitHub Pages 정적 배포 환경에서는 상단의 "API 키 설정"에서 Gemini 또는 Claude API 키를 입력해야 AI 팀장 기능을 사용할 수 있습니다.',
      'BYOK_KEY_REQUIRED',
    )
  }

  const { GoogleGenAI, Type } = await import('@google/genai')
  const ai = new GoogleGenAI({ apiKey })
  const responseSchema = buildGeminiSchema(Type)

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [{ text: promptText }]
  if (attachedImage?.base64 && attachedImage?.mimeType) {
    parts.push({ inlineData: { mimeType: attachedImage.mimeType, data: attachedImage.base64 } })
  }

  const callModel = async (model: string) => {
    const response = await ai.models.generateContent({
      model,
      contents: [{ role: 'user', parts }],
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema,
        temperature: 0.45,
      },
    })
    const text = response.text
    if (!text) {
      throw new Error('AI 팀장 응답 본문이 비어 있습니다.')
    }
    return { data: JSON.parse(text) as T, modelUsed: model }
  }

  try {
    return await callModel(GEMINI_PRIMARY_MODEL)
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err)
    const lower = message.toLowerCase()
    const shouldFallback =
      message.includes('400') ||
      message.includes('403') ||
      message.includes('404') ||
      message.includes('503') ||
      lower.includes('not found') ||
      lower.includes('not supported') ||
      lower.includes('unavailable') ||
      lower.includes('high demand') ||
      lower.includes('overloaded') ||
      lower.includes('invalid') ||
      lower.includes('permission')

    if (shouldFallback) {
      return await callModel(GEMINI_FALLBACK_MODEL)
    }
    throw err
  }
}

async function callBrowserClaudeJson<T>(
  promptText: string,
  systemInstruction: string,
  jsonSchema: Record<string, unknown>,
  attachedImage?: AttachedImage | null,
): Promise<{ data: T; modelUsed: string }> {
  const apiKey = getBrowserApiKey('claude')
  if (!apiKey) {
    throw new ApiClientError(
      'GitHub Pages 정적 배포 환경에서는 상단의 "API 키 설정"에서 Claude 또는 Gemini API 키를 입력해야 AI 팀장 기능을 사용할 수 있습니다.',
      'BYOK_KEY_REQUIRED',
    )
  }

  const contentBlocks: Array<
    | { type: 'text'; text: string }
    | { type: 'image'; source: { type: 'base64'; media_type: string; data: string } }
  > = [{ type: 'text', text: promptText }]

  if (attachedImage?.base64 && attachedImage?.mimeType) {
    contentBlocks.push({
      type: 'image',
      source: {
        type: 'base64',
        media_type: attachedImage.mimeType,
        data: attachedImage.base64,
      },
    })
  }

  let lastError: Error | null = null

  for (const model of CLAUDE_MODELS) {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model,
        max_tokens: 8192,
        system: systemInstruction,
        messages: [{ role: 'user', content: contentBlocks }],
        output_config: {
          format: {
            type: 'json_schema',
            schema: jsonSchema,
          },
        },
      }),
    })

    const payload = await response.json().catch(() => null)
    if (!response.ok) {
      const errType = String(payload?.error?.type || '')
      const errMsg = String(payload?.error?.message || `HTTP ${response.status}`)
      lastError = new Error(`${errType || response.status}: ${errMsg}`)

      const shouldTryNextModel =
        response.status === 404 ||
        response.status === 503 ||
        response.status === 529 ||
        errType === 'not_found_error' ||
        errType === 'overloaded_error'

      if (shouldTryNextModel) {
        continue
      }
      throw lastError
    }

    if (payload?.stop_reason === 'max_tokens') {
      throw new Error('Claude AI 팀장 응답이 길어져 중간에 끊겼습니다. 잠시 후 다시 시도해 주세요.')
    }

    const blocks = Array.isArray(payload?.content) ? payload.content : []
    const text = blocks
      .filter((b: { type?: string; text?: string }) => b.type === 'text' && typeof b.text === 'string')
      .map((b: { text?: string }) => b.text || '')
      .join('')
      .trim()
    if (!text) {
      throw new Error('Claude AI 팀장 응답에서 구조화된 JSON 결과를 찾지 못했습니다.')
    }
    const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim()
    try {
      return { data: JSON.parse(cleaned) as T, modelUsed: model }
    } catch {
      throw new Error('Claude AI 팀장 응답을 JSON으로 해석하는 중 오류가 발생했습니다. 다시 시도해 주세요.')
    }
  }

  throw lastError ?? new Error('사용 가능한 Claude 모델 응답을 받지 못했습니다.')
}

async function runBrowserAiJson<T>(params: {
  promptText: string
  systemInstruction: string
  jsonSchema: Record<string, unknown>
  buildGeminiSchema: (TypeEnum: typeof import('@google/genai').Type) => Schema
  attachedImage?: AttachedImage | null
}): Promise<{ data: T; modelUsed: string }> {
  const provider = getBrowserAiProvider()
  if (provider === 'claude') {
    return callBrowserClaudeJson<T>(
      params.promptText,
      params.systemInstruction,
      params.jsonSchema,
      params.attachedImage,
    )
  }
  return callBrowserGeminiJson<T>(
    params.promptText,
    params.systemInstruction,
    params.buildGeminiSchema,
    params.attachedImage,
  )
}

export async function requestTaskReview(params: {
  candidateName: string
  trackTitle: string
  trackCategory?: TrackCategory
  leadName: string
  leadTitle: string
  task: TaskScenario
  attempt: number
  selectedOptions: DecisionOption[]
  checkedConstraints: string[]
  rationale: string
  deliverableNotes: string
  previousReview?: LeadReview
  attachedImage?: AttachedImage | null
  salesEvalSummary?: string
  competencyLevel?: CompetencyLevel
  levelTitle?: string
  levelChallenge?: string | null
}): Promise<LeadReview> {
  if (detectedMode === 'server') {
    const res = await postJson<{ review: LeadReview }>('/api/review-task', params, undefined, undefined, 45_000)
    return res.review
  }

  if (detectedMode === 'supabase') {
    const res = await postJson<{ review: LeadReview }>(
      `${SUPABASE_FUNCTION_URL}/review-task`,
      params,
      getSupabaseHeaders(),
      'Supabase AI 서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.',
      45_000,
    )
    return res.review
  }

  try {
    const {
      candidateName,
      trackTitle,
      trackCategory = 'design',
      leadName,
      leadTitle,
      task,
      attempt,
      selectedOptions,
      checkedConstraints,
      rationale,
      deliverableNotes,
      previousReview,
      attachedImage,
      salesEvalSummary = '',
      competencyLevel = 1,
      levelTitle = 'LV.1 인턴',
      levelChallenge = null,
    } = params

    const levelDirective =
      competencyLevel === 4
        ? '임원·리더급 최상위 엄격 심사: [추가 레벨 미션] 요구사항(리스크 플랜 B·반박 대응·정밀 수치)까지 빈틈없이 충족할 때만 PASS를 부여하고, 조금이라도 추상적이거나 추가 미션이 빠지면 REVISE를 내리세요.'
        : competencyLevel === 3
          ? '현업 실무자 심화 기준: [추가 레벨 미션] 반영 여부와 강화된 정량 기준(마진 27%↑/ROI ±1.0%p)을 엄격히 확인하고, 심화 미션이 누락되거나 논리가 허술하면 REVISE를 부여하세요.'
          : competencyLevel === 2
            ? '신입 사원 표준 기준: 핵심 제약 조건과 정량 수치가 맞는지 꼼꼼히 점검해 기준에 못 미치면 보완 지시(REVISE)를 주세요.'
            : '입문 인턴 멘토 코칭 기준: 기본 방향과 핵심 제약이 맞고 성실히 작성했다면 사소한 표현이 부족해도 PASS를 주되, 실무 팁 위주로 따뜻하게 보완점을 짚어 주세요.'

    const systemInstruction =
      trackCategory === 'sales'
        ? `당신은 한국 B2B/리테일 영업 현업의 시니어 팀장(${leadName}, ${leadTitle})입니다.
지원자 "${candidateName}"(${levelTitle})가 "${trackTitle}" 모의근무 중 제출한 영업 분석·견적·협상 보고서를 평가합니다.

평가 원칙:
1. 모든 응답은 자연스럽고 정제된 한국어 실무 어조(존댓말, 군더더기 없는 영업 리더 화법)로 작성합니다.
2. [지원자 레벨 기준 — ${levelTitle}] ${levelDirective}
3. 더티 데이터(결측 NaN·단위 혼재·중복·음수 반품) 정제 정확도, BANT/이탈·적자 거래처 선별 여부, 목표 마진율 또는 순 판촉 ROI 준수 여부, 돌발 협상·클레임 Trade-off 논리를 꼼꼼히 평가합니다.
4. 시트/견적 캡처 이미지가 첨부되지 않았다면 visualCritique는 빈 문자열("")로 두고, visualCraft 점수 필드에는 "수익성·마진율/ROI 정량 기준 준수 점수(0~100)"를 산정해 넣으세요.
5. 판정 기준:
   - [자동 정량 검증 결과]에서 마진/ROI FAIL이거나 타깃 선별 정확도가 낮고, [추가 레벨 미션]이나 대안 서술이 부족하면 반드시 "REVISE"를 부여하고 구체적으로 보완 지시를 내리세요.
   - 정량 기준, 추가 레벨 미션, 실행 가능한 협상 논리가 모두 탄탄하면 "PASS"를 부여하세요.
6. 점수는 55~96 범위에서 근거 있게 부여하세요.
7. 각 필드는 핵심만 간결하게 작성하세요: headline 40자 이내, summary 2~3문장, strengths·improvements 각 2~3개(항목당 1~2문장), visualCritique 2~3문장(미첨부 시 ""), nextAction 1문장.`
        : `당신은 한국 IT·브랜드·커머스 디자인 현업의 시니어 리더(${leadName}, ${leadTitle})입니다.
지원자 "${candidateName}"(${levelTitle})가 "${trackTitle}" 모의근무 중 제출한 과제를 평가합니다.

평가 원칙 (실무 프로세스 루브릭: 비시각적 논리·협업·위생 비중 50%+):
1. 모든 응답은 자연스럽고 정제된 한국어 실무 어조(존댓말, 군더더기 없는 팀장 화법)로 작성합니다.
2. [지원자 레벨 기준 — ${levelTitle}] ${levelDirective}
3. 비주얼 감상평보다 실무 판단 근거를 우선 평가하세요:
   - 브리프·리서치 단계: 의도적으로 누락된 조건(규격·고지·기술제약)을 BLUF 원칙으로 역질문했는지, 레퍼런스별 [차용할 요소]/[배제할 요소] 근거와 타깃·비즈니스 논리가 있는지 확인합니다.
   - 시안 공유 단계: A/B 비교 및 디자이너 추천안·3줄 근거·피드백 마감 제시 여부와, 짧은 더미 대신 실제 2줄 이상 한글 카피·예외 여백을 검증했는지 확인합니다.
   - 크리틱·돌발 변수 단계: "임팩트/심심함" 같은 추상 피드백을 구체적 디자인 변수로 역질문했는지, 이해관계자 충돌을 수용(Accept)·절충(Compromise)·설득(Pushback) Decision Log와 제3의 중재안으로 풀었는지 평가합니다(책임 회피 시 감점).
   - 핸드오프·보고 단계: UX·UI(Dev Mode·토큰·SVG/WebP·예외 4종), BX·브랜드(CMYK/별색·도련 3mm·Create Outlines·이미지 임베드·K100 분리·PDF/X-4), 콘텐츠(5종 매체 안전여백·WebP/JPG 경량화·CTR 카피) 규격과 사내 네이밍(YYYYMMDD_코드_산출물_규격_v버전), Figma 5페이지(01. Ready for Dev 확정본만 / 04. Archive 보존, Delete 금지), EOD·Trade-off 중심 KPT 회고 여부를 점검합니다(최종·FINAL·미정리 Frame 언급 시 반려 지시).
4. 시안 이미지가 첨부된 경우, 실제 이미지 속 정보 위계, 여백, 대비(WCAG), 타이포그래피, 매체/인쇄 적합성을 구체적으로 비평해 visualCritique에 작성하세요. 이미지가 없다면 visualCritique는 빈 문자열("")로 두고, 텍스트 기반 시각·규격 설계 논리에 맞춰 visualCraft 점수를 현실적으로 산정합니다.
5. 판정 기준:
   - 서술이 지나치게 짧거나, 누락 조건 역질문·A/B 추천 근거·수용/절충/설득 중재·표준 핸드오프·[추가 레벨 미션] 중 핵심 제약조건을 빠뜨렸으면 반드시 "REVISE"를 부여하고 무엇을 고쳐서 재제출해야 하는지 구체적으로 지시하세요.
   - 실무 논리·이해관계자 조율·규격 위생·추가 레벨 미션이 모두 탄탄하면 "PASS"를 부여하세요.
6. 점수는 과장하지 말고 55~96 범위에서 근거 있게 부여하세요.
7. 각 필드는 실무 리뷰처럼 핵심만 간결하게 작성하세요: headline 40자 이내, summary 2~3문장, strengths·improvements 각 2~3개(항목당 1~2문장), visualCritique 2~3문장, nextAction 1문장.`

    const promptText = [
      `[과제 정보]`,
      `- 지원자 직급/난이도: ${levelTitle}`,
      `- 시각/단계: ${task.timeSlot} · ${task.shortLabel}`,
      `- 제목: ${task.subject}`,
      `- 핵심 브리프: ${task.summary}`,
      `- 제약조건 목록: ${(task.constraints || []).join(' / ')}`,
      levelChallenge ? `- [추가 레벨 미션] ${levelChallenge}` : '',
      `- 제출 차수: ${attempt}차 제출`,
      ``,
      `[지원자 제출 내용]`,
      `- 선택한 실무 의사결정: ${selectedOptions.map((o) => `[${o.code}] ${o.title}`).join(', ') || '미선택'}`,
      `- 자가 점검 완료 항목: ${checkedConstraints.length}/${task.constraints.length}개`,
      salesEvalSummary ? `- [자동 정량 검증 결과] ${salesEvalSummary}` : '',
      `- 핵심 근거 및 실행 전략:`,
      rationale,
      ``,
      `- 실무 산출물 / 메모:`,
      deliverableNotes || '(별도 메모 없음)',
      ``,
      attachedImage
        ? `- 첨부 이미지 포함됨: ${attachedImage.fileName} (${attachedImage.width}x${attachedImage.height})`
        : `- 첨부 이미지: 미첨부 (정량 지표 및 텍스트 논리 중심으로 평가)`,
      previousReview
        ? `\n[이전 차수(${attempt - 1}차) 팀장 피드백 요약]\n- 이전 판정: ${previousReview.verdict}\n- 이전 보완 지시: ${previousReview.improvements.join(' / ')}\n지원자가 위 보완 지시를 이번 재제출에서 얼마나 구체적으로 해결했는지 반드시 비교 평가하세요.`
        : '',
    ]
      .filter(Boolean)
      .join('\n')

    const { data, modelUsed } = await runBrowserAiJson<Omit<LeadReview, 'modelUsed' | 'reviewedAt'>>({
      promptText,
      systemInstruction,
      jsonSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          verdict: { type: 'string', enum: ['PASS', 'REVISE'] },
          headline: { type: 'string' },
          summary: { type: 'string' },
          strengths: { type: 'array', items: { type: 'string' } },
          improvements: { type: 'array', items: { type: 'string' } },
          visualCritique: { type: 'string' },
          nextAction: { type: 'string' },
          scores: {
            type: 'object',
            additionalProperties: false,
            properties: {
              problemDefinition: { type: 'integer' },
              visualCraft: { type: 'integer' },
              designRationale: { type: 'integer' },
              communication: { type: 'integer' },
            },
            required: ['problemDefinition', 'visualCraft', 'designRationale', 'communication'],
          },
        },
        required: ['verdict', 'headline', 'summary', 'strengths', 'improvements', 'visualCritique', 'nextAction', 'scores'],
      },
      buildGeminiSchema: (Type) => ({
        type: Type.OBJECT,
        properties: {
          verdict: { type: Type.STRING, enum: ['PASS', 'REVISE'] },
          headline: { type: Type.STRING },
          summary: { type: Type.STRING },
          strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
          visualCritique: { type: Type.STRING },
          nextAction: { type: Type.STRING },
          scores: {
            type: Type.OBJECT,
            properties: {
              problemDefinition: { type: Type.INTEGER },
              visualCraft: { type: Type.INTEGER },
              designRationale: { type: Type.INTEGER },
              communication: { type: Type.INTEGER },
            },
            required: ['problemDefinition', 'visualCraft', 'designRationale', 'communication'],
          },
        },
        required: ['verdict', 'headline', 'summary', 'strengths', 'improvements', 'visualCritique', 'nextAction', 'scores'],
      }),
      attachedImage,
    })

    return {
      ...data,
      modelUsed,
      reviewedAt: new Date().toISOString(),
    }
  } catch (err) {
    if (err instanceof ApiClientError) throw err
    throw new ApiClientError(
      'AI 팀장 리뷰를 받아오는 중 오류가 발생했습니다. 브라우저에 입력한 API 키가 유효한지 확인한 뒤 다시 시도해 주세요.',
      'AI_REVIEW_FAILED',
      err instanceof Error ? err.message : String(err),
    )
  }
}

/**
 * The lead's answer when the AI cannot reply (model overloaded, network down, no key):
 * built from the task's own brief, so the question still gets a useful, grounded answer.
 * The constraints closest to the question (shared two-character chunks) come first.
 */
export function offlineLeadReply(params: {
  candidateName: string
  trackCategory?: TrackCategory
  task: TaskScenario
  question: string
}): { reply: string; taggedHint: string; modelUsed: string } {
  const { candidateName, trackCategory = 'design', task, question } = params
  const chunks = (text: string) => {
    const t = text.replace(/\s+/g, '')
    const set = new Set<string>()
    for (let i = 0; i < t.length - 1; i++) set.add(t.slice(i, i + 2))
    return set
  }
  const asked = chunks(question)
  const ranked = (task.constraints || [])
    .map((c, i) => {
      let score = 0
      chunks(c).forEach((k) => {
        if (asked.has(k)) score++
      })
      return { c, i, score }
    })
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, 2)
    .map((r) => r.c)

  const focus = ranked.length
    ? `이번 과제에서 먼저 지켜야 할 건 ${ranked.map((c) => `"${c}"`).join(', ')}예요.`
    : `브리프의 요약(${task.summary})을 기준으로 판단해 주세요.`
  const close =
    trackCategory === 'sales'
      ? '결정한 이유는 마진·ROI 같은 숫자로 보여 주면 리뷰 때 바로 확인할게요.'
      : '왜 그렇게 정했는지 타깃과 제약 조건으로 설명해 주면 리뷰 때 바로 확인할게요.'

  return {
    reply: `${candidateName} 님, 지금 회의 중이라 짧게 남길게요. ${focus} ${close}`,
    taggedHint: ranked[0] ?? task.subject,
    modelUsed: 'offline-brief',
  }
}

/** Failures the user cannot fix by rephrasing: the lead answers from the brief instead. */
function isAiUnavailable(err: unknown): boolean {
  if (!(err instanceof ApiClientError)) return true
  return !['INVALID_QUESTION', 'INVALID_JSON', 'INVALID_PAYLOAD', 'ORIGIN_NOT_ALLOWED'].includes(err.code)
}

export async function requestLeadChat(params: {
  candidateName: string
  trackTitle: string
  trackCategory?: TrackCategory
  leadName: string
  leadTitle: string
  task: TaskScenario
  question: string
  history: ChatMessage[]
}): Promise<{ reply: string; taggedHint: string; modelUsed: string }> {
  try {
    return await requestLeadChatFromAi(params)
  } catch (err) {
    if (!isAiUnavailable(err)) throw err
    console.warn('[IGNO] AI lead unavailable; answering from the brief.', err)
    return offlineLeadReply(params)
  }
}

async function requestLeadChatFromAi(params: Parameters<typeof requestLeadChat>[0]): Promise<{
  reply: string
  taggedHint: string
  modelUsed: string
}> {
  if (detectedMode === 'server') {
    return postJson('/api/lead-chat', params, undefined, undefined, 30_000)
  }

  if (detectedMode === 'supabase') {
    return postJson(
      `${SUPABASE_FUNCTION_URL}/lead-chat`,
      params,
      getSupabaseHeaders(),
      'Supabase AI 서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.',
      30_000,
    )
  }

  try {
    const { candidateName, trackTitle, trackCategory = 'design', leadName, leadTitle, task, question, history } = params
    const systemInstruction =
      trackCategory === 'sales'
        ? `당신은 "${trackTitle}" 팀의 ${leadName} ${leadTitle}입니다.
신입 영업/영업관리 사원 "${candidateName}"이 슬랙으로 리드 정제, 마진/ROI, 고객 협상 제약 조건에 대해 질문했습니다.
정답을 통째로 떠먹여 주지 말고, 실제 영업 리더처럼 수익성 가드레일·고객사 맥락·협상 포인트를 현실적으로 답변하세요.
답변은 핵심 위주로 3~5문장 이내로 간결하게 작성하세요.`
        : `당신은 "${trackTitle}" 팀의 ${leadName} ${leadTitle}입니다.
신입 디자이너 "${candidateName}" 사원이 슬랙/사내 메신저로 브리프 누락 조건, 시안 A/B 방향, 유관부서 피드백 조율, 또는 최종 핸드오프·네이밍 규칙에 대해 질문했습니다.
정답을 통째로 떠먹여 주지 말고, 실제 현업 디자인 리더처럼 BLUF 기준, 타깃·비즈니스·기술 제약의 우선순위, 수용/절충/설득 기준, 규격 체크포인트를 명확하고 현실적으로 답변하세요.
답변은 핵심 위주로 3~5문장 이내로 간결하게 작성하세요.`

    const historyText = history
      .slice(-6)
      .map((m) => `${m.role === 'candidate' ? candidateName : leadName}: ${m.content}`)
      .join('\n')

    const promptText = [
      `[현재 진행 과제] ${task.timeSlot} · ${task.subject}`,
      `[과제 요약] ${task.summary}`,
      `[제약 조건] ${(task.constraints || []).join(' / ')}`,
      historyText ? `\n[이전 대화]\n${historyText}` : '',
      `\n[${candidateName} 사원의 질문]\n${question}`,
    ].join('\n')

    const { data, modelUsed } = await runBrowserAiJson<{ reply: string; taggedHint: string }>({
      promptText,
      systemInstruction,
      jsonSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          reply: { type: 'string' },
          taggedHint: { type: 'string' },
        },
        required: ['reply', 'taggedHint'],
      },
      buildGeminiSchema: (Type) => ({
        type: Type.OBJECT,
        properties: {
          reply: { type: Type.STRING },
          taggedHint: { type: Type.STRING },
        },
        required: ['reply', 'taggedHint'],
      }),
    })

    return {
      reply: data.reply,
      taggedHint: data.taggedHint,
      modelUsed,
    }
  } catch (err) {
    if (err instanceof ApiClientError) throw err
    throw new ApiClientError(
      '팀장 응답을 불러오지 못했습니다. 입력한 API 키를 확인한 뒤 다시 질문해 주세요.',
      'AI_CHAT_FAILED',
      err instanceof Error ? err.message : String(err),
    )
  }
}

export async function requestIgniumReport(params: {
  candidateName: string
  trackTitle: string
  trackCategory?: TrackCategory
  leadName: string
  leadTitle: string
  averageScores: CompetencyScores
  submissionsSummary: Array<{
    timeSlot: string
    taskTitle: string
    attempts: number
    verdict: string
    selectedDecisions: string[]
    rationaleExcerpt: string
    leadSummary: string
    hasImage: boolean
  }>
  processLogs: ProcessLogEntry[]
  clarificationCount: number
  revisionCount: number
  twistTimeLabel?: string
}): Promise<IgniumReport> {
  if (detectedMode === 'server') {
    const res = await postJson<{ report: IgniumReport }>('/api/generate-ignium', params, undefined, undefined, 45_000)
    return res.report
  }

  if (detectedMode === 'supabase') {
    const res = await postJson<{ report: IgniumReport }>(
      `${SUPABASE_FUNCTION_URL}/generate-ignium`,
      params,
      getSupabaseHeaders(),
      'Supabase AI 서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.',
      45_000,
    )
    return res.report
  }

  try {
    const {
      candidateName,
      trackTitle,
      trackCategory = 'design',
      leadName,
      leadTitle,
      averageScores,
      submissionsSummary,
      processLogs,
      clarificationCount,
      revisionCount,
      twistTimeLabel,
    } = params
    const twistLabel = twistTimeLabel || '예고 없는 시각'

    const systemInstruction =
      trackCategory === 'sales'
        ? `당신은 IGNO 플랫폼의 시니어 영업 리더(${leadName}, ${leadTitle})이자 IGNIUM 과정 검증 평가관입니다.
결과물 자체보다 "지원자가 하루 동안 더티 CRM/거래처 데이터를 어떤 논리로 정제하고, 25% 마진/ROI 기준을 지키며, ${twistLabel}에 발생한 돌발 할인·클레임 위기를 Trade-off로 조율했는지"의 과정 로그를 근거로 IGNIUM 공식 리포트를 작성하세요.
면접/자기소개서 어필 포인트(interviewTalkingPoints)는 반드시 실제 로그의 시각과 행동을 인용해 지원자가 즉시 면접 답변으로 활용할 수 있게 구체적으로 작성합니다.
각 항목은 핵심 근거 중심으로 간결하게 작성하세요(leadClosingNote 3~4문장, processHighlight·crisisAssessment 각 2문장, interviewTalkingPoints 3개 각 2~3문장, growthRecommendations 2개).`
        : `당신은 IGNO 플랫폼의 시니어 디자인 리더(${leadName}, ${leadTitle})이자 IGNIUM 과정 검증 평가관입니다.
결과물 자체보다 "지원자가 하루 동안 누락된 브리프를 BLUF 방식으로 역질문하고(Gate 1), [차용/배제] 근거와 A/B 추천 3줄 근거를 세우며(Gate 2), ${twistLabel}에 터진 유관부서 충돌과 추상 피드백을 수용·절충·설득 Decision Log로 조율해(Gate 3), 규격 핸드오프·표준 네이밍·Figma 5페이지 정리·Trade-off KPT 회고까지 완수했는지"의 과정 로그를 근거로 IGNIUM 공식 리포트를 작성하세요.
면접/자기소개서 어필 포인트(interviewTalkingPoints)는 반드시 실제 로그의 시각과 행동을 인용해 지원자가 즉시 면접 답변으로 활용할 수 있게 구체적으로 작성합니다.
각 항목은 핵심 근거 중심으로 간결하게 작성하세요(leadClosingNote 3~4문장, processHighlight·crisisAssessment 각 2문장, interviewTalkingPoints 3개 각 2~3문장, growthRecommendations 2개).`

    const promptText = [
      `[지원자] ${candidateName} · ${trackTitle}`,
      trackCategory === 'sales'
        ? `[4대 역량 평균] 데이터선별 ${averageScores.problemDefinition}, 수익성준수 ${averageScores.visualCraft}, 협상논리 ${averageScores.designRationale}, 실무소통 ${averageScores.communication}`
        : `[4대 역량 평균] 문제해석·논리 ${averageScores.problemDefinition}, 시각완성도·사용성 ${averageScores.visualCraft}, 핸드오프·파일위생 ${averageScores.designRationale}, 소통·돌발대응 ${averageScores.communication}`,
      `[근무 지표] 팀장 질의 ${clarificationCount}회, 수정 후 재제출 ${revisionCount}회`,
      ``,
      `[과제별 최종 제출 및 리뷰 요약]`,
      JSON.stringify(submissionsSummary, null, 2),
      ``,
      `[타임스탬프 과정 로그]`,
      processLogs.map((l) => `${l.virtualTime} [${l.stageLabel}] ${l.title} — ${l.detail}`).join('\n'),
    ].join('\n')

    const { data, modelUsed } = await runBrowserAiJson<
      Omit<IgniumReport, 'certificateId' | 'issuedAt' | 'twistTimeLabel' | 'modelUsed'>
    >({
      promptText,
      systemInstruction,
      jsonSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          overallGrade: { type: 'string', enum: ['S', 'A+', 'A', 'B+'] },
          leadClosingNote: { type: 'string' },
          processHighlight: { type: 'string' },
          crisisAssessment: { type: 'string' },
          interviewTalkingPoints: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                title: { type: 'string' },
                starSummary: { type: 'string' },
                evidenceTimestamp: { type: 'string' },
              },
              required: ['title', 'starSummary', 'evidenceTimestamp'],
            },
          },
          growthRecommendations: { type: 'array', items: { type: 'string' } },
        },
        required: [
          'overallGrade',
          'leadClosingNote',
          'processHighlight',
          'crisisAssessment',
          'interviewTalkingPoints',
          'growthRecommendations',
        ],
      },
      buildGeminiSchema: (Type) => ({
        type: Type.OBJECT,
        properties: {
          overallGrade: { type: Type.STRING, enum: ['S', 'A+', 'A', 'B+'] },
          leadClosingNote: { type: Type.STRING },
          processHighlight: { type: Type.STRING },
          crisisAssessment: { type: Type.STRING },
          interviewTalkingPoints: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                starSummary: { type: Type.STRING },
                evidenceTimestamp: { type: Type.STRING },
              },
              required: ['title', 'starSummary', 'evidenceTimestamp'],
            },
          },
          growthRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'overallGrade',
          'leadClosingNote',
          'processHighlight',
          'crisisAssessment',
          'interviewTalkingPoints',
          'growthRecommendations',
        ],
      }),
    })

    const randomCode = String(Math.floor(1000 + Math.random() * 9000))
    const certPrefix =
      trackTitle.includes('UI') || trackTitle.includes('UX')
        ? 'UX'
        : trackTitle.includes('브랜드') || trackTitle.includes('BX')
          ? 'BR'
          : trackTitle.includes('콘텐츠') || trackTitle.includes('커머스')
            ? 'CT'
            : trackTitle.includes('B2B')
              ? 'SB'
              : 'SR'
    return {
      ...data,
      certificateId: `IGNIUM-2026-${certPrefix}${randomCode}`,
      issuedAt: new Date().toISOString(),
      twistTimeLabel: twistLabel,
      modelUsed,
    }
  } catch (err) {
    if (err instanceof ApiClientError) throw err
    throw new ApiClientError(
      'IGNIUM 종합 리포트를 생성하는 중 오류가 발생했습니다. 브라우저에 입력한 API 키를 확인한 뒤 다시 시도해 주세요.',
      'AI_IGNIUM_FAILED',
      err instanceof Error ? err.message : String(err),
    )
  }
}

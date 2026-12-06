import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { GoogleGenAI, ThinkingLevel, Type, type Schema } from '@google/genai'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
const PORT = Number(process.env.PORT || 3001)
const GEMINI_PRIMARY_MODEL = process.env.GEMINI_MODEL || 'gemini-4-hydrogen'
const GEMINI_FALLBACK_MODEL = 'gemini-3.5-flash-lite'
const GEMINI_REVIEW_THINKING_LEVEL = ThinkingLevel.MEDIUM
const GEMINI_CHAT_THINKING_LEVEL = ThinkingLevel.LOW
const GEMINI_IGNIUM_THINKING_LEVEL = ThinkingLevel.MEDIUM
const CLAUDE_MODELS = [
  ...(process.env.CLAUDE_MODEL ? [process.env.CLAUDE_MODEL] : []),
  'claude-sonnet-5-5',
  'claude-haiku-5-5',
  'claude-sonnet-4-6',
  'claude-haiku-4-5-20251001',
]

type ServerAiProvider = 'gemini' | 'claude'

app.use(cors())
app.use(express.json({ limit: '12mb' }))

function getGeminiApiKey(): string {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || ''
  if (!apiKey || apiKey === 'your_gemini_api_key_here') return ''
  return apiKey
}

function getClaudeApiKey(): string {
  const apiKey = (process.env.ANTHROPIC_API_KEY || process.env.CLAUDE_API_KEY)?.trim() || ''
  if (!apiKey || apiKey === 'your_anthropic_api_key_here') return ''
  return apiKey
}

function getActiveServerProvider(): ServerAiProvider | null {
  const preferred = process.env.AI_PROVIDER?.trim().toLowerCase()
  const hasGemini = Boolean(getGeminiApiKey())
  const hasClaude = Boolean(getClaudeApiKey())

  if (preferred === 'claude' && hasClaude) return 'claude'
  if (preferred === 'gemini' && hasGemini) return 'gemini'
  if (hasGemini) return 'gemini'
  if (hasClaude) return 'claude'
  return null
}

async function generateGeminiStructuredJson<T>(
  apiKey: string,
  contents: Parameters<GoogleGenAI['models']['generateContent']>[0]['contents'],
  systemInstruction: string,
  responseSchema: Schema,
  thinkingLevel: ThinkingLevel,
  routeTag = 'unknown',
): Promise<{ data: T; modelUsed: string }> {
  const ai = new GoogleGenAI({ apiKey })

  const callModel = async (model: string) => {
    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema,
        thinkingConfig: {
          thinkingLevel,
        },
      },
    })
    const usage = response.usageMetadata
    if (usage) {
      console.info(
        `[IGNO API] usage route=${routeTag} provider=gemini model=${model} thinking=${thinkingLevel} in=${usage.promptTokenCount ?? 0} cached=${usage.cachedContentTokenCount ?? 0} out=${usage.candidatesTokenCount ?? 0} thoughts=${usage.thoughtsTokenCount ?? 0} total=${usage.totalTokenCount ?? 0}`,
      )
    }
    const text = response.text?.trim() || ''
    if (!text) {
      throw new Error('AI 팀장 응답 본문이 비어 있습니다.')
    }
    const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim()
    try {
      return { data: JSON.parse(cleaned) as T, modelUsed: model }
    } catch {
      throw new Error('Gemini AI 팀장 응답을 JSON으로 해석하는 중 오류가 발생했습니다. 다시 시도해 주세요.')
    }
  }

  try {
    return await callModel(GEMINI_PRIMARY_MODEL)
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err)
    const lower = message.toLowerCase()
    const isModelUnavailable =
      GEMINI_PRIMARY_MODEL !== GEMINI_FALLBACK_MODEL &&
      (message.includes('400') ||
        message.includes('403') ||
        message.includes('404') ||
        message.includes('503') ||
        lower.includes('not found') ||
        lower.includes('not supported') ||
        lower.includes('unavailable') ||
        lower.includes('high demand') ||
        lower.includes('overloaded') ||
        lower.includes('invalid') ||
        lower.includes('permission'))

    if (isModelUnavailable) {
      console.warn(
        `[IGNO API] Model "${GEMINI_PRIMARY_MODEL}" unavailable on current key; retrying with "${GEMINI_FALLBACK_MODEL}".`,
      )
      return await callModel(GEMINI_FALLBACK_MODEL)
    }
    throw err
  }
}

async function generateClaudeStructuredJson<T>(
  apiKey: string,
  promptText: string,
  systemInstruction: string,
  jsonSchema: Record<string, unknown>,
  attachedImage?: { base64?: string; mimeType?: string } | null,
  routeTag = 'unknown',
): Promise<{ data: T; modelUsed: string }> {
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
        console.warn(`[IGNO API] Claude model "${model}" unavailable; trying next fallback.`)
        continue
      }
      throw lastError
    }

    const usage = payload?.usage
    if (usage) {
      console.info(
        `[IGNO API] usage route=${routeTag} provider=claude model=${model} in=${usage.input_tokens ?? 0} cache_write=${usage.cache_creation_input_tokens ?? 0} cache_read=${usage.cache_read_input_tokens ?? 0} out=${usage.output_tokens ?? 0}`,
      )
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
      throw new Error('Claude AI 팀장 응답 본문이 비어 있습니다.')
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

function sendApiError(res: express.Response, status: number, code: string, message: string, detail?: string) {
  res.status(status).json({
    error: {
      code,
      message,
      detail,
    },
  })
}

app.get('/api/health', (_req, res) => {
  const geminiConfigured = Boolean(getGeminiApiKey())
  const claudeConfigured = Boolean(getClaudeApiKey())
  const provider = getActiveServerProvider() ?? 'gemini'
  res.json({
    ok: true,
    provider,
    geminiConfigured,
    claudeConfigured,
    aiConfigured: geminiConfigured || claudeConfigured,
    primaryModel: provider === 'claude' ? CLAUDE_MODELS[0] : GEMINI_PRIMARY_MODEL,
    geminiThinkingLevels: {
      review: GEMINI_REVIEW_THINKING_LEVEL,
      chat: GEMINI_CHAT_THINKING_LEVEL,
      ignium: GEMINI_IGNIUM_THINKING_LEVEL,
    },
  })
})

const reviewGeminiSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    verdict: {
      type: Type.STRING,
      enum: ['PASS', 'REVISE'],
      description: 'PASS if the designer work meets practical workplace standards, REVISE if concrete revisions are required before sign-off.',
    },
    headline: {
      type: Type.STRING,
      description: 'Short, punchy Korean workplace review headline (max 42 chars).',
    },
    summary: {
      type: Type.STRING,
      description: '2-3 natural Korean sentences from the Team Lead evaluating the decision, rationale, and visual draft.',
    },
    strengths: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '2-3 specific strengths observed in the candidate submission.',
    },
    improvements: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '2-3 concrete, actionable senior-designer revision instructions or next-level polish tips.',
    },
    visualCritique: {
      type: Type.STRING,
      description: 'Detailed visual critique (hierarchy, contrast, spacing, typography, layout) if an image was uploaded; otherwise empty string.',
    },
    nextAction: {
      type: Type.STRING,
      description: 'One clear sentence telling the candidate what to do next (revise specific point or move to next slot).',
    },
    scores: {
      type: Type.OBJECT,
      properties: {
        problemDefinition: { type: Type.INTEGER, description: '0-100 score for problem definition & constraint awareness' },
        visualCraft: { type: Type.INTEGER, description: '0-100 score for visual craft & system consistency' },
        designRationale: { type: Type.INTEGER, description: '0-100 score for logical design rationale & trade-offs' },
        communication: { type: Type.INTEGER, description: '0-100 score for clarity of workplace communication & handoff' },
      },
      required: ['problemDefinition', 'visualCraft', 'designRationale', 'communication'],
    },
  },
  required: ['verdict', 'headline', 'summary', 'strengths', 'improvements', 'visualCritique', 'nextAction', 'scores'],
}

const reviewJsonSchema: Record<string, unknown> = {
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
}

app.post('/api/review-task', async (req, res) => {
  const provider = getActiveServerProvider()
  if (!provider) {
    return sendApiError(
      res,
      503,
      'AI_KEY_MISSING',
      '서버에 GEMINI_API_KEY 또는 ANTHROPIC_API_KEY가 설정되어 있지 않습니다. IGNO_final_ver/.env 파일에 API 키를 입력한 뒤 서버를 다시 시작해 주세요.',
    )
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
    } = req.body

    if (!task?.id || !rationale || typeof rationale !== 'string') {
      return sendApiError(res, 400, 'INVALID_PAYLOAD', '과제 정보와 디자인 의도(Rationale)가 필요합니다.')
    }

    const levelNum = Number(competencyLevel || 1)
    const levelDirective =
      levelNum === 4
        ? '임원·리더급 최상위 엄격 심사: [추가 레벨 미션] 요구사항(리스크 플랜 B·반박 대응·정밀 수치)까지 빈틈없이 충족할 때만 PASS를 부여하고, 조금이라도 추상적이거나 추가 미션이 빠지면 REVISE를 내리세요.'
        : levelNum === 3
          ? '현업 실무자 심화 기준: [추가 레벨 미션] 반영 여부와 강화된 정량 기준(마진 27%↑/ROI ±1.0%p)을 엄격히 확인하고, 심화 미션이 누락되거나 논리가 허술하면 REVISE를 부여하세요.'
          : levelNum === 2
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
        : `당신은 한국 IT/디자인 현업의 시니어 팀장(${leadName}, ${leadTitle})입니다.
지원자 "${candidateName}"(${levelTitle})가 "${trackTitle}" 모의근무 중 제출한 과제를 평가합니다.

평가 원칙:
1. 모든 응답은 자연스럽고 정제된 한국어 실무 어조(존댓말, 군더더기 없는 팀장 화법)로 작성합니다.
2. [지원자 레벨 기준 — ${levelTitle}] ${levelDirective}
3. 지원자가 선택한 의사결정, 제약조건 체크 여부, 디자인 의도 서술의 논리성과 구체성을 꼼꼼히 평가합니다.
4. 시안 이미지가 첨부된 경우, 실제 이미지 속 정보 위계, 여백, 대비(WCAG), 타이포그래피, 브랜드/UI 정합성을 구체적으로 비평해 visualCritique에 작성하세요. 이미지가 없다면 visualCritique는 빈 문자열("")로 두고, 텍스트 기반 시각 전략에 맞춰 visualCraft 점수를 현실적으로 산정합니다.
5. 판정 기준:
   - 서술이 지나치게 짧거나, [추가 레벨 미션] 및 핵심 제약조건의 트레이드오프를 누락했으면 반드시 "REVISE"를 부여하고 무엇을 고쳐서 재제출해야 하는지 구체적으로 지시하세요.
   - 문제 정의·의사결정 근거·추가 레벨 미션·실무 적용 가능성이 탄탄하면 "PASS"를 부여하세요.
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
      `- 선택한 실무 의사결정: ${(selectedOptions || []).map((o: { code: string; title: string }) => `[${o.code}] ${o.title}`).join(', ') || '미선택'}`,
      `- 자가 점검 완료 항목: ${(checkedConstraints || []).length}/${(task.constraints || []).length}개`,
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
        ? `\n[이전 차수(${attempt - 1}차) 팀장 피드백 요약]\n- 이전 판정: ${previousReview.verdict}\n- 이전 보완 지시: ${(previousReview.improvements || []).join(' / ')}\n지원자가 위 보완 지시를 이번 재제출에서 얼마나 구체적으로 해결했는지 반드시 비교 평가하세요.`
        : '',
    ]
      .filter(Boolean)
      .join('\n')

    let result: { data: Record<string, unknown>; modelUsed: string }
    if (provider === 'claude') {
      result = await generateClaudeStructuredJson<Record<string, unknown>>(
        getClaudeApiKey(),
        promptText,
        systemInstruction,
        reviewJsonSchema,
        attachedImage,
        'review-task',
      )
    } else {
      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [{ text: promptText }]
      if (attachedImage?.base64 && attachedImage?.mimeType) {
        parts.push({
          inlineData: {
            mimeType: attachedImage.mimeType,
            data: attachedImage.base64,
          },
        })
      }
      result = await generateGeminiStructuredJson<Record<string, unknown>>(
        getGeminiApiKey(),
        [{ role: 'user', parts }],
        systemInstruction,
        reviewGeminiSchema,
        GEMINI_REVIEW_THINKING_LEVEL,
        'review-task',
      )
    }

    res.json({
      review: {
        ...result.data,
        modelUsed: result.modelUsed,
        reviewedAt: new Date().toISOString(),
      },
    })
  } catch (err: unknown) {
    console.error('[IGNO API] /api/review-task error:', err)
    const detail = err instanceof Error ? err.message : '알 수 없는 서버 오류'
    return sendApiError(
      res,
      502,
      'AI_REVIEW_FAILED',
      'AI 팀장 리뷰를 받아오는 중 오류가 발생했습니다. 네트워크 상태나 API 키 할당량을 확인한 뒤 다시 시도해 주세요.',
      detail,
    )
  }
})

const chatGeminiSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    reply: {
      type: Type.STRING,
      description: 'Realistic, concise Korean reply from the Team Lead (2-4 sentences) answering the workplace clarification question.',
    },
    taggedHint: {
      type: Type.STRING,
      description: 'One short actionable takeaway tag for the designer (max 38 chars).',
    },
  },
  required: ['reply', 'taggedHint'],
}

const chatJsonSchema: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  properties: {
    reply: { type: 'string' },
    taggedHint: { type: 'string' },
  },
  required: ['reply', 'taggedHint'],
}

app.post('/api/lead-chat', async (req, res) => {
  const provider = getActiveServerProvider()
  if (!provider) {
    return sendApiError(
      res,
      503,
      'AI_KEY_MISSING',
      '서버에 GEMINI_API_KEY 또는 ANTHROPIC_API_KEY가 설정되어 있지 않아 팀장 실시간 질의를 사용할 수 없습니다. .env 파일에 API 키를 설정해 주세요.',
    )
  }

  try {
    const { candidateName, trackTitle, trackCategory = 'design', leadName, leadTitle, task, question, history } = req.body
    if (!question || typeof question !== 'string') {
      return sendApiError(res, 400, 'INVALID_QUESTION', '질문 내용을 입력해 주세요.')
    }

    const systemInstruction =
      trackCategory === 'sales'
        ? `당신은 "${trackTitle}" 팀의 ${leadName} ${leadTitle}입니다.
신입 영업/영업관리 사원 "${candidateName}"이 슬랙으로 리드 정제, 마진/ROI, 고객 협상 제약 조건에 대해 질문했습니다.
정답을 통째로 떠먹여 주지 말고, 실제 영업 리더처럼 수익성 가드레일·고객사 맥락·협상 포인트를 현실적으로 답변하세요.
답변은 핵심 위주로 3~5문장 이내로 간결하게 작성하세요.`
        : `당신은 "${trackTitle}" 팀의 ${leadName} ${leadTitle}입니다.
신입 디자이너 "${candidateName}" 사원이 슬랙/사내 메신저로 업무 맥락이나 제약 조건에 대해 질문했습니다.
정답을 통째로 떠먹여 주지 말고, 실제 현업 팀장처럼 우선순위 기준·이해관계자 맥락·검토 포인트를 명확하고 현실적으로 답변하세요.
답변은 핵심 위주로 3~5문장 이내로 간결하게 작성하세요.`

    const historyText = (history || [])
      .slice(-6)
      .map((m: { role: string; content: string }) => `${m.role === 'candidate' ? candidateName : leadName}: ${m.content}`)
      .join('\n')

    const prompt = [
      `[현재 진행 과제] ${task.timeSlot} · ${task.subject}`,
      `[과제 요약] ${task.summary}`,
      `[제약 조건] ${(task.constraints || []).join(' / ')}`,
      historyText ? `\n[이전 대화]\n${historyText}` : '',
      `\n[${candidateName} 사원의 질문]\n${question}`,
    ].join('\n')

    const result =
      provider === 'claude'
        ? await generateClaudeStructuredJson<{ reply: string; taggedHint: string }>(
            getClaudeApiKey(),
            prompt,
            systemInstruction,
            chatJsonSchema,
            null,
            'lead-chat',
          )
        : await generateGeminiStructuredJson<{ reply: string; taggedHint: string }>(
            getGeminiApiKey(),
            prompt,
            systemInstruction,
            chatGeminiSchema,
            GEMINI_CHAT_THINKING_LEVEL,
            'lead-chat',
          )

    res.json({
      reply: result.data.reply,
      taggedHint: result.data.taggedHint,
      modelUsed: result.modelUsed,
    })
  } catch (err: unknown) {
    console.error('[IGNO API] /api/lead-chat error:', err)
    const detail = err instanceof Error ? err.message : '알 수 없는 서버 오류'
    return sendApiError(
      res,
      502,
      'AI_CHAT_FAILED',
      '팀장 응답을 불러오지 못했습니다. 잠시 후 다시 질문해 주세요.',
      detail,
    )
  }
})

const igniumGeminiSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    overallGrade: {
      type: Type.STRING,
      enum: ['S', 'A+', 'A', 'B+'],
    },
    leadClosingNote: {
      type: Type.STRING,
      description: '3-4 sentences of warm yet sharp editorial closing evaluation from the Team Lead.',
    },
    processHighlight: {
      type: Type.STRING,
      description: '2 sentences highlighting how the candidate worked (process over output, iteration, clarification habits).',
    },
    crisisAssessment: {
      type: Type.STRING,
      description: '2 sentences evaluating how the candidate responded to the unexpected mid-workday twist.',
    },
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
      description: '3 interview / cover-letter STAR talking points grounded in actual session logs.',
    },
    growthRecommendations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '2 specific pre-employment growth actions.',
    },
  },
  required: [
    'overallGrade',
    'leadClosingNote',
    'processHighlight',
    'crisisAssessment',
    'interviewTalkingPoints',
    'growthRecommendations',
  ],
}

const igniumJsonSchema: Record<string, unknown> = {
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
}

app.post('/api/generate-ignium', async (req, res) => {
  const provider = getActiveServerProvider()
  if (!provider) {
    return sendApiError(
      res,
      503,
      'AI_KEY_MISSING',
      '서버에 GEMINI_API_KEY 또는 ANTHROPIC_API_KEY가 설정되어 있지 않아 IGNIUM 종합 총평을 생성할 수 없습니다. .env 파일에 API 키를 설정해 주세요.',
    )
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
    } = req.body

    const twistLabel = twistTimeLabel || '예고 없는 시각'
    const systemInstruction =
      trackCategory === 'sales'
        ? `당신은 IGNO 플랫폼의 시니어 영업 리더(${leadName}, ${leadTitle})이자 IGNIUM 과정 검증 평가관입니다.
결과물 자체보다 "지원자가 하루 동안 더티 CRM/거래처 데이터를 어떤 논리로 정제하고, 25% 마진/ROI 기준을 지키며, ${twistLabel}에 발생한 돌발 할인·클레임 위기를 Trade-off로 조율했는지"의 과정 로그를 근거로 IGNIUM 공식 리포트를 작성하세요.
면접/자기소개서 어필 포인트(interviewTalkingPoints)는 반드시 실제 로그의 시각과 행동을 인용해 지원자가 즉시 면접 답변으로 활용할 수 있게 구체적으로 작성합니다.
각 항목은 핵심 근거 중심으로 간결하게 작성하세요(leadClosingNote 3~4문장, processHighlight·crisisAssessment 각 2문장, interviewTalkingPoints 3개 각 2~3문장, growthRecommendations 2개).`
        : `당신은 IGNO 플랫폼의 시니어 디자인 리드(${leadName}, ${leadTitle})이자 IGNIUM 과정 검증 평가관입니다.
결과물 자체보다 "지원자가 하루 동안 어떤 순서로 문제를 정의하고, 피드백을 반영하며, ${twistLabel}에 발생한 돌발 상황에 대응했는지"의 과정 로그를 근거로 IGNIUM 공식 리포트를 작성하세요.
면접/자기소개서 어필 포인트(interviewTalkingPoints)는 반드시 실제 로그의 시각과 행동을 인용해 지원자가 즉시 면접 답변으로 활용할 수 있게 구체적으로 작성합니다.
각 항목은 핵심 근거 중심으로 간결하게 작성하세요(leadClosingNote 3~4문장, processHighlight·crisisAssessment 각 2문장, interviewTalkingPoints 3개 각 2~3문장, growthRecommendations 2개).`

    const prompt = [
      `[지원자] ${candidateName} · ${trackTitle}`,
      trackCategory === 'sales'
        ? `[4대 역량 평균] 데이터선별 ${averageScores.problemDefinition}, 수익성준수 ${averageScores.visualCraft}, 협상논리 ${averageScores.designRationale}, 실무소통 ${averageScores.communication}`
        : `[4대 역량 평균] 문제정의 ${averageScores.problemDefinition}, 시각완성도 ${averageScores.visualCraft}, 디자인논리 ${averageScores.designRationale}, 실무커뮤니케이션 ${averageScores.communication}`,
      `[근무 지표] 팀장 질의 ${clarificationCount}회, 수정 후 재제출 ${revisionCount}회`,
      ``,
      `[과제별 최종 제출 및 리뷰 요약]`,
      JSON.stringify(submissionsSummary, null, 2),
      ``,
      `[타임스탬프 과정 로그]`,
      (processLogs || [])
        .map((l: { virtualTime: string; stageLabel: string; title: string; detail: string }) => `${l.virtualTime} [${l.stageLabel}] ${l.title} — ${l.detail}`)
        .join('\n'),
    ].join('\n')

    const result =
      provider === 'claude'
        ? await generateClaudeStructuredJson<Record<string, unknown>>(
            getClaudeApiKey(),
            prompt,
            systemInstruction,
            igniumJsonSchema,
            null,
            'generate-ignium',
          )
        : await generateGeminiStructuredJson<Record<string, unknown>>(
            getGeminiApiKey(),
            prompt,
            systemInstruction,
            igniumGeminiSchema,
            GEMINI_IGNIUM_THINKING_LEVEL,
            'generate-ignium',
          )

    const randomCode = String(Math.floor(1000 + Math.random() * 9000))
    const certPrefix = trackTitle.includes('UI/UX')
      ? 'UX'
      : trackTitle.includes('브랜드')
        ? 'BR'
        : trackTitle.includes('B2B')
          ? 'SB'
          : 'SR'
    res.json({
      report: {
        ...result.data,
        certificateId: `IGNIUM-2026-${certPrefix}${randomCode}`,
        issuedAt: new Date().toISOString(),
        twistTimeLabel: twistLabel,
        modelUsed: result.modelUsed,
      },
    })
  } catch (err: unknown) {
    console.error('[IGNO API] /api/generate-ignium error:', err)
    const detail = err instanceof Error ? err.message : '알 수 없는 서버 오류'
    return sendApiError(
      res,
      502,
      'AI_IGNIUM_FAILED',
      'IGNIUM 종합 리포트를 생성하는 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.',
      detail,
    )
  }
})

// Serve built frontend in production
const distDir = path.resolve(__dirname, 'dist')
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir))
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'))
  })
}

app.listen(PORT, '127.0.0.1', () => {
  console.log(
    `[IGNO Server] Listening on http://127.0.0.1:${PORT} (Active AI provider: ${getActiveServerProvider() ?? 'none'}, Gemini: ${Boolean(getGeminiApiKey())}, Claude: ${Boolean(getClaudeApiKey())})`,
  )
})

import type { Schema } from '@google/genai'
import type {
  AttachedImage,
  ChatMessage,
  CompetencyScores,
  DecisionOption,
  IgniumReport,
  LeadReview,
  ProcessLogEntry,
  TaskScenario,
} from '@/workstation/types/simulation'

export type ApiMode = 'server' | 'static-byok'

const BROWSER_KEY_STORAGE = 'igno_browser_gemini_key_v1'
const PRIMARY_MODEL = 'gemini-4-hydrogen'
const FALLBACK_MODEL = 'gemini-3.5-flash-lite'

let detectedMode: ApiMode = 'server'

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

export function getBrowserGeminiKey(): string {
  try {
    return window.localStorage.getItem(BROWSER_KEY_STORAGE)?.trim() || ''
  } catch {
    return ''
  }
}

export function setBrowserGeminiKey(key: string): void {
  try {
    const trimmed = key.trim()
    if (trimmed) {
      window.localStorage.setItem(BROWSER_KEY_STORAGE, trimmed)
    } else {
      window.localStorage.removeItem(BROWSER_KEY_STORAGE)
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function clearBrowserGeminiKey(): void {
  try {
    window.localStorage.removeItem(BROWSER_KEY_STORAGE)
  } catch {
    // Ignore
  }
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new ApiClientError(
      'API 서버(localhost:3001)에 연결할 수 없습니다. 백엔드 서버가 실행 중인지 확인한 뒤 다시 시도해 주세요.',
      'NETWORK_ERROR',
    )
  }

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    const err = payload?.error
    throw new ApiClientError(
      err?.message || `요청 처리 중 오류가 발생했습니다. (HTTP ${response.status})`,
      err?.code || `HTTP_${response.status}`,
      err?.detail,
    )
  }

  return payload as T
}

export async function checkServerHealth(): Promise<{
  ok: boolean
  mode: ApiMode
  geminiConfigured: boolean
  primaryModel: string
}> {
  try {
    const response = await fetch('/api/health')
    const contentType = response.headers.get('content-type') || ''
    if (response.ok && contentType.includes('application/json')) {
      const data = (await response.json()) as {
        ok?: boolean
        geminiConfigured?: boolean
        primaryModel?: string
      }
      if (data?.ok) {
        detectedMode = 'server'
        return {
          ok: true,
          mode: 'server',
          geminiConfigured: Boolean(data.geminiConfigured),
          primaryModel: data.primaryModel || PRIMARY_MODEL,
        }
      }
    }
  } catch {
    // Fall through to static BYOK mode when no backend server exists (e.g. GitHub Pages)
  }

  detectedMode = 'static-byok'
  return {
    ok: true,
    mode: 'static-byok',
    geminiConfigured: Boolean(getBrowserGeminiKey()),
    primaryModel: PRIMARY_MODEL,
  }
}

async function callBrowserGeminiJson<T>(
  buildPayload: (TypeEnum: typeof import('@google/genai').Type) => {
    contents: string | Array<{ role: 'user'; parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> }>
    systemInstruction: string
    responseSchema: Schema
  },
): Promise<{ data: T; modelUsed: string }> {
  const apiKey = getBrowserGeminiKey()
  if (!apiKey) {
    throw new ApiClientError(
      'GitHub Pages 정적 배포 환경에서는 상단의 "API 키 설정"에서 본인의 Gemini API 키를 입력해야 AI 팀장 기능을 사용할 수 있습니다.',
      'BYOK_KEY_REQUIRED',
    )
  }

  const { GoogleGenAI, Type } = await import('@google/genai')
  const ai = new GoogleGenAI({ apiKey })
  const { contents, systemInstruction, responseSchema } = buildPayload(Type)

  const callModel = async (model: string) => {
    const response = await ai.models.generateContent({
      model,
      contents,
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
    return await callModel(PRIMARY_MODEL)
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
      return await callModel(FALLBACK_MODEL)
    }
    throw err
  }
}

export async function requestTaskReview(params: {
  candidateName: string
  trackTitle: string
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
}): Promise<LeadReview> {
  if (detectedMode === 'server') {
    const res = await postJson<{ review: LeadReview }>('/api/review-task', params)
    return res.review
  }

  try {
    const {
      candidateName,
      trackTitle,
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
    } = params

    const { data, modelUsed } = await callBrowserGeminiJson<Omit<LeadReview, 'modelUsed' | 'reviewedAt'>>((Type) => {
      const systemInstruction = `당신은 한국 IT/디자인 현업의 시니어 팀장(${leadName}, ${leadTitle})입니다.
신입 지원자 "${candidateName}" 사원이 "${trackTitle}" 모의근무 중 제출한 과제를 실제 현업 디자인 리뷰처럼 냉철하면서도 성장 지향적으로 평가합니다.

평가 원칙:
1. 모든 응답은 자연스럽고 정제된 한국어 실무 어조(존댓말, 군더더기 없는 팀장 화법)로 작성합니다.
2. 지원자가 선택한 의사결정, 제약조건 체크 여부, 디자인 의도 서술의 논리성과 구체성을 꼼꼼히 평가합니다.
3. 시안 이미지가 첨부된 경우, 실제 이미지 속 정보 위계, 여백, 대비(WCAG), 타이포그래피, 브랜드/UI 정합성을 구체적으로 비평해 visualCritique에 작성하세요. 이미지가 없다면 visualCritique는 빈 문자열("")로 두고, 텍스트 기반 시각 전략에 맞춰 visualCraft 점수를 현실적으로 산정합니다.
4. 판정 기준:
   - 서술이 지나치게 짧거나(추상적·일반론 위주), 핵심 제약조건·돌발 이슈의 트레이드오프를 누락했거나, 실무 설득력이 부족하면 반드시 "REVISE"를 부여하고 무엇을 고쳐서 재제출해야 하는지 구체적으로 지시하세요.
   - 문제 정의·의사결정 근거·실무 적용 가능성이 탄탄하거나, 이전 REVISE 피드백을 성실히 반영해 개선되었다면 "PASS"를 부여하세요.
5. 점수는 과장하지 말고 55~96 범위에서 근거 있게 부여하세요.`

      const promptText = [
        `[과제 정보]`,
        `- 시각/단계: ${task.timeSlot} · ${task.shortLabel}`,
        `- 제목: ${task.subject}`,
        `- 핵심 브리프: ${task.summary}`,
        `- 제약조건 목록: ${(task.constraints || []).join(' / ')}`,
        `- 제출 차수: ${attempt}차 제출`,
        ``,
        `[지원자 제출 내용]`,
        `- 선택한 실무 의사결정: ${selectedOptions.map((o) => `[${o.code}] ${o.title}`).join(', ') || '미선택'}`,
        `- 자가 점검 완료 항목: ${checkedConstraints.length}/${task.constraints.length}개`,
        `- 디자인 의도 및 논리 (Rationale):`,
        rationale,
        ``,
        `- 실무 산출물 / 핸드오프 메모:`,
        deliverableNotes || '(별도 메모 없음)',
        ``,
        attachedImage
          ? `- 시안 이미지 첨부됨: ${attachedImage.fileName} (${attachedImage.width}x${attachedImage.height})`
          : `- 시안 이미지: 미첨부 (텍스트 의사결정 및 의도 중심으로 평가)`,
        previousReview
          ? `\n[이전 차수(${attempt - 1}차) 팀장 피드백 요약]\n- 이전 판정: ${previousReview.verdict}\n- 이전 보완 지시: ${previousReview.improvements.join(' / ')}\n지원자가 위 보완 지시를 이번 재제출에서 얼마나 구체적으로 해결했는지 반드시 비교 평가하세요.`
          : '',
      ].join('\n')

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [{ text: promptText }]
      if (attachedImage?.base64 && attachedImage?.mimeType) {
        parts.push({ inlineData: { mimeType: attachedImage.mimeType, data: attachedImage.base64 } })
      }

      const responseSchema: Schema = {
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
      }

      return { contents: [{ role: 'user', parts }], systemInstruction, responseSchema }
    })

    return {
      ...data,
      modelUsed,
      reviewedAt: new Date().toISOString(),
    }
  } catch (err) {
    if (err instanceof ApiClientError) throw err
    throw new ApiClientError(
      'AI 팀장 리뷰를 받아오는 중 오류가 발생했습니다. 브라우저에 입력한 Gemini API 키가 유효한지 확인한 뒤 다시 시도해 주세요.',
      'GEMINI_REVIEW_FAILED',
      err instanceof Error ? err.message : String(err),
    )
  }
}

export async function requestLeadChat(params: {
  candidateName: string
  trackTitle: string
  leadName: string
  leadTitle: string
  task: TaskScenario
  question: string
  history: ChatMessage[]
}): Promise<{ reply: string; taggedHint: string; modelUsed: string }> {
  if (detectedMode === 'server') {
    return postJson('/api/lead-chat', params)
  }

  try {
    const { candidateName, trackTitle, leadName, leadTitle, task, question, history } = params
    const { data, modelUsed } = await callBrowserGeminiJson<{ reply: string; taggedHint: string }>((Type) => {
      const systemInstruction = `당신은 "${trackTitle}" 팀의 ${leadName} ${leadTitle}입니다.
신입 디자이너 "${candidateName}" 사원이 슬랙/사내 메신저로 업무 맥락이나 제약 조건에 대해 질문했습니다.
정답을 통째로 떠먹여 주지 말고, 실제 현업 팀장처럼 우선순위 기준·이해관계자 맥락·검토 포인트를 명확하고 현실적으로 답변하세요.`

      const historyText = history
        .slice(-6)
        .map((m) => `${m.role === 'candidate' ? candidateName : leadName}: ${m.content}`)
        .join('\n')

      const contents = [
        `[현재 진행 과제] ${task.timeSlot} · ${task.subject}`,
        `[과제 요약] ${task.summary}`,
        `[제약 조건] ${(task.constraints || []).join(' / ')}`,
        historyText ? `\n[이전 대화]\n${historyText}` : '',
        `\n[${candidateName} 사원의 질문]\n${question}`,
      ].join('\n')

      const responseSchema: Schema = {
        type: Type.OBJECT,
        properties: {
          reply: { type: Type.STRING },
          taggedHint: { type: Type.STRING },
        },
        required: ['reply', 'taggedHint'],
      }

      return { contents, systemInstruction, responseSchema }
    })

    return {
      reply: data.reply,
      taggedHint: data.taggedHint,
      modelUsed,
    }
  } catch (err) {
    if (err instanceof ApiClientError) throw err
    throw new ApiClientError(
      '팀장 응답을 불러오지 못했습니다. 입력한 Gemini API 키를 확인한 뒤 다시 질문해 주세요.',
      'GEMINI_CHAT_FAILED',
      err instanceof Error ? err.message : String(err),
    )
  }
}

export async function requestIgniumReport(params: {
  candidateName: string
  trackTitle: string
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
    const res = await postJson<{ report: IgniumReport }>('/api/generate-ignium', params)
    return res.report
  }

  try {
    const {
      candidateName,
      trackTitle,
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

    const { data, modelUsed } = await callBrowserGeminiJson<
      Omit<IgniumReport, 'certificateId' | 'issuedAt' | 'twistTimeLabel' | 'modelUsed'>
    >((Type) => {
      const systemInstruction = `당신은 IGNO 플랫폼의 시니어 디자인 리드(${leadName}, ${leadTitle})이자 IGNIUM 과정 검증 평가관입니다.
결과물 자체보다 "지원자가 하루 동안 어떤 순서로 문제를 정의하고, 피드백을 반영하며, ${twistLabel}에 발생한 돌발 상황에 대응했는지"의 과정 로그를 근거로 IGNIUM 공식 리포트를 작성하세요.
면접/자기소개서 어필 포인트(interviewTalkingPoints)는 반드시 실제 로그의 시각과 행동을 인용해 지원자가 즉시 면접 답변으로 활용할 수 있게 구체적으로 작성합니다.`

      const contents = [
        `[지원자] ${candidateName} · ${trackTitle}`,
        `[4대 역량 평균] 문제정의 ${averageScores.problemDefinition}, 시각완성도 ${averageScores.visualCraft}, 디자인논리 ${averageScores.designRationale}, 실무커뮤니케이션 ${averageScores.communication}`,
        `[근무 지표] 팀장 질의 ${clarificationCount}회, 수정 후 재제출 ${revisionCount}회`,
        ``,
        `[과제별 최종 제출 및 리뷰 요약]`,
        JSON.stringify(submissionsSummary, null, 2),
        ``,
        `[타임스탬프 과정 로그]`,
        processLogs.map((l) => `${l.virtualTime} [${l.stageLabel}] ${l.title} — ${l.detail}`).join('\n'),
      ].join('\n')

      const responseSchema: Schema = {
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
      }

      return { contents, systemInstruction, responseSchema }
    })

    const randomCode = String(Math.floor(1000 + Math.random() * 9000))
    const certPrefix = trackTitle.includes('UI/UX') ? 'UX' : 'BR'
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
      'IGNIUM 종합 리포트를 생성하는 중 오류가 발생했습니다. 브라우저에 입력한 Gemini API 키를 확인한 뒤 다시 시도해 주세요.',
      'GEMINI_IGNIUM_FAILED',
      err instanceof Error ? err.message : String(err),
    )
  }
}

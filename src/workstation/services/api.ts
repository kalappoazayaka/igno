/**
 * IGNO workday API: the page's only way to the AI lead and the records.
 *
 * Everything goes to the igno-workday Edge Function, which keeps the process log, grades
 * submissions with fixed rules, asks the AI for feedback text and issues certificates. The
 * page sends what the candidate did and shows the recorded state it gets back. There is no
 * browser-side AI path and no API key in the browser: only the Supabase publishable key and
 * the caller's own sign-in token (an account, or an anonymous guest sign-in).
 */

import { ensureFreshSession, ensureGuestToken, forgetGuestSession, isAuthAvailable } from '@/workstation/services/auth'
import type {
  CertificateLookup,
  DifficultyMode,
  EntranceExamAnswerReply,
  LeadReview,
  TrackId,
  WorkdayState,
  WorkdaySubmitAnswer,
} from '@/workstation/types/simulation'
import { WORKDAY_FUNCTION_URL as FUNCTION_URL } from '@/workstation/services/supabaseConfig'

export const isWorkdayApiConfigured = Boolean(FUNCTION_URL && isAuthAvailable)

/** Who the workday belongs to: the signed-in account, or this browser's guest sign-in. */
export type WorkdayOwner = 'account' | 'guest'

export class ApiClientError extends Error {
  code: string
  status: number
  detail?: string

  constructor(message: string, code: string, status = 0, detail?: string) {
    super(message)
    this.name = 'ApiClientError'
    this.code = code
    this.status = status
    this.detail = detail
  }
}

async function tokenFor(owner: WorkdayOwner): Promise<string> {
  if (owner === 'account') {
    const session = await ensureFreshSession()
    if (!session) throw new ApiClientError('로그인이 만료됐어요. 다시 로그인하면 이어서 진행할 수 있어요.', 'AUTH_REQUIRED', 401)
    return session.accessToken
  }
  try {
    return await ensureGuestToken()
  } catch (err) {
    throw new ApiClientError(
      err instanceof Error ? err.message : '게스트로 시작하지 못했어요.',
      'GUEST_SIGNIN_FAILED',
      0,
    )
  }
}

async function post<T>(path: string, owner: WorkdayOwner, body: unknown, timeoutMs = 60_000): Promise<T> {
  if (!isWorkdayApiConfigured) {
    throw new ApiClientError('지금은 모의근무 서버에 연결할 수 없어요.', 'NOT_CONFIGURED')
  }
  const token = await tokenFor(owner)
  let response: Response
  try {
    response = await fetch(`${FUNCTION_URL}/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
      credentials: 'omit',
      signal: AbortSignal.timeout(timeoutMs),
    })
  } catch (err) {
    const timedOut = err instanceof DOMException && (err.name === 'TimeoutError' || err.name === 'AbortError')
    throw new ApiClientError(
      timedOut ? '서버 응답이 늦어지고 있어요. 잠시 후 다시 시도해 주세요.' : '서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.',
      timedOut ? 'TIMEOUT' : 'NETWORK',
    )
  }
  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    const code = String(payload?.error?.code || `HTTP_${response.status}`)
    // A guest whose sign-in is gone cannot reach its old workday: start clean next time
    if (owner === 'guest' && response.status === 401) forgetGuestSession()
    throw new ApiClientError(
      String(payload?.error?.message || '요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.'),
      code,
      response.status,
    )
  }
  return payload as T
}

export async function checkServerHealth(): Promise<{ ok: boolean; ai: boolean }> {
  if (!isWorkdayApiConfigured) return { ok: false, ai: false }
  try {
    const response = await fetch(`${FUNCTION_URL}/health`, { signal: AbortSignal.timeout(8_000) })
    const payload = await response.json().catch(() => null)
    return { ok: response.ok && Boolean(payload?.ok), ai: Boolean(payload?.ai) }
  } catch {
    return { ok: false, ai: false }
  }
}

export async function startWorkday(params: {
  owner: WorkdayOwner
  trackId: TrackId
  candidateName: string
  /** The finished exam attempt recorded by answerExam, or null when the exam was skipped. */
  examAttemptId: string | null
}): Promise<WorkdayState> {
  const { state } = await post<{ state: WorkdayState }>('session/start', params.owner, {
    trackId: params.trackId,
    candidateName: params.candidateName,
    examAttemptId: params.examAttemptId,
  })
  return state
}

/**
 * Answer one exam question. The server keeps the answer key: the reply says whether this
 * answer was right, which choice was and why, and carries the whole result after the last
 * question. Leave attemptId out for question 0 to start a new attempt.
 */
export async function answerExam(params: {
  owner: WorkdayOwner
  trackId: TrackId
  attemptId: string | null
  questionIndex: number
  choice: number
}): Promise<EntranceExamAnswerReply> {
  return post<EntranceExamAnswerReply>('exam/answer', params.owner, {
    trackId: params.trackId,
    attemptId: params.attemptId,
    questionIndex: params.questionIndex,
    choice: params.choice,
  }, 20_000)
}

export async function fetchWorkday(owner: WorkdayOwner, sessionId: string): Promise<WorkdayState> {
  const { state } = await post<{ state: WorkdayState }>('session/state', owner, { sessionId }, 20_000)
  return state
}

export type WorkdayAction =
  | { action: 'twist-acknowledge' }
  | { action: 'twist-trigger' }
  | { action: 'note'; title: string; detail: string }
  | { action: 'set-difficulty'; difficulty: DifficultyMode }

export async function workdayAction(owner: WorkdayOwner, sessionId: string, action: WorkdayAction): Promise<WorkdayState> {
  const { state } = await post<{ state: WorkdayState }>('session/action', owner, { sessionId, ...action }, 20_000)
  return state
}

/**
 * Move past a task that was sent back: it closes with its last submission's grading (which
 * then counts on the certificate) and the lead's advice comes back in the state's skips.
 */
export async function skipTask(owner: WorkdayOwner, sessionId: string, taskId: string): Promise<WorkdayState> {
  const { state } = await post<{ state: WorkdayState }>('task/skip', owner, { sessionId, taskId }, 45_000)
  return state
}

export async function submitTask(
  owner: WorkdayOwner,
  sessionId: string,
  taskId: string,
  answer: WorkdaySubmitAnswer,
): Promise<{ state: WorkdayState; review: LeadReview }> {
  return post('task/submit', owner, { sessionId, taskId, answer })
}

export async function askLead(
  owner: WorkdayOwner,
  sessionId: string,
  taskId: string,
  question: string,
): Promise<{ state: WorkdayState; reply: { reply: string; taggedHint: string; modelUsed: string } }> {
  return post('lead/ask', owner, { sessionId, taskId, question }, 45_000)
}

export async function issueCertificate(owner: WorkdayOwner, sessionId: string): Promise<WorkdayState> {
  const { state } = await post<{ state: WorkdayState }>('certificate/issue', owner, { sessionId })
  return state
}

/** Public check of a certificate code: anyone holding the code can see what it certifies. */
export async function lookupCertificate(code: string): Promise<CertificateLookup | null> {
  if (!FUNCTION_URL) throw new ApiClientError('지금은 인증서를 조회할 수 없어요.', 'NOT_CONFIGURED')
  let response: Response
  try {
    response = await fetch(`${FUNCTION_URL}/certificate?code=${encodeURIComponent(code.trim())}`, {
      signal: AbortSignal.timeout(15_000),
    })
  } catch {
    throw new ApiClientError('서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.', 'NETWORK')
  }
  if (response.status === 404) return null
  const payload = await response.json().catch(() => null)
  if (!response.ok || !payload?.valid) {
    throw new ApiClientError(String(payload?.error?.message || '조회하지 못했어요. 잠시 후 다시 시도해 주세요.'), 'LOOKUP_FAILED', response.status)
  }
  return payload as CertificateLookup
}

/** The page link that shows a certificate to anyone. */
export function certificateVerifyUrl(code: string): string {
  const url = new URL(window.location.href)
  url.hash = ''
  url.search = `?verify=${encodeURIComponent(code)}`
  return url.toString()
}

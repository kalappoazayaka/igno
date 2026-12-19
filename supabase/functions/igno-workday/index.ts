import { createClient } from 'npm:@supabase/supabase-js@2.49.8'
import type {
  CertificateLookup,
  ChatMessage,
  CompetencyLevel,
  CompetencyScores,
  DesignerTrack,
  DifficultyMode,
  EntranceExamResult,
  IgniumReport,
  LeadReview,
  ProcessLogEntry,
  SkipAdvice,
  TaskScenario,
  TaskSkip,
  TaskStatus,
  TaskSubmission,
  TrackId,
  WorkdayState,
  WorkdaySubmitAnswer,
} from '../_shared/types.ts'
import { DESIGNER_TRACKS } from '../_shared/scenarios.ts'
import {
  ENTRANCE_EXAMS,
  createSkippedExamResult,
  evaluateEntranceExam,
  getDifficultyMode,
  getLevelProfile,
  getTaskLevelHint,
  isDifficultyMode,
} from '../_shared/entranceExam.ts'
import {
  type GradingResult,
  type ProgressStep,
  averageScores,
  buildGamification,
  gradeSubmission,
  lowestDifficulty,
  overallGradeFor,
} from '../_shared/grading.ts'
import {
  CHAT_SCHEMA,
  IGNIUM_SCHEMA,
  type IgniumPromptInput,
  REVIEW_SCHEMA,
  SKIP_ADVICE_SCHEMA,
  type SkipAdvicePromptInput,
  buildChatPrompt,
  buildIgniumPrompt,
  buildReviewPrompt,
  buildSkipAdvicePrompt,
  finaliseChat,
  finaliseIgnium,
  finaliseReview,
  finaliseSkipAdvice,
  offlineLeadReply,
  sanitizeName,
} from '../_shared/prompts.ts'
import { formatVirtualTime, getScheduledMinute, orderedTasks, rollTwist, stampMinute, taskWindow } from '../_shared/workday.ts'
import { taskForDifficulty } from '../_shared/taskDifficulty.ts'
import { aiProvider, generateJson } from './ai.ts'

/*
 * igno-workday: the server side of a mock workday.
 *
 * Every POST needs the caller's Supabase JWT (an account, or an anonymous guest sign-in),
 * checked here with auth.getUser(); the user id always comes from that check, never from the
 * body. The function keeps the process log, grades with fixed rules (grading.ts), asks the AI
 * for feedback words only, and issues certificates with unguessable codes. The page receives
 * the recorded state and shows it as it is.
 *
 * Abuse limits live in Postgres (ws_take_rate_limit), so they hold across function instances:
 * per IP, per user, per user for AI calls and a daily AI cap for the whole project. When an
 * AI limit is reached, grading still runs and the feedback falls back to template text.
 */

/* ---------- Config ---------- */

const DEFAULT_ALLOWED_ORIGINS = [
  'https://www.igno.kr',
  'https://igno.kr',
  'https://kalappoazayaka.github.io',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
]
const VERCEL_ORIGIN_PATTERN = /^https:\/\/igno(?:-[a-z0-9-]+)?\.vercel\.app$/

const AI_PER_DAY = Number(Deno.env.get('AI_DAILY_CAP')) > 0 ? Number(Deno.env.get('AI_DAILY_CAP')) : 2000

const LIMITS = {
  ipPerTenMinutes: 120,
  userPerTenMinutes: 60,
  aiPerUserPerTenMinutes: 30,
  aiPerDay: AI_PER_DAY,
  // A guest sign-in costs nothing to make, so all guests together get part of the day's AI
  // and accounts keep the rest: guests running the cap dry cannot switch the lead off for members
  aiGuestsPerDay: Math.max(1, Math.floor(AI_PER_DAY * 0.7)),
  startsPerUserPerDay: 15,
  verifyPerIpPerTenMinutes: 60,
  questionsPerSession: 60,
  notesPerSession: 40,
  attemptsPerTask: 20,
  settingsPerSession: 20,
}

const MAX_BODY_BYTES = 9_000_000
const MAX_IMAGE_BASE64 = 8_000_000
const MAX_RATIONALE = 6_000
const MAX_NOTES = 3_000
const MAX_QUESTION = 1_000
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const CERT_CODE = /^IGN(-[0-9A-HJKMNP-TV-Z]{4}){4}$/
const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

const db = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '', {
  auth: { persistSession: false, autoRefreshToken: false },
})

/* ---------- HTTP ---------- */

class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

function allowedOrigins(): Set<string> {
  const extra = (Deno.env.get('ALLOWED_ORIGINS') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  return new Set([...DEFAULT_ALLOWED_ORIGINS, ...extra])
}

function originAllowed(origin: string | null): boolean {
  return Boolean(origin) && (allowedOrigins().has(origin!) || VERCEL_ORIGIN_PATTERN.test(origin!))
}

function corsHeaders(origin: string | null): Record<string, string> {
  return {
    ...(origin && originAllowed(origin) ? { 'Access-Control-Allow-Origin': origin } : {}),
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  }
}

function json(body: unknown, status: number, cors: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })
}

async function clientIpKey(req: Request): Promise<string> {
  const ip =
    req.headers.get('cf-connecting-ip')?.trim() ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip')?.trim() ||
    'unknown'
  // Only a hash of the address is stored in the rate-limit table
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`igno:${ip}`))
  return Array.from(new Uint8Array(digest).slice(0, 10), (b) => b.toString(16).padStart(2, '0')).join('')
}

async function readBody(req: Request): Promise<Record<string, unknown>> {
  const declared = Number(req.headers.get('content-length') ?? 0)
  if (declared > MAX_BODY_BYTES) throw new HttpError(413, 'PAYLOAD_TOO_LARGE', '요청이 너무 큽니다. 첨부 이미지를 줄여 주세요.')
  const text = await req.text()
  if (text.length > MAX_BODY_BYTES) throw new HttpError(413, 'PAYLOAD_TOO_LARGE', '요청이 너무 큽니다. 첨부 이미지를 줄여 주세요.')
  try {
    const parsed = JSON.parse(text || '{}')
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object')
    return parsed as Record<string, unknown>
  } catch {
    throw new HttpError(400, 'INVALID_JSON', '요청 형식이 올바르지 않습니다.')
  }
}

/* ---------- Limits ---------- */

async function take(bucket: string, windowSeconds: number, max: number): Promise<boolean> {
  const { data, error } = await db.rpc('ws_take_rate_limit', {
    p_bucket: bucket,
    p_window_seconds: windowSeconds,
    p_max: max,
  })
  if (error) {
    console.error('[igno-workday] rate limit check failed:', error.message)
    // Fail closed: without the counter there is no limit, so nothing runs
    throw new HttpError(503, 'RATE_LIMIT_UNAVAILABLE', '잠시 후 다시 시도해 주세요.')
  }
  return data === true
}

async function limit(bucket: string, windowSeconds: number, max: number, message: string): Promise<void> {
  if (!(await take(bucket, windowSeconds, max))) throw new HttpError(429, 'RATE_LIMITED', message)
}

/** Whether this call may use the AI; when not, the caller uses template text. */
async function aiAllowed(user: { id: string; isAnonymous: boolean }): Promise<boolean> {
  if (!aiProvider()) return false
  if (!(await take(`ai:user:${user.id}`, 600, LIMITS.aiPerUserPerTenMinutes))) return false
  if (user.isAnonymous && !(await take('ai:guests', 86_400, LIMITS.aiGuestsPerDay))) return false
  return await take('ai:all', 86_400, LIMITS.aiPerDay)
}

/* ---------- Auth ---------- */

async function authenticate(req: Request): Promise<{ id: string; isAnonymous: boolean }> {
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim()
  if (!token || token.split('.').length !== 3) {
    throw new HttpError(401, 'AUTH_REQUIRED', '로그인 정보가 없습니다. 페이지를 새로 고친 뒤 다시 시도해 주세요.')
  }
  const { data, error } = await db.auth.getUser(token)
  if (error || !data?.user) {
    throw new HttpError(401, 'AUTH_REQUIRED', '로그인이 만료되었습니다. 페이지를 새로 고친 뒤 다시 시도해 주세요.')
  }
  return { id: data.user.id, isAnonymous: Boolean(data.user.is_anonymous) }
}

/* ---------- Records ---------- */

interface SessionRow {
  id: string
  user_id: string
  track_id: TrackId
  candidate_name: string
  exam: EntranceExamResult
  starting_level: CompetencyLevel
  starting_xp: number
  twist_after_step: 1 | 2 | 3
  twist_minute: number
  twist_unlocked: boolean
  twist_acknowledged: boolean
  virtual_minute: number
  clock_at: string
  difficulty: DifficultyMode
  status: 'active' | 'completed'
  created_at: string
}

interface EventRow {
  id: number
  created_at: string
  category: ProcessLogEntry['category']
  task_id: string | null
  virtual_time: string
  stage_label: string
  title: string
  detail: string
  status: ProcessLogEntry['status'] | null
  source: 'server' | 'candidate'
}

interface StoredAnswer {
  selectedOptionIds: string[]
  rationale: string
  deliverableNotes: string
  sales?: WorkdaySubmitAnswer['sales']
  image: { fileName: string; width: number; height: number; mimeType: string } | null
}

interface SubmissionRow {
  id: string
  task_id: string
  attempt: number
  level: CompetencyLevel
  virtual_time: string
  answer: StoredAnswer
  grading: GradingResult
  review: LeadReview
  verdict: 'PASS' | 'REVISE'
  created_at: string
}

interface MessageRow {
  id: number
  task_id: string
  role: 'candidate' | 'lead'
  content: string
  tagged_hint: string | null
  virtual_time: string
  created_at: string
}

interface SkipRow {
  id: string
  task_id: string
  submission_id: string
  attempt: number
  virtual_time: string
  advice: SkipAdvice
  created_at: string
}

interface CertificateRow {
  code: string
  session_id: string
  candidate_name: string
  track_id: TrackId
  overall_grade: IgniumReport['overallGrade']
  average_scores: CompetencyScores
  report: IgniumReport
  issued_at: string
}

interface Records {
  session: SessionRow
  track: DesignerTrack
  tasks: TaskScenario[]
  events: EventRow[]
  submissions: SubmissionRow[]
  messages: MessageRow[]
  skips: SkipRow[]
  certificate: CertificateRow | null
}

function must<T>(result: { data: T | null; error: { message: string } | null }, what: string): T {
  if (result.error) {
    console.error(`[igno-workday] ${what}:`, result.error.message)
    throw new HttpError(500, 'DB_ERROR', '기록을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.')
  }
  return result.data as T
}

async function loadRecords(sessionId: unknown, userId: string): Promise<Records> {
  if (typeof sessionId !== 'string' || !UUID.test(sessionId)) {
    throw new HttpError(400, 'INVALID_SESSION', '근무 세션 정보가 올바르지 않습니다.')
  }
  const session = must<SessionRow | null>(
    await db.from('ws_sessions').select('*').eq('id', sessionId).eq('user_id', userId).maybeSingle(),
    'load session',
  )
  if (!session) throw new HttpError(404, 'SESSION_NOT_FOUND', '이 근무 기록을 찾을 수 없습니다. 새로 출근해 주세요.')
  const [events, submissions, messages, skips, certificate] = await Promise.all([
    db.from('ws_events').select('*').eq('session_id', sessionId).order('id'),
    db.from('ws_submissions').select('*').eq('session_id', sessionId).order('created_at'),
    db.from('ws_messages').select('*').eq('session_id', sessionId).order('id'),
    db.from('ws_skips').select('*').eq('session_id', sessionId).order('created_at'),
    db.from('ws_certificates').select('*').eq('session_id', sessionId).maybeSingle(),
  ])
  const track = DESIGNER_TRACKS[session.track_id]
  return {
    session,
    track,
    // Each task as the chosen difficulty shapes it, so grading uses exactly what the page shows
    tasks: orderedTasks(track, session.twist_after_step).map((t) => taskForDifficulty(t, session.difficulty)),
    events: must<EventRow[]>(events, 'load events') ?? [],
    submissions: must<SubmissionRow[]>(submissions, 'load submissions') ?? [],
    messages: must<MessageRow[]>(messages, 'load messages') ?? [],
    skips: must<SkipRow[]>(skips, 'load skips') ?? [],
    certificate: must<CertificateRow | null>(certificate, 'load certificate'),
  }
}

function progressSteps(r: Pick<Records, 'messages' | 'submissions' | 'tasks'>): ProgressStep[] {
  const steps: ProgressStep[] = [
    ...r.messages.filter((m) => m.role === 'candidate').map((m) => ({ kind: 'question' as const, at: m.created_at })),
    ...r.submissions
      .filter((s) => s.verdict === 'PASS')
      .map((s) => ({
        kind: 'pass' as const,
        at: s.created_at,
        taskId: s.task_id,
        attempt: s.attempt,
        isTwist: Boolean(r.tasks.find((t) => t.id === s.task_id)?.isTwist),
        salesEval: s.grading.salesEval,
      })),
  ]
  return steps.sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
}

function gamificationOf(r: Pick<Records, 'session' | 'messages' | 'submissions' | 'tasks'>) {
  return buildGamification(
    r.session.exam,
    progressSteps(r),
    r.tasks.map((t) => t.id),
  )
}

function skipOf(k: SkipRow, submissions: SubmissionRow[]): TaskSkip {
  const basis = submissions.find((x) => x.id === k.submission_id)
  return {
    taskId: k.task_id,
    skippedAt: k.created_at,
    virtualTime: k.virtual_time,
    basedOnAttempt: k.attempt,
    scores: basis?.grading.scores ?? { problemDefinition: 0, visualCraft: 0, designRationale: 0, communication: 0 },
    advice: k.advice,
  }
}

function toState(r: Records): WorkdayState {
  const submissions: Record<string, TaskSubmission[]> = {}
  for (const s of r.submissions) {
    ;(submissions[s.task_id] ??= []).push({
      id: s.id,
      taskId: s.task_id,
      attempt: s.attempt,
      ...(s.grading.difficulty ? { difficulty: s.grading.difficulty } : {}),
      submittedAt: s.created_at,
      virtualTime: s.virtual_time,
      selectedOptionIds: s.answer.selectedOptionIds,
      checkedConstraints: [],
      rationale: s.answer.rationale,
      deliverableNotes: s.answer.deliverableNotes,
      attachedImage: null,
      ...(s.grading.salesEval ? { salesEval: s.grading.salesEval } : {}),
      review: s.review,
    })
  }
  const chat: Record<string, ChatMessage[]> = {}
  for (const m of r.messages) {
    ;(chat[m.task_id] ??= []).push({
      id: `msg-${m.id}`,
      taskId: m.task_id,
      role: m.role,
      content: m.content,
      ...(m.tagged_hint ? { taggedHint: m.tagged_hint } : {}),
      timestamp: m.created_at,
      virtualTime: m.virtual_time,
    })
  }
  return {
    sessionId: r.session.id,
    trackId: r.session.track_id,
    candidateName: r.session.candidate_name,
    status: r.session.status,
    startedAt: r.session.created_at,
    exam: r.session.exam,
    twist: {
      afterStep: r.session.twist_after_step,
      minute: r.session.twist_minute,
      unlocked: r.session.twist_unlocked,
      acknowledged: r.session.twist_acknowledged,
    },
    virtualMinute: shownMinute(r),
    difficulty: r.session.difficulty ?? 'normal',
    events: r.events.map((e) => ({
      id: `ev-${e.id}`,
      timestamp: e.created_at,
      virtualTime: e.virtual_time,
      stageLabel: e.stage_label,
      category: e.category,
      title: e.title,
      detail: e.detail,
      ...(e.status ? { status: e.status } : {}),
      source: e.source,
    })),
    submissions,
    skips: Object.fromEntries(r.skips.map((k) => [k.task_id, skipOf(k, r.submissions)])),
    chat,
    gamification: gamificationOf(r),
    certificate: r.certificate?.report ?? null,
  }
}

type NewEvent = {
  category: ProcessLogEntry['category']
  virtual_time: string
  stage_label: string
  title: string
  detail?: string
  status?: ProcessLogEntry['status']
  task_id?: string | null
  source?: 'server' | 'candidate'
}

async function addEvents(session: Pick<SessionRow, 'id' | 'user_id'>, events: NewEvent[]): Promise<void> {
  if (!events.length) return
  must(
    await db.from('ws_events').insert(
      events.map((e) => ({
        session_id: session.id,
        user_id: session.user_id,
        category: e.category,
        task_id: e.task_id ?? null,
        virtual_time: e.virtual_time,
        stage_label: e.stage_label.slice(0, 120),
        title: e.title.slice(0, 300),
        detail: (e.detail ?? '').slice(0, 2000),
        status: e.status ?? null,
        source: e.source ?? 'server',
      })),
    ),
    'insert events',
  )
}

/** The workday clock: one virtual minute per 45 real seconds since the clock was last set. */
const SECONDS_PER_VIRTUAL_MINUTE = 45

function clockMinute(s: Pick<SessionRow, 'virtual_minute' | 'clock_at'>): number {
  const elapsed = Math.floor((Date.now() - Date.parse(s.clock_at)) / (SECONDS_PER_VIRTUAL_MINUTE * 1000))
  return Math.min(540, s.virtual_minute + Math.max(0, elapsed))
}

async function updateSession(id: string, patch: Partial<SessionRow> & { completed_at?: string }): Promise<void> {
  // Setting the minute restarts the clock from it
  const row = patch.virtual_minute === undefined ? patch : { ...patch, clock_at: new Date().toISOString() }
  must(await db.from('ws_sessions').update(row).eq('id', id), 'update session')
}

/** A task is closed once it passed or was skipped: the next one opens either way. */
function isClosed(status: TaskStatus | undefined): boolean {
  return status === 'PASS' || status === 'SKIPPED'
}

/** Mirrors the page's task board: what the candidate may work on now. */
function taskStatuses(r: Pick<Records, 'tasks' | 'submissions' | 'session' | 'skips'>): Record<string, TaskStatus> {
  const map: Record<string, TaskStatus> = {}
  r.tasks.forEach((task, idx) => {
    const subs = r.submissions.filter((s) => s.task_id === task.id)
    const latest = subs[subs.length - 1]
    if (subs.some((s) => s.verdict === 'PASS')) map[task.id] = 'PASS'
    else if (r.skips.some((k) => k.task_id === task.id)) map[task.id] = 'SKIPPED'
    else if (latest) map[task.id] = 'REVISE'
    else if (idx === 0) map[task.id] = 'PENDING'
    else if (task.isTwist && r.session.twist_acknowledged) map[task.id] = 'PENDING'
    else if (!isClosed(map[r.tasks[idx - 1].id])) map[task.id] = 'LOCKED'
    else if (task.isTwist && !r.session.twist_acknowledged) map[task.id] = 'LOCKED'
    else map[task.id] = 'PENDING'
  })
  return map
}

function secureRandom(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32
}

function newCertificateCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16)) // 16 × 5 bits = 80 bits
  const chars = Array.from(bytes, (b) => CROCKFORD[b & 31]).join('')
  return `IGN-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}-${chars.slice(12, 16)}`
}

/** The four scores under the names this track's certificate and feedback use for them. */
function competencyLine(track: DesignerTrack, scores: CompetencyScores): string {
  const names = track.competencyLabels
  const name = (key: keyof CompetencyScores, fallback: string) => (names?.[key] ?? fallback).replace(/\s*·\s*/g, '·')
  return [
    `${name('problemDefinition', '문제 해석·논리')} ${scores.problemDefinition}`,
    `${name('visualCraft', '시각 완성도·사용성')} ${scores.visualCraft}`,
    `${name('designRationale', '핸드오프·위생')} ${scores.designRationale}`,
    `${name('communication', '소통·돌발 대응')} ${scores.communication}`,
  ].join(', ')
}

/** The task the candidate is on: the first one not yet closed (the last one once all are). */
function openTaskIndex(r: Pick<Records, 'tasks' | 'submissions' | 'session' | 'skips'>): number {
  const statuses = taskStatuses(r)
  const idx = r.tasks.findIndex((t) => !isClosed(statuses[t.id]))
  return idx === -1 ? r.tasks.length - 1 : idx
}

/**
 * The minute an entry of this task carries: the running clock (or a later minute asked for),
 * held inside the task's window and never behind the last recorded minute. See `stampMinute`.
 */
function taskMinute(r: Pick<Records, 'tasks' | 'session'>, taskIndex: number, wanted?: number, notBefore?: number): number {
  const s = r.session
  return stampMinute(
    wanted ?? clockMinute(s),
    Math.max(s.virtual_minute, notBefore ?? 0),
    taskWindow(r.tasks, taskIndex, s.twist_minute),
  )
}

/** The clock the page shows, held to the task the candidate is on. */
function shownMinute(r: Pick<Records, 'tasks' | 'submissions' | 'session' | 'skips'>): number {
  if (r.session.status !== 'active') return clockMinute(r.session)
  return taskMinute(r, openTaskIndex(r))
}

function stageOf(task: TaskScenario, twistMinute: number): string {
  return `${task.isTwist ? formatVirtualTime(twistMinute) : task.timeSlot} ${task.shortLabel}`
}

/* ---------- Routes ---------- */

async function startSession(userId: string, body: Record<string, unknown>) {
  const trackId = String(body.trackId ?? '') as TrackId
  if (!(trackId in DESIGNER_TRACKS)) throw new HttpError(400, 'INVALID_TRACK', '트랙을 다시 골라 주세요.')
  await limit(`start:${userId}`, 86_400, LIMITS.startsPerUserPerDay, '오늘은 출근 횟수를 모두 썼어요. 내일 다시 시도해 주세요.')
  const track = DESIGNER_TRACKS[trackId]
  const candidateName = sanitizeName(body.candidateName)

  // The exam is scored here from the answers; a page-side score is never taken
  const examBody = body.exam as { answers?: unknown } | null | undefined
  let exam: EntranceExamResult
  if (examBody && Array.isArray(examBody.answers)) {
    const total = ENTRANCE_EXAMS[trackId].length
    if (examBody.answers.length > total) throw new HttpError(400, 'INVALID_EXAM', '입사시험 답안이 올바르지 않습니다.')
    const picks = examBody.answers.map((a) => (Number.isInteger(a) && (a as number) >= -1 && (a as number) < 10 ? (a as number) : -1))
    exam = evaluateEntranceExam(trackId, picks)
  } else {
    exam = createSkippedExamResult(trackId)
  }
  const start = buildGamification(exam, [], [])
  const twist = rollTwist(secureRandom)
  const difficulty: DifficultyMode = isDifficultyMode(body.difficulty) ? body.difficulty : 'normal'

  const session = must<SessionRow>(
    await db
      .from('ws_sessions')
      .insert({
        user_id: userId,
        track_id: trackId,
        candidate_name: candidateName,
        exam,
        starting_level: start.startingLevel,
        starting_xp: start.xp,
        twist_after_step: twist.twistTriggerAfterStep,
        twist_minute: twist.twistTimeMinutes,
        difficulty,
      })
      .select('*')
      .single(),
    'insert session',
  )
  const profile = getLevelProfile(start.startingLevel)
  const firstTask = orderedTasks(track, session.twist_after_step)[0]
  await addEvents(session, [
    ...(exam.skipped
      ? []
      : [
          {
            category: 'CLOCK_IN' as const,
            virtual_time: '08:45',
            stage_label: '입사시험 · 레벨 배정',
            title: `${track.title} 입사시험 완료: ${exam.score}점 (${profile.code} ${profile.title} 배정)`,
            detail: `${exam.correctCount}/${exam.totalCount}문항 정답 · 시작 ${start.xp} XP · 뱃지 ${start.badges.length}개 획득`,
            status: 'PASS' as const,
          },
        ]),
    {
      category: 'CLOCK_IN',
      virtual_time: '09:00',
      stage_label: '출근 완료',
      title: `${candidateName} ${profile.title}(${profile.code}) 출근 완료 (${track.title})`,
      detail: `${track.company} · ${track.teamName} 배정 (${track.leadName} ${track.leadTitle}) · 채점 난이도 ${getDifficultyMode(difficulty).label}`,
      status: 'PASS',
    },
    {
      category: 'BRIEF',
      virtual_time: '09:02',
      stage_label: `${firstTask.timeSlot} ${firstTask.shortLabel}`,
      title: '오전 브리프 수신 및 열람',
      detail: firstTask.subject,
      status: 'PENDING',
      task_id: firstTask.id,
    },
  ])
  return { state: toState(await loadRecords(session.id, userId)) }
}

async function sessionAction(userId: string, body: Record<string, unknown>) {
  const r = await loadRecords(body.sessionId, userId)
  const s = r.session
  const twistTask = r.tasks.find((t) => t.isTwist)
  const action = String(body.action ?? '')
  // The clock of the task the candidate is on, so time away from the page does not run the day out
  const now = taskMinute(r, openTaskIndex(r))

  if (action === 'twist-acknowledge') {
    if (!twistTask || !s.twist_unlocked) throw new HttpError(409, 'TWIST_LOCKED', '아직 돌발 업무가 도착하지 않았어요.')
    if (!s.twist_acknowledged) {
      const twistLabel = formatVirtualTime(s.twist_minute)
      const opened = taskMinute(r, r.tasks.indexOf(twistTask), Math.max(clockMinute(s), s.twist_minute + 2))
      await updateSession(s.id, {
        twist_acknowledged: true,
        virtual_minute: opened,
      })
      await addEvents(s, [
        {
          category: 'TWIST',
          virtual_time: formatVirtualTime(opened),
          stage_label: `${twistLabel} 돌발 업무`,
          title: '긴급 돌발 브리프 확인 및 대응 착수',
          detail: twistTask.subject,
          status: 'PENDING',
          task_id: twistTask.id,
        },
      ])
    }
  } else if (action === 'twist-trigger') {
    if (twistTask && !s.twist_unlocked) {
      const minute = Math.min(535, Math.max(now, 240))
      const label = formatVirtualTime(minute)
      await updateSession(s.id, { twist_minute: minute, twist_unlocked: true, twist_acknowledged: false })
      await addEvents(s, [
        {
          category: 'TWIST',
          virtual_time: label,
          stage_label: `${label} 돌발 업무`,
          title: `${label} 긴급 돌발 이슈 발생`,
          detail: twistTask.twistBannerTitle || twistTask.subject,
          status: 'REVISE',
          task_id: twistTask.id,
        },
      ])
    }
  } else if (action === 'set-difficulty') {
    // The pass line is chosen once, when clocking in, and goes on the certificate as chosen
    throw new HttpError(409, 'DIFFICULTY_LOCKED', '난이도는 출근할 때 정하고, 근무 중에는 바꿀 수 없어요.')
  } else if (action === 'note') {
    const title = String(body.title ?? '').trim().slice(0, 120)
    const detail = String(body.detail ?? '').trim().slice(0, 500)
    if (!title) throw new HttpError(400, 'INVALID_NOTE', '기록할 내용을 적어 주세요.')
    if (r.events.filter((e) => e.source === 'candidate').length >= LIMITS.notesPerSession) {
      throw new HttpError(429, 'RATE_LIMITED', '이 근무에서 남길 수 있는 메모를 모두 썼어요.')
    }
    const vTime = formatVirtualTime(now)
    await addEvents(s, [
      { category: 'BRIEF', virtual_time: vTime, stage_label: `${vTime} 데이터 정제`, title, detail, status: 'PASS', source: 'candidate' },
    ])
  } else {
    throw new HttpError(400, 'INVALID_ACTION', '알 수 없는 요청입니다.')
  }
  return { state: toState(await loadRecords(s.id, userId)) }
}

function readAnswer(raw: unknown): { answer: WorkdaySubmitAnswer; image: WorkdaySubmitAnswer['image'] } {
  const a = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const rationale = typeof a.rationale === 'string' ? a.rationale : ''
  const deliverableNotes = typeof a.deliverableNotes === 'string' ? a.deliverableNotes : ''
  if (rationale.length > MAX_RATIONALE) {
    throw new HttpError(400, 'INVALID_PAYLOAD', `판단 근거는 ${MAX_RATIONALE.toLocaleString()}자 이하로 적어 주세요.`)
  }
  if (deliverableNotes.length > MAX_NOTES) {
    throw new HttpError(400, 'INVALID_PAYLOAD', `산출물 메모는 ${MAX_NOTES.toLocaleString()}자 이하로 적어 주세요.`)
  }
  const selectedOptionIds = Array.isArray(a.selectedOptionIds)
    ? a.selectedOptionIds.filter((id): id is string => typeof id === 'string').slice(0, 10)
    : []
  const salesRaw = (a.sales && typeof a.sales === 'object' ? a.sales : {}) as Record<string, unknown>
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
  const sales = {
    selectedTargetIds: Array.isArray(salesRaw.selectedTargetIds)
      ? salesRaw.selectedTargetIds.filter((id): id is string => typeof id === 'string').slice(0, 50)
      : [],
    proposedPrice: num(salesRaw.proposedPrice),
    discountRate: num(salesRaw.discountRate),
    submittedRoiPct: num(salesRaw.submittedRoiPct),
    numericValue: num(salesRaw.numericValue),
  }
  let image: WorkdaySubmitAnswer['image'] = null
  const img = a.image as Record<string, unknown> | null | undefined
  if (img && typeof img === 'object' && typeof img.base64 === 'string' && img.base64) {
    const mimeType = String(img.mimeType ?? '')
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
      throw new HttpError(400, 'INVALID_IMAGE', 'JPG, PNG, WebP 이미지만 첨부할 수 있어요.')
    }
    if (img.base64.length > MAX_IMAGE_BASE64 || !/^[A-Za-z0-9+/]+=*$/.test(img.base64)) {
      throw new HttpError(413, 'IMAGE_TOO_LARGE', '첨부 이미지 용량이 너무 큽니다. 해상도를 줄여 다시 올려 주세요.')
    }
    image = {
      base64: img.base64,
      mimeType,
      fileName: String(img.fileName ?? 'image').slice(0, 120),
      width: Math.max(0, Math.min(20_000, Math.round(Number(img.width) || 0))),
      height: Math.max(0, Math.min(20_000, Math.round(Number(img.height) || 0))),
    }
  }
  return { answer: { selectedOptionIds, rationale, deliverableNotes, sales }, image }
}

async function submitTask(userId: string, body: Record<string, unknown>, mayUseAi: () => Promise<boolean>) {
  const r = await loadRecords(body.sessionId, userId)
  const s = r.session
  if (s.status !== 'active') throw new HttpError(409, 'SESSION_CLOSED', '이미 퇴근한 근무입니다.')
  const taskIndex = r.tasks.findIndex((t) => t.id === body.taskId)
  const task = r.tasks[taskIndex]
  if (!task) throw new HttpError(400, 'INVALID_TASK', '과제를 찾을 수 없습니다.')
  const status = taskStatuses(r)[task.id]
  if (status === 'LOCKED') throw new HttpError(409, 'TASK_LOCKED', '앞 과제를 먼저 끝내야 이 과제를 낼 수 있어요.')
  if (status === 'PASS') throw new HttpError(409, 'TASK_PASSED', '이미 승인된 과제입니다.')
  if (status === 'SKIPPED') throw new HttpError(409, 'TASK_SKIPPED', '건너뛴 과제는 다시 제출할 수 없어요.')

  const previous = r.submissions.filter((x) => x.task_id === task.id)
  if (previous.length >= LIMITS.attemptsPerTask) {
    throw new HttpError(429, 'RATE_LIMITED', '이 과제의 제출 횟수를 모두 썼어요.')
  }
  const attempt = previous.length + 1
  const { answer, image } = readAnswer(body.answer)
  const before = gamificationOf(r)
  const level = before.currentLevel
  const category = r.track.category ?? 'design'

  const grading = gradeSubmission(
    {
      selectedOptionIds: answer.selectedOptionIds,
      rationale: answer.rationale,
      deliverableNotes: answer.deliverableNotes,
      hasImage: Boolean(image),
      sales: answer.sales,
    },
    {
      task,
      category,
      level,
      attempt,
      questionsOnTask: r.messages.filter((m) => m.task_id === task.id && m.role === 'candidate').length,
      previousImprovements: previous.at(-1)?.review.improvements,
      hint: getTaskLevelHint(task.id, level),
      mode: s.difficulty ?? 'normal',
    },
  )

  let ai: { data: unknown; modelUsed: string } | null = null
  if (await mayUseAi()) {
    const { system, prompt } = buildReviewPrompt({
      track: r.track,
      task,
      level,
      attempt,
      candidateName: s.candidate_name,
      answer: { ...answer, hasImage: Boolean(image) },
      grading,
      image: image ? { fileName: image.fileName, width: image.width, height: image.height } : null,
      previousImprovements: previous.at(-1)?.review.improvements,
    })
    ai = await generateJson({
      system,
      prompt,
      schema: REVIEW_SCHEMA,
      image: image ? { base64: image.base64, mimeType: image.mimeType } : null,
    })
  }
  const review = finaliseReview(ai?.data, task, grading, Boolean(image), ai?.modelUsed ?? 'rules-template')

  // Sent in, then judged: both inside this task's stretch of the day, the verdict never before
  // the submission. A pass then moves the clock on to the next task's slot
  const scheduledStart = getScheduledMinute(task, s.twist_minute)
  const submitMinute = taskMinute(r, taskIndex, Math.max(clockMinute(s), scheduledStart + 18))
  const reviewMinute = taskMinute(
    r,
    taskIndex,
    grading.verdict === 'PASS' ? submitMinute + 8 : Math.max(submitMinute + 12, scheduledStart + 30),
    submitMinute,
  )
  const nextMinute = grading.verdict === 'PASS' ? closedTaskMinute(r, taskIndex, reviewMinute) : reviewMinute

  const stored: StoredAnswer = {
    selectedOptionIds: answer.selectedOptionIds,
    rationale: answer.rationale,
    deliverableNotes: answer.deliverableNotes,
    ...(category !== 'design' ? { sales: answer.sales } : {}),
    image: image ? { fileName: image.fileName, width: image.width, height: image.height, mimeType: image.mimeType } : null,
  }
  const inserted = await db
    .from('ws_submissions')
    .insert({
      session_id: s.id,
      user_id: s.user_id,
      task_id: task.id,
      attempt,
      level,
      virtual_time: formatVirtualTime(submitMinute),
      answer: stored,
      grading,
      review,
      verdict: grading.verdict,
    })
    .select('*')
    .single()
  if (inserted.error?.code === '23505') {
    throw new HttpError(409, 'ALREADY_SUBMITTED', '같은 제출이 이미 처리됐어요. 화면을 새로 고쳐 주세요.')
  }
  const row = must<SubmissionRow>(inserted, 'insert submission')

  const stage = stageOf(task, s.twist_minute)
  const options = task.options.filter((o) => answer.selectedOptionIds.includes(o.id))
  const events: NewEvent[] = [
    {
      category: 'SUBMIT',
      virtual_time: formatVirtualTime(submitMinute),
      stage_label: stage,
      title: `${attempt}차 ${category === 'marketing' ? '검수·기획 제출' : category === 'admin' ? '검수·기안 제출' : category === 'sales' ? '보고서·의사결정 제출' : '시안·의도 제출'}${image ? ' (첨부 이미지 포함)' : ''}`,
      // The choice in its own words: the option codes (MEDIATE A) mean nothing to someone reading the log
      detail: `선택안: ${options.map((o) => o.title).join(' / ') || '없음'} · 의도 ${answer.rationale.trim().length}자${grading.salesEval ? ` · ${grading.salesEval.summaryLine}` : ''}`,
      status: 'PENDING',
      task_id: task.id,
    },
    {
      category: 'REVIEW',
      virtual_time: formatVirtualTime(reviewMinute),
      stage_label: stage,
      title: `${r.track.leadName} ${r.track.leadTitle} 판정: ${grading.verdict} (${review.headline})`,
      detail: `역량 점수: ${competencyLine(r.track, grading.scores)} · 채점 ${grading.checks.filter((c) => c.passed).length}/${grading.checks.length} 통과`,
      status: grading.verdict,
      task_id: task.id,
    },
  ]
  const twistArrival = grading.verdict === 'PASS' ? twistArrivalEvent(r, taskIndex, reviewMinute) : null
  const unlockTwist = Boolean(twistArrival)
  const after = gamificationOf({ ...r, submissions: [...r.submissions, row] })
  if (after.currentLevel > before.currentLevel) {
    const from = getLevelProfile(before.currentLevel)
    const to = getLevelProfile(after.currentLevel)
    events.push({
      category: 'REVIEW',
      virtual_time: formatVirtualTime(reviewMinute),
      stage_label: '역량 레벨 승급',
      title: `${to.code} ${to.title} 승급 (${after.xp} XP 달성)`,
      detail: `${from.code} ${from.title}에서 한 단계 성장했습니다.`,
      status: 'PASS',
    })
  }
  // The twist arrives after everything this task recorded
  if (twistArrival) events.push(twistArrival)
  await addEvents(s, events)
  await updateSession(s.id, {
    virtual_minute: nextMinute,
    ...(unlockTwist ? { twist_unlocked: true } : {}),
  })
  return { state: toState(await loadRecords(s.id, userId)), review }
}

/** Where the clock goes once a task is closed (passed or skipped): the next task's slot. */
function closedTaskMinute(r: Pick<Records, 'tasks' | 'session'>, taskIndex: number, now: number): number {
  const nextTask = r.tasks[taskIndex + 1]
  return nextTask ? Math.max(now, getScheduledMinute(nextTask, r.session.twist_minute)) : 540
}

/** When closing this task opens the twist, the log entry for its arrival. */
function twistArrivalEvent(r: Pick<Records, 'tasks' | 'session'>, taskIndex: number, notBefore: number): NewEvent | null {
  const nextTask = r.tasks[taskIndex + 1]
  if (!nextTask?.isTwist || r.session.twist_unlocked) return null
  const label = formatVirtualTime(r.session.twist_minute)
  return {
    category: 'TWIST',
    // Its own minute, unless the entry before it already carries a later one
    virtual_time: formatVirtualTime(Math.max(r.session.twist_minute, notBefore)),
    stage_label: `${label} 돌발 업무`,
    title: `${label} 예고 없는 긴급 돌발 업무 도착`,
    detail: nextTask.twistBannerTitle || nextTask.subject,
    status: 'REVISE',
    task_id: nextTask.id,
  }
}

/**
 * Move past a task that was sent back. The task closes as it stands: its last submission's
 * grading counts on the certificate, it earns no XP, and the lead leaves advice on how it
 * would have passed. The next task opens as if this one had passed.
 */
async function skipTask(userId: string, body: Record<string, unknown>, mayUseAi: () => Promise<boolean>) {
  const r = await loadRecords(body.sessionId, userId)
  const s = r.session
  if (s.status !== 'active') throw new HttpError(409, 'SESSION_CLOSED', '이미 퇴근한 근무입니다.')
  const taskIndex = r.tasks.findIndex((t) => t.id === body.taskId)
  const task = r.tasks[taskIndex]
  if (!task) throw new HttpError(400, 'INVALID_TASK', '과제를 찾을 수 없습니다.')
  const status = taskStatuses(r)[task.id]
  if (status === 'SKIPPED') return { state: toState(r) }
  if (status === 'PASS') throw new HttpError(409, 'TASK_PASSED', '이미 승인된 과제입니다.')
  if (status !== 'REVISE') {
    throw new HttpError(409, 'NOTHING_TO_SKIP', '한 번 이상 제출해 수정 요청을 받은 과제만 건너뛸 수 있어요.')
  }

  const basis = r.submissions.filter((x) => x.task_id === task.id).at(-1)!
  const nextTask = r.tasks[taskIndex + 1] ?? null
  const adviceInput: SkipAdvicePromptInput = {
    track: r.track,
    task,
    level: basis.level,
    candidateName: s.candidate_name,
    attempt: basis.attempt,
    answer: basis.answer,
    grading: basis.grading,
    nextTask,
  }
  let ai: { data: unknown; modelUsed: string } | null = null
  if (await mayUseAi()) {
    const { system, prompt } = buildSkipAdvicePrompt(adviceInput)
    ai = await generateJson({ system, prompt, schema: SKIP_ADVICE_SCHEMA, fast: true })
  }
  const advice = finaliseSkipAdvice(ai?.data, adviceInput, ai?.modelUsed ?? 'rules-template')

  const now = taskMinute(r, taskIndex)
  const vTime = formatVirtualTime(now)
  const inserted = await db.from('ws_skips').insert({
    session_id: s.id,
    user_id: s.user_id,
    task_id: task.id,
    submission_id: basis.id,
    attempt: basis.attempt,
    virtual_time: vTime,
    advice,
  })
  // Skipped by a parallel request a moment ago: hand back what is recorded
  if (inserted.error?.code === '23505') return { state: toState(await loadRecords(s.id, userId)) }
  must(inserted, 'insert skip')

  const avg = Math.round(
    (basis.grading.scores.problemDefinition +
      basis.grading.scores.visualCraft +
      basis.grading.scores.designRationale +
      basis.grading.scores.communication) /
      4,
  )
  const events: NewEvent[] = [
    {
      category: 'SKIP',
      virtual_time: vTime,
      stage_label: stageOf(task, s.twist_minute),
      title: `${task.shortLabel} 단계 건너뜀 (${basis.attempt}차 제출 결과로 마무리)`,
      detail: `승인 전 다음 업무로 이동 · ${basis.attempt}차 역량 점수 평균 ${avg}점 반영 · 남은 보완 ${advice.missed.length}건 · 팀장 조언 수신`,
      task_id: task.id,
    },
  ]
  const twistArrival = twistArrivalEvent(r, taskIndex, now)
  if (twistArrival) events.push(twistArrival)
  await addEvents(s, events)
  await updateSession(s.id, {
    virtual_minute: closedTaskMinute(r, taskIndex, now),
    ...(twistArrival ? { twist_unlocked: true } : {}),
  })
  return { state: toState(await loadRecords(s.id, userId)) }
}

async function askLead(userId: string, body: Record<string, unknown>, mayUseAi: () => Promise<boolean>) {
  const r = await loadRecords(body.sessionId, userId)
  const s = r.session
  const task = r.tasks.find((t) => t.id === body.taskId)
  if (!task) throw new HttpError(400, 'INVALID_TASK', '과제를 찾을 수 없습니다.')
  const question = typeof body.question === 'string' ? body.question.trim() : ''
  if (!question) throw new HttpError(400, 'INVALID_QUESTION', '질문 내용을 입력해 주세요.')
  if (question.length > MAX_QUESTION) {
    throw new HttpError(400, 'INVALID_QUESTION', `질문은 ${MAX_QUESTION.toLocaleString()}자 이하로 입력해 주세요.`)
  }
  if (r.messages.filter((m) => m.role === 'candidate').length >= LIMITS.questionsPerSession) {
    throw new HttpError(429, 'RATE_LIMITED', '이 근무에서 할 수 있는 질문을 모두 썼어요.')
  }

  let answer: { reply: string; taggedHint: string; modelUsed: string } | null = null
  if (await mayUseAi()) {
    const history = r.messages
      .filter((m) => m.task_id === task.id)
      .map((m) => ({ role: m.role, content: m.content }))
    const { system, prompt } = buildChatPrompt({ track: r.track, task, candidateName: s.candidate_name, question, history })
    const ai = await generateJson({ system, prompt, schema: CHAT_SCHEMA, fast: true })
    const text = ai ? finaliseChat(ai.data) : null
    if (ai && text) answer = { ...text, modelUsed: ai.modelUsed }
  }
  answer ??= offlineLeadReply({
    candidateName: s.candidate_name,
    trackCategory: r.track.category ?? 'design',
    task,
    question,
  })

  const taskIndex = r.tasks.indexOf(task)
  const now = taskMinute(r, taskIndex)
  const answered = taskMinute(r, taskIndex, now + 1, now)
  const asked = formatVirtualTime(now)
  must(
    await db.from('ws_messages').insert({
      session_id: s.id,
      user_id: s.user_id,
      task_id: task.id,
      role: 'candidate',
      content: question,
      virtual_time: asked,
    }),
    'insert question',
  )
  must(
    await db.from('ws_messages').insert({
      session_id: s.id,
      user_id: s.user_id,
      task_id: task.id,
      role: 'lead',
      content: answer.reply,
      tagged_hint: answer.taggedHint || null,
      virtual_time: formatVirtualTime(answered),
      model_used: answer.modelUsed,
    }),
    'insert reply',
  )
  await addEvents(s, [
    {
      category: 'QUESTION',
      virtual_time: asked,
      stage_label: stageOf(task, s.twist_minute),
      title: '팀장에게 실무 제약조건 질의',
      detail: question,
      task_id: task.id,
    },
  ])
  await updateSession(s.id, { virtual_minute: answered })
  return { state: toState(await loadRecords(s.id, userId)), reply: answer }
}

async function issueCertificate(userId: string, body: Record<string, unknown>, mayUseAi: () => Promise<boolean>) {
  const r = await loadRecords(body.sessionId, userId)
  if (r.certificate) return { state: toState(r) }
  const s = r.session
  const statuses = taskStatuses(r)
  if (!r.tasks.every((t) => isClosed(statuses[t.id]))) {
    throw new HttpError(409, 'NOT_FINISHED', '모든 과제를 승인받거나 건너뛰어야 인증서를 받을 수 있어요.')
  }

  // Each task counts with its passing submission, or for a skipped task the one it was skipped on
  const skipOfTask = (taskId: string) => r.skips.find((k) => k.task_id === taskId)
  const passReviews = r.tasks.map((t) => {
    const skip = skipOfTask(t.id)
    return skip && statuses[t.id] === 'SKIPPED'
      ? r.submissions.find((x) => x.id === skip.submission_id)!
      : r.submissions.filter((x) => x.task_id === t.id && x.verdict === 'PASS').at(-1)!
  })
  const avg = averageScores(passReviews.map((x) => x.grading.scores))
  const grade = overallGradeFor(avg)
  // The line the tasks were graded on. Since the difficulty is fixed at clock-in this is the
  // session's own; a workday begun before that could still change it, even after its last task
  const difficulty = lowestDifficulty(passReviews.map((x) => x.grading.difficulty))
  const twistLabel = formatVirtualTime(s.twist_minute)
  const input: IgniumPromptInput = {
    track: r.track,
    candidateName: s.candidate_name,
    averageScores: avg,
    overallGrade: grade,
    twistLabel,
    clarificationCount: r.messages.filter((m) => m.role === 'candidate').length,
    revisionCount: r.submissions.filter((x) => x.verdict === 'REVISE').length,
    difficultyLabel: getDifficultyMode(difficulty).label,
    submissions: r.tasks.map((t, i) => ({
      taskId: t.id,
      label: `${t.isTwist ? twistLabel : t.timeSlot} ${t.shortLabel}`,
      attempts: passReviews[i].attempt,
      headline: passReviews[i].review.headline,
      checks: passReviews[i].grading.checks.filter((c) => !c.passed || statuses[t.id] !== 'SKIPPED').map((c) => c.message).slice(0, 4),
      ...(statuses[t.id] === 'SKIPPED' ? { skipped: true } : {}),
    })),
    logs: r.events.map((e) => ({
      virtualTime: e.virtual_time,
      stageLabel: e.stage_label,
      title: e.title,
      detail: e.detail,
      fromCandidate: e.source === 'candidate' || e.category === 'QUESTION',
    })),
  }

  let ai: { data: unknown; modelUsed: string } | null = null
  if (await mayUseAi()) {
    const { system, prompt } = buildIgniumPrompt(input)
    ai = await generateJson({ system, prompt, schema: IGNIUM_SCHEMA })
  }
  const text = finaliseIgnium(ai?.data, input)
  const issuedAt = new Date().toISOString()

  let code = ''
  for (let tries = 0; tries < 3 && !code; tries++) {
    const candidate = newCertificateCode()
    const report: IgniumReport = {
      certificateId: candidate,
      issuedAt,
      overallGrade: grade,
      ...text,
      twistTimeLabel: twistLabel,
      difficulty,
      skippedTasks: input.submissions
        .filter((x) => x.skipped)
        .map((x) => ({ taskId: x.taskId, label: x.label, basedOnAttempt: x.attempts })),
      modelUsed: ai?.modelUsed ?? 'rules-template',
    }
    const inserted = await db.from('ws_certificates').insert({
      code: candidate,
      session_id: s.id,
      user_id: s.user_id,
      candidate_name: s.candidate_name,
      track_id: s.track_id,
      overall_grade: grade,
      average_scores: avg,
      report,
      issued_at: issuedAt,
    })
    if (!inserted.error) code = candidate
    else if (inserted.error.code === '23505' && inserted.error.message.includes('session_id')) {
      // Issued by a parallel request a moment ago: hand that one back
      return { state: toState(await loadRecords(s.id, userId)) }
    } else if (inserted.error.code !== '23505') must(inserted, 'insert certificate')
  }
  if (!code) throw new HttpError(500, 'DB_ERROR', '인증서 번호를 만들지 못했습니다. 다시 시도해 주세요.')

  await addEvents(s, [
    {
      category: 'IGNIUM',
      virtual_time: '18:00',
      stage_label: '18:00 IGNIUM',
      title: `IGNIUM 인증서 발급 완료 (${code})`,
      // Counted with this entry, so it is the number the report's own log shows
      detail: `종합 등급 ${grade} · 서버 기록 ${r.events.length + 1}건 기준${r.skips.length ? ` · 건너뛴 과제 ${r.skips.length}개는 마지막 제출 점수 반영` : ''}`,
      status: 'PASS',
    },
  ])
  await updateSession(s.id, { status: 'completed', completed_at: issuedAt, virtual_minute: 540 })
  return { state: toState(await loadRecords(s.id, userId)) }
}

async function lookupCertificate(url: URL): Promise<{ status: number; body: CertificateLookup | { valid: false } }> {
  // Read the way Crockford base32 is meant to be read: O is 0, I and L are 1
  const typed = (url.searchParams.get('code') ?? '').toUpperCase().replace(/\s+/g, '')
  const body = typed.replace(/^IGN-?/, '').replace(/O/g, '0').replace(/[IL]/g, '1').replace(/-/g, '')
  const code = `IGN-${body.match(/.{1,4}/g)?.join('-') ?? ''}`
  if (!CERT_CODE.test(code)) return { status: 404, body: { valid: false } }
  const cert = must<CertificateRow | null>(
    await db.from('ws_certificates').select('*').eq('code', code).maybeSingle(),
    'lookup certificate',
  )
  if (!cert) return { status: 404, body: { valid: false } }
  const [subs, msgs, skips] = await Promise.all([
    db.from('ws_submissions').select('task_id, verdict').eq('session_id', cert.session_id),
    // Questions asked after clocking out are not part of what the certificate certifies
    db
      .from('ws_messages')
      .select('id', { count: 'exact', head: true })
      .eq('session_id', cert.session_id)
      .eq('role', 'candidate')
      .lte('created_at', cert.issued_at),
    db.from('ws_skips').select('id', { count: 'exact', head: true }).eq('session_id', cert.session_id),
  ])
  const rows = must<Array<{ task_id: string; verdict: string }>>(subs, 'lookup submissions') ?? []
  const track = DESIGNER_TRACKS[cert.track_id]
  return {
    status: 200,
    body: {
      valid: true,
      code: cert.code,
      candidateName: cert.candidate_name,
      trackId: cert.track_id,
      trackTitle: track.title,
      company: track.company,
      overallGrade: cert.overall_grade,
      averageScores: cert.average_scores,
      issuedAt: cert.issued_at,
      leadClosingNote: cert.report.leadClosingNote,
      tasksPassed: new Set(rows.filter((x) => x.verdict === 'PASS').map((x) => x.task_id)).size,
      tasksSkipped: skips.count ?? 0,
      difficulty: cert.report.difficulty ?? 'normal',
      revisions: rows.filter((x) => x.verdict === 'REVISE').length,
      questions: msgs.count ?? 0,
    },
  }
}

function routeOf(url: URL): string {
  return url.pathname
    .replace(/^\/(functions\/v1\/)?igno-workday/, '')
    .replace(/^\/+|\/+$/g, '')
    .toLowerCase()
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin')
  const cors = corsHeaders(origin)
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  const url = new URL(req.url)
  const route = routeOf(url)

  try {
    if (req.method === 'GET' && (route === '' || route === 'health')) {
      return json({ ok: true, service: 'igno-workday', ai: aiProvider() !== null }, 200, cors)
    }
    if (req.method === 'GET' && route === 'certificate') {
      await limit(`verify:${await clientIpKey(req)}`, 600, LIMITS.verifyPerIpPerTenMinutes, '조회가 너무 잦아요. 잠시 후 다시 시도해 주세요.')
      const found = await lookupCertificate(url)
      return json(found.body, found.status, cors)
    }
    if (req.method !== 'POST') throw new HttpError(405, 'METHOD_NOT_ALLOWED', '지원하지 않는 요청입니다.')

    // Only the site's own pages may call; a request without an Origin header is refused
    if (!originAllowed(origin)) throw new HttpError(403, 'ORIGIN_NOT_ALLOWED', '허용되지 않은 출처의 요청입니다.')
    await limit(`ip:${await clientIpKey(req)}`, 600, LIMITS.ipPerTenMinutes, '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.')
    const user = await authenticate(req)
    await limit(`user:${user.id}`, 600, LIMITS.userPerTenMinutes, '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.')
    const body = await readBody(req)
    const mayUseAi = () => aiAllowed(user)

    switch (route) {
      case 'session/start':
        return json(await startSession(user.id, body), 200, cors)
      case 'session/state': {
        const records = await loadRecords(body.sessionId, user.id)
        return json({ state: toState(records) }, 200, cors)
      }
      case 'session/action':
        return json(await sessionAction(user.id, body), 200, cors)
      case 'task/submit':
        return json(await submitTask(user.id, body, mayUseAi), 200, cors)
      case 'task/skip':
        return json(await skipTask(user.id, body, mayUseAi), 200, cors)
      case 'lead/ask':
        return json(await askLead(user.id, body, mayUseAi), 200, cors)
      case 'certificate/issue':
        return json(await issueCertificate(user.id, body, mayUseAi), 200, cors)
      default:
        throw new HttpError(404, 'NOT_FOUND', '요청한 API 경로를 찾을 수 없습니다.')
    }
  } catch (err) {
    if (err instanceof HttpError) {
      return json({ error: { code: err.code, message: err.message } }, err.status, cors)
    }
    console.error('[igno-workday] unexpected error:', err)
    return json({ error: { code: 'SERVER_ERROR', message: '서버에서 요청을 처리하지 못했습니다.' } }, 500, cors)
  }
})

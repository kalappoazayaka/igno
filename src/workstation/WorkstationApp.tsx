import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { Header } from '@/workstation/components/Header'
import { OnboardingView } from '@/workstation/components/OnboardingView'
import { JobFamilyView } from '@/workstation/components/JobFamilyView'
import { ExperienceModeView } from '@/workstation/components/ExperienceModeView'
import { EntranceExamView } from '@/workstation/components/EntranceExamView'
import { WorkspaceView } from '@/workstation/components/WorkspaceView'
import { ProcessLogView } from '@/workstation/components/ProcessLogView'
import { IgniumReportView } from '@/workstation/components/IgniumReportView'
import { VerifyCertificateView } from '@/workstation/components/VerifyCertificateView'
import { NewPasswordSheet, SignOutSheet } from '@/workstation/components/AccountSheets'
import { consumeAuthRedirect, signOut, type AuthSession } from '@/workstation/services/auth'
import { useAccount } from '@/workstation/services/useAccount'
import { taskForDifficulty } from '@/workstation/data/taskDifficulty'
import { DESIGNER_TRACKS } from '@/workstation/data/scenarios'
import {
  ApiClientError,
  askLead,
  checkServerHealth,
  fetchWorkday,
  issueCertificate,
  skipTask,
  startWorkday,
  submitTask,
  workdayAction,
  type WorkdayAction,
  type WorkdayOwner,
} from '@/workstation/services/api'
import type {
  AppView,
  ChatMessage,
  CompetencyScores,
  DifficultyMode,
  EntranceExamResult,
  SimulationSession,
  TaskDraft,
  TaskStatus,
  TrackCategory,
  TrackId,
  WorkdayState,
} from '@/workstation/types/simulation'
import { formatVirtualTime } from '@/workstation/utils/image'
import { attachLightField } from '@/lightField'

/*
 * The workstation page. The workday itself lives on the server (igno-workday): the process
 * log, verdicts, scores, XP and the certificate all come back from it, and the page shows
 * them as they are. What stays in this browser is only what the candidate is still writing
 * (drafts) and which task is open, plus a copy of the last state so a reload shows something
 * at once while the server is asked again.
 */

const STORAGE_KEY = 'igno_workday_session_v2'
/** Earlier versions kept the whole workday, and AI keys, in this browser. */
const LEGACY_KEYS = [
  'igno_designer_simulation_v1',
  'igno_browser_ai_provider_v1',
  'igno_browser_gemini_key_v1',
  'igno_browser_claude_key_v1',
]

// `?workstation&embed` is the inline preview on the intro page (section 03).
const IS_EMBEDDED = new URLSearchParams(window.location.search).has('embed')
const VERIFY_CODE = new URLSearchParams(window.location.search).get('verify')

const EMPTY_DRAFT: TaskDraft = {
  selectedOptionIds: [],
  checkedConstraints: [],
  rationale: '',
  deliverableNotes: '',
  attachedImage: null,
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

function clearLegacyStorage() {
  try {
    LEGACY_KEYS.forEach((key) => window.localStorage.removeItem(key))
  } catch {
    // Storage blocked: nothing to clear
  }
}

function loadSavedSession(): SimulationSession | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as SimulationSession
    if (!parsed?.serverSessionId || !parsed.trackId || !DESIGNER_TRACKS[parsed.trackId]) return null
    if (parsed.owner !== 'account' && parsed.owner !== 'guest') return null
    return parsed
  } catch {
    return null
  }
}

/** The page's session from the server's state, keeping drafts and the open task. */
function sessionFromState(state: WorkdayState, owner: WorkdayOwner, prev: SimulationSession | null): SimulationSession {
  const same = prev?.serverSessionId === state.sessionId
  const firstTaskId = DESIGNER_TRACKS[state.trackId].tasks[0].id
  return {
    serverSessionId: state.sessionId,
    owner,
    candidateName: state.candidateName,
    trackId: state.trackId,
    startedAt: state.startedAt,
    virtualMinutesFromNine: state.virtualMinute,
    activeTaskId: same ? prev.activeTaskId : firstTaskId,
    twistTriggerAfterStep: state.twist.afterStep,
    twistTimeMinutes: state.twist.minute,
    twistUnlocked: state.twist.unlocked,
    twistAcknowledged: state.twist.acknowledged,
    drafts: same ? prev.drafts : {},
    // Older servers send neither: the default pass line and nothing skipped
    difficulty: state.difficulty ?? 'normal',
    skips: state.skips ?? {},
    submissions: state.submissions,
    chatByTask: state.chat,
    logs: state.events,
    igniumReport: state.certificate,
    examResult: state.exam,
    gamification: state.gamification,
  }
}

/** Errors after which this browser's copy of the workday cannot be continued. */
function isLostSession(err: unknown): boolean {
  return err instanceof ApiClientError && ['SESSION_NOT_FOUND', 'INVALID_SESSION'].includes(err.code)
}

function errorView(err: unknown, fallback: string): { message: string; detail?: string } {
  if (err instanceof ApiClientError) return { message: err.message, detail: err.code }
  return { message: err instanceof Error ? err.message : fallback }
}

function getInitialTrackFromUrl(): TrackId | undefined {
  try {
    const raw = new URLSearchParams(window.location.search).get('track')
    if (raw && raw in DESIGNER_TRACKS) return raw as TrackId
  } catch {
    // Ignore URL parse issues
  }
  return undefined
}

function getInitialExperienceFromUrl(): { isExperience: boolean; role: TrackCategory } {
  try {
    const params = new URLSearchParams(window.location.search)
    const mode = params.get('mode')
    const role = params.get('role')
    if (mode === 'experience') {
      return {
        isExperience: true,
        role: role === 'sales' || role === 'admin' ? role : 'design',
      }
    }
  } catch {
    // Ignore URL parse issues
  }
  return { isExperience: false, role: 'design' }
}

/** The sub-role offered first when a family's experience leads into the real workday. */
const FIRST_TRACK_OF: Record<TrackCategory, TrackId> = {
  design: 'uiux',
  sales: 'sales-b2b',
  admin: 'admin-finance',
}

export default function App() {
  const [initialTrackId, setInitialTrackId] = useState<TrackId | undefined>(() => getInitialTrackFromUrl())
  /** Job family picked on the first onboarding step; a track in the URL implies it. */
  const [family, setFamily] = useState<TrackCategory | null>(() => {
    const id = getInitialTrackFromUrl()
    return id ? (DESIGNER_TRACKS[id]?.category ?? 'design') : null
  })
  const [session, setSession] = useState<SimulationSession | null>(() => loadSavedSession())
  const [pendingCandidate, setPendingCandidate] = useState<{ candidateName: string; trackId: TrackId } | null>(null)
  const [experienceRole, setExperienceRole] = useState<TrackCategory>(() => getInitialExperienceFromUrl().role)
  const [view, setView] = useState<AppView>(() => {
    if (loadSavedSession()) return 'workspace'
    return getInitialExperienceFromUrl().isExperience ? 'experience' : 'onboarding'
  })
  const [serverStatus, setServerStatus] = useState<{ ok: boolean; ai: boolean } | null>(null)
  const [isStarting, setIsStarting] = useState(false)

  const [isReviewLoading, setIsReviewLoading] = useState(false)
  const [reviewError, setReviewError] = useState<{ message: string; detail?: string } | null>(null)
  const [isChatLoading, setIsChatLoading] = useState(false)
  const [chatError, setChatError] = useState<string | null>(null)
  const [isIgniumLoading, setIsIgniumLoading] = useState(false)
  const [igniumError, setIgniumError] = useState<{ message: string; detail?: string } | null>(null)
  const [isSkipping, setIsSkipping] = useState(false)
  const [isDifficultySaving, setIsDifficultySaving] = useState(false)
  /** Why the last skip or difficulty change failed (shown beside those controls). */
  const [sideActionError, setSideActionError] = useState<string | null>(null)

  const account = useAccount()
  const [signOutOpen, setSignOutOpen] = useState(false)
  const [recoverySession, setRecoverySession] = useState<AuthSession | null>(null)
  const [accountNotice, setAccountNotice] = useState<{ tone: 'info' | 'error'; text: string } | null>(null)

  // The latest session, for handlers that run after an await
  const sessionRef = useRef(session)
  sessionRef.current = session

  // Glass panels catch a highlight under the pointer; track cards also tilt toward it.
  // Live mode follows the views React swaps in and out.
  useEffect(
    () =>
      attachLightField(document, {
        live: true,
        lit: '.ws-track, .ws-pass, .ws-card, .ws-choice, .ws-sheet',
        tilt: '.ws-track',
        tiltStrength: 4,
      }),
    [],
  )

  // Links from account emails come back with the session in the URL fragment.
  useEffect(() => {
    void consumeAuthRedirect().then((result) => {
      if (!result) return
      if (result.type === 'error') {
        setAccountNotice({ tone: 'error', text: result.message })
      } else if (result.type === 'recovery') {
        setRecoverySession(result.session)
      } else {
        setAccountNotice({
          tone: 'info',
          text: `메일 인증이 끝났어요. ${result.session.user.name} 님으로 로그인됐습니다.`,
        })
      }
    })
  }, [])

  const resetToOnboarding = useCallback(() => {
    setSession(null)
    setPendingCandidate(null)
    setReviewError(null)
    setChatError(null)
    setIgniumError(null)
    setFamily(null)
    setView('onboarding')
  }, [])

  /** Show the server's state for the workday this page is on. */
  const applyState = useCallback((state: WorkdayState, owner: WorkdayOwner) => {
    setSession((prev) => sessionFromState(state, owner, prev))
  }, [])

  /** A request failed because the server no longer has this workday for this sign-in. */
  const handleLostSession = useCallback(() => {
    resetToOnboarding()
    setAccountNotice({
      tone: 'error',
      text: '이 근무 기록을 서버에서 찾을 수 없어요. 로그인 상태가 바뀌었거나 기록이 지워졌을 수 있어요. 새로 출근해 주세요.',
    })
  }, [resetToOnboarding])

  const handleConfirmSignOut = (clearProgress: boolean) => {
    setSignOutOpen(false)
    void signOut()
    // A workday recorded under the account cannot go on without it
    if (clearProgress || session?.owner === 'account') resetToOnboarding()
    setAccountNotice({ tone: 'info', text: clearProgress ? '로그아웃하고 진행 기록을 지웠어요.' : '로그아웃했어요.' })
  }

  // Listen for track selection messages from parent overlay
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return
      if (event.data?.type === 'igno:select-track') {
        const nextId = event.data.trackId as TrackId | undefined
        if (nextId && nextId in DESIGNER_TRACKS) {
          setInitialTrackId(nextId)
          setFamily(DESIGNER_TRACKS[nextId].category ?? 'design')
          setSession((prev) => {
            if (!prev || prev.trackId === nextId) return prev
            return null
          })
          setView('onboarding')
        }
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  // Old copies of the workday and any AI keys from earlier versions are removed; the server
  // is asked once whether it is up and whether the AI lead is on.
  useEffect(() => {
    clearLegacyStorage()
    void checkServerHealth().then(setServerStatus)
  }, [])

  // The saved copy is only a preview: the server's record replaces it on load
  useEffect(() => {
    const saved = sessionRef.current
    if (!saved) return
    fetchWorkday(saved.owner, saved.serverSessionId)
      .then((state) => applyState(state, saved.owner))
      .catch((err) => {
        if (isLostSession(err) || (err instanceof ApiClientError && err.status === 401)) handleLostSession()
      })
  }, [applyState, handleLostSession])

  // Keep the drafts and the last state so a reload shows them at once (images dropped if too big)
  useEffect(() => {
    if (!session) {
      window.localStorage.removeItem(STORAGE_KEY)
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    } catch {
      const light: SimulationSession = {
        ...session,
        drafts: Object.fromEntries(Object.entries(session.drafts).map(([k, d]) => [k, { ...d, attachedImage: null }])),
      }
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(light))
      } catch {
        // Ignore storage quota errors silently
      }
    }
  }, [session])

  // The clock on screen runs at the server's pace (one virtual minute per 45 seconds); every
  // response from the server sets it again
  useEffect(() => {
    if (!session || view === 'ignium') return
    const timer = window.setInterval(() => {
      setSession((prev) => {
        if (!prev || prev.virtualMinutesFromNine >= 540) return prev
        return { ...prev, virtualMinutesFromNine: prev.virtualMinutesFromNine + 1 }
      })
    }, 45000)
    return () => window.clearInterval(timer)
  }, [session, view])

  const twistTimeLabel = useMemo(() => {
    if (!session) return '??:??'
    return formatVirtualTime(session.twistTimeMinutes)
  }, [session])

  const activeTrack = useMemo(() => {
    if (!session) return null
    const mode = session.difficulty ?? 'normal'
    const sourceTrack = DESIGNER_TRACKS[session.trackId]
    // Each task as the chosen difficulty shapes it (the server grades the same version)
    const baseTrack = { ...sourceTrack, tasks: sourceTrack.tasks.map((t) => taskForDifficulty(t, mode)) }
    const regularTasks = baseTrack.tasks.filter((t) => !t.isTwist)
    const baseTwist = baseTrack.tasks.find((t) => t.isTwist)
    if (!baseTwist) return baseTrack

    const hydratedTwist = {
      ...baseTwist,
      timeSlot: session.twistUnlocked ? twistTimeLabel : '??:??',
      referenceTitle: session.twistUnlocked
        ? `${twistTimeLabel} ${baseTwist.referenceTitle}`
        : baseTwist.referenceTitle,
      twistBannerTitle: `${twistTimeLabel} ${baseTwist.twistBannerTitle}`,
    }

    const insertIdx = Math.min(Math.max(1, session.twistTriggerAfterStep), regularTasks.length)
    const orderedTasks = [...regularTasks.slice(0, insertIdx), hydratedTwist, ...regularTasks.slice(insertIdx)].map(
      (t, idx) => ({ ...t, order: idx + 1 }),
    )

    return {
      ...baseTrack,
      tasks: orderedTasks,
    }
  }, [session, twistTimeLabel])

  const taskStatuses = useMemo<Record<string, TaskStatus>>(() => {
    if (!session || !activeTrack) return {}
    const map: Record<string, TaskStatus> = {}
    activeTrack.tasks.forEach((task, idx) => {
      const subs = session.submissions[task.id] ?? []
      const latest = subs[subs.length - 1]
      if (latest?.review.verdict === 'PASS') {
        map[task.id] = 'PASS'
      } else if (session.skips?.[task.id]) {
        map[task.id] = 'SKIPPED'
      } else if (latest?.review.verdict === 'REVISE') {
        map[task.id] = 'REVISE'
      } else if (idx === 0) {
        map[task.id] = 'PENDING'
      } else if (task.isTwist && session.twistAcknowledged) {
        map[task.id] = 'PENDING'
      } else {
        const prevTask = activeTrack.tasks[idx - 1]
        // A skipped task opens the next one just as a pass does
        const prevClosed = map[prevTask.id] === 'PASS' || map[prevTask.id] === 'SKIPPED'
        if (!prevClosed) {
          map[task.id] = 'LOCKED'
        } else if (task.isTwist && !session.twistAcknowledged) {
          map[task.id] = 'LOCKED'
        } else {
          map[task.id] = 'PENDING'
        }
      }
    })
    return map
  }, [session, activeTrack])

  /** Every task passed or skipped: the day can be closed with a certificate. */
  const allTasksDone = useMemo(() => {
    if (!activeTrack) return false
    return activeTrack.tasks.every((t) => taskStatuses[t.id] === 'PASS' || taskStatuses[t.id] === 'SKIPPED')
  }, [activeTrack, taskStatuses])

  const averageScores = useMemo<CompetencyScores>(() => {
    if (!session || !activeTrack) {
      return { problemDefinition: 0, visualCraft: 0, designRationale: 0, communication: 0 }
    }
    // As the server counts them: a passed task's last attempt, a skipped task's attempt it ended on
    const passedReviews = activeTrack.tasks
      .map((t) => {
        const subs = session.submissions[t.id] ?? []
        const skip = session.skips?.[t.id]
        const basis = skip ? subs.find((x) => x.attempt === skip.basedOnAttempt) : undefined
        return (basis ?? subs[subs.length - 1])?.review
      })
      .filter((r): r is NonNullable<typeof r> => Boolean(r))

    if (passedReviews.length === 0) {
      return { problemDefinition: 0, visualCraft: 0, designRationale: 0, communication: 0 }
    }
    const sum = passedReviews.reduce(
      (acc, r) => ({
        problemDefinition: acc.problemDefinition + r.scores.problemDefinition,
        visualCraft: acc.visualCraft + r.scores.visualCraft,
        designRationale: acc.designRationale + r.scores.designRationale,
        communication: acc.communication + r.scores.communication,
      }),
      { problemDefinition: 0, visualCraft: 0, designRationale: 0, communication: 0 },
    )
    const count = passedReviews.length
    return {
      problemDefinition: Math.round(sum.problemDefinition / count),
      visualCraft: Math.round(sum.visualCraft / count),
      designRationale: Math.round(sum.designRationale / count),
      communication: Math.round(sum.communication / count),
    }
  }, [session, activeTrack])


  const handleStartExam = (candidateName: string, trackId: TrackId) => {
    setPendingCandidate({ candidateName, trackId })
    setView('exam')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleStartExperience = (role: TrackCategory) => {
    setExperienceRole(role)
    setView('experience')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  /** Clock in: the server opens the workday, scores the exam from the answers and rolls the twist. */
  const handleStartWorkday = async (candidateName: string, trackId: TrackId, examResult: EntranceExamResult | null) => {
    if (isStarting) return
    const owner: WorkdayOwner = account ? 'account' : 'guest'
    setIsStarting(true)
    setAccountNotice(null)
    try {
      const state = await startWorkday({
        owner,
        trackId,
        candidateName,
        examAnswers: examResult && !examResult.skipped ? examResult.answers.map((a) => a.selectedIndex) : null,
      })
      setSession(sessionFromState(state, owner, null))
      setPendingCandidate(null)
      setReviewError(null)
      setChatError(null)
      setIgniumError(null)
      setView('workspace')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setAccountNotice({ tone: 'error', text: `출근 기록을 만들지 못했어요. ${errorView(err, '').message}` })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setIsStarting(false)
    }
  }

  const handleReset = () => {
    if (
      session &&
      !window.confirm('지금 근무를 그만두고 트랙 선택 화면으로 돌아갈까요? 이 근무의 서버 기록은 이어서 진행할 수 없어요.')
    ) {
      return
    }
    resetToOnboarding()
  }

  const handleSelectTask = (taskId: string) => {
    if (!session || !activeTrack) return
    const task = activeTrack.tasks.find((t) => t.id === taskId)
    if (!task) return
    setReviewError(null)
    setChatError(null)
    setSideActionError(null)
    setSession((prev) => (prev ? { ...prev, activeTaskId: taskId } : prev))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleUpdateDraft = (taskId: string, patch: Partial<TaskDraft>) => {
    setSession((prev) => {
      if (!prev) return prev
      const current = prev.drafts[taskId] ?? EMPTY_DRAFT
      return {
        ...prev,
        drafts: {
          ...prev.drafts,
          [taskId]: { ...current, ...patch },
        },
      }
    })
  }

  /** The server grades the submission (verdict and scores by rule) and records it. */
  const handleSubmitTask = async (taskId: string) => {
    if (!session || isReviewLoading) return
    const draft = session.drafts[taskId] ?? EMPTY_DRAFT
    const { owner, serverSessionId } = session
    setIsReviewLoading(true)
    setReviewError(null)
    try {
      // A choice 쉬움 took out of this task is not sent (it may linger in an older draft)
      const shown = new Set(activeTrack?.tasks.find((t) => t.id === taskId)?.options.map((o) => o.id) ?? [])
      const { state } = await submitTask(owner, serverSessionId, taskId, {
        selectedOptionIds: draft.selectedOptionIds.filter((id) => shown.has(id)),
        rationale: draft.rationale,
        deliverableNotes: draft.deliverableNotes,
        sales: {
          selectedTargetIds: draft.selectedTargetIds ?? [],
          proposedPrice: draft.proposedPrice ?? null,
          discountRate: draft.discountRate ?? null,
          submittedRoiPct: draft.submittedRoiPct ?? null,
          numericValue: draft.numericValue ?? null,
        },
        image: draft.attachedImage
          ? {
              base64: draft.attachedImage.base64,
              mimeType: draft.attachedImage.mimeType,
              fileName: draft.attachedImage.fileName,
              width: draft.attachedImage.width,
              height: draft.attachedImage.height,
            }
          : null,
      })
      applyState(state, owner)
    } catch (err) {
      if (isLostSession(err)) return handleLostSession()
      setReviewError(errorView(err, '팀장 리뷰 요청에 실패했습니다.'))
    } finally {
      setIsReviewLoading(false)
    }
  }

  const handleSendChat = async (taskId: string, question: string) => {
    if (!session || isChatLoading) return
    const { owner, serverSessionId } = session
    // Shown at once; the server's record replaces it when the lead answers
    const pending: ChatMessage = {
      id: makeId('pending'),
      taskId,
      role: 'candidate',
      content: question,
      timestamp: new Date().toISOString(),
      virtualTime: formatVirtualTime(session.virtualMinutesFromNine),
    }
    const withoutPending = (prev: SimulationSession) => ({
      ...prev,
      chatByTask: {
        ...prev.chatByTask,
        [taskId]: (prev.chatByTask[taskId] ?? []).filter((m) => m.id !== pending.id),
      },
    })
    setChatError(null)
    setIsChatLoading(true)
    setSession((prev) =>
      prev ? { ...prev, chatByTask: { ...prev.chatByTask, [taskId]: [...(prev.chatByTask[taskId] ?? []), pending] } } : prev,
    )
    try {
      const { state } = await askLead(owner, serverSessionId, taskId, question)
      applyState(state, owner)
    } catch (err) {
      setSession((prev) => (prev ? withoutPending(prev) : prev))
      if (isLostSession(err)) return handleLostSession()
      setChatError(errorView(err, '팀장 응답을 불러오지 못했습니다.').message)
    } finally {
      setIsChatLoading(false)
    }
  }

  const runAction = async (action: WorkdayAction): Promise<boolean> => {
    const current = sessionRef.current
    if (!current) return false
    try {
      const state = await workdayAction(current.owner, current.serverSessionId, action)
      applyState(state, current.owner)
      return true
    } catch (err) {
      if (isLostSession(err)) handleLostSession()
      else setReviewError(errorView(err, '요청을 처리하지 못했습니다.'))
      return false
    }
  }

  const handleAcknowledgeTwist = () => {
    if (!session || !activeTrack) return
    const twistTask = activeTrack.tasks.find((t) => t.isTwist)
    if (!twistTask) return
    setReviewError(null)
    void runAction({ action: 'twist-acknowledge' }).then((ok) => {
      if (!ok) return
      setSession((prev) => (prev ? { ...prev, activeTaskId: twistTask.id } : prev))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    })
  }

  /** A note the candidate keeps in the log (shown and stored as the candidate's own entry). */
  const handleLogCustomAction = (title: string, detail: string) => {
    void runAction({ action: 'note', title, detail })
  }

  /** The pass line for the submissions still to come; past verdicts stay as they were. */
  const handleChangeDifficulty = async (difficulty: DifficultyMode) => {
    const current = sessionRef.current
    if (!current || (current.difficulty ?? 'normal') === difficulty || isDifficultySaving) return
    setSideActionError(null)
    setIsDifficultySaving(true)
    try {
      const state = await workdayAction(current.owner, current.serverSessionId, { action: 'set-difficulty', difficulty })
      applyState(state, current.owner)
    } catch (err) {
      if (isLostSession(err)) return handleLostSession()
      setSideActionError(errorView(err, '난이도를 바꾸지 못했습니다.').message)
    } finally {
      setIsDifficultySaving(false)
    }
  }

  /** Move past a task that was sent back; the lead's advice comes back with the state. */
  const handleSkipTask = async (taskId: string) => {
    const current = sessionRef.current
    if (!current || isSkipping) return
    setIsSkipping(true)
    setSideActionError(null)
    try {
      const state = await skipTask(current.owner, current.serverSessionId, taskId)
      applyState(state, current.owner)
    } catch (err) {
      if (isLostSession(err)) return handleLostSession()
      setSideActionError(errorView(err, '단계를 건너뛰지 못했습니다.').message)
    } finally {
      setIsSkipping(false)
    }
  }

  const handleTriggerTwistNow = () => {
    if (!session || session.twistUnlocked) return
    void runAction({ action: 'twist-trigger' }).then((ok) => {
      if (ok) window.scrollTo({ top: 0, behavior: 'smooth' })
    })
  }

  /** Clock out: the server checks every task passed and issues one certificate for the day. */
  const generateIgnium = useCallback(async () => {
    const current = sessionRef.current
    if (!current) return
    setIsIgniumLoading(true)
    setIgniumError(null)
    try {
      const state = await issueCertificate(current.owner, current.serverSessionId)
      applyState(state, current.owner)
    } catch (err) {
      if (isLostSession(err)) return handleLostSession()
      setIgniumError(errorView(err, 'IGNIUM 리포트 생성에 실패했습니다.'))
    } finally {
      setIsIgniumLoading(false)
    }
  }, [applyState, handleLostSession])

  const handleOpenIgnium = () => {
    setView('ignium')
    window.scrollTo({ top: 0, behavior: 'smooth' })
    if (session && !session.igniumReport && !isIgniumLoading) {
      void generateIgnium()
    }
  }

  const handleExitToIntro = () => {
    if (IS_EMBEDDED && window.parent !== window) {
      window.parent.postMessage({ type: 'igno:expand-workstation' }, window.location.origin)
      return
    }
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'igno:close-workstation' }, window.location.origin)
    } else {
      window.location.href = import.meta.env.BASE_URL
    }
  }

  return (
    <div className="ws-app min-h-screen text-[var(--charcoal)]">
      <Header
        view={view}
        session={session}
        allTasksDone={allTasksDone}
        onNavigate={(next) => {
          setView(next)
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
        onReset={handleReset}
        onOpenIgnium={handleOpenIgnium}
        onExitToIntro={handleExitToIntro}
        embedded={IS_EMBEDDED}
        account={account}
        onRequestSignOut={() => setSignOutOpen(true)}
      />

      {accountNotice && (
        <div className="no-print ws-shell pt-4">
          <div
            className={`ws-note ${accountNotice.tone === 'error' ? 'ws-note--pending' : ''} justify-between`}
            role="status"
          >
            <span>{accountNotice.text}</span>
            <button
              type="button"
              onClick={() => setAccountNotice(null)}
              className="shrink-0 p-0.5 text-[var(--muted)] hover:text-[var(--charcoal)]"
              aria-label="알림 닫기"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {isStarting && (
        <div className="no-print ws-shell pt-4">
          <div className="ws-note" role="status">
            <span>출근 기록을 만드는 중이에요…</span>
          </div>
        </div>
      )}

      <main>
        {VERIFY_CODE !== null ? (
          <VerifyCertificateView initialCode={VERIFY_CODE} />
        ) : view === 'experience' ? (
          <ExperienceModeView
            roleId={experienceRole}
            onSwitchRole={(nextRole) => setExperienceRole(nextRole)}
            onBackToOnboarding={() => {
              setView('onboarding')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
            onProceedToSimulation={(role) => {
              setInitialTrackId(FIRST_TRACK_OF[role])
              setFamily(role)
              setView('onboarding')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          />
        ) : view === 'exam' && pendingCandidate ? (
          <EntranceExamView
            candidateName={pendingCandidate.candidateName}
            track={DESIGNER_TRACKS[pendingCandidate.trackId]}
            onBackToOnboarding={() => {
              setPendingCandidate(null)
              setView('onboarding')
            }}
            onCompleteExam={(examResult) =>
              void handleStartWorkday(pendingCandidate.candidateName, pendingCandidate.trackId, examResult)
            }
          />
        ) : !session || !activeTrack || view === 'onboarding' ? (
          !family ? (
            <JobFamilyView
              serverStatus={serverStatus}
              onPick={(next) => {
                setFamily(next)
                window.scrollTo({ top: 0 })
              }}
            />
          ) : (
            <OnboardingView
              key={family}
              serverStatus={serverStatus}
              isStarting={isStarting}
              family={family}
              onChangeFamily={() => {
                setFamily(null)
                window.scrollTo({ top: 0 })
              }}
              initialTrackId={initialTrackId}
              onStartExam={handleStartExam}
              onSkipExamStart={(name, tId) => void handleStartWorkday(name, tId, null)}
              onStartExperience={handleStartExperience}
              onRequestSignOut={() => setSignOutOpen(true)}
            />
          )
        ) : view === 'logs' ? (
          <ProcessLogView
            track={activeTrack}
            session={session}
            allTasksDone={allTasksDone}
            onBackToWorkspace={() => setView('workspace')}
            onOpenIgnium={handleOpenIgnium}
          />
        ) : view === 'ignium' ? (
          <IgniumReportView
            track={activeTrack}
            session={session}
            averageScores={averageScores}
            twistTimeLabel={twistTimeLabel}
            isGenerating={isIgniumLoading}
            generateError={igniumError}
            onRetryGenerate={() => void generateIgnium()}
            onBackToWorkspace={() => setView('workspace')}
            onResetTrack={handleReset}
          />
        ) : (
          <WorkspaceView
            track={activeTrack}
            session={session}
            twistTimeLabel={twistTimeLabel}
            taskStatuses={taskStatuses}
            allTasksDone={allTasksDone}
            isReviewLoading={isReviewLoading}
            reviewError={reviewError}
            isChatLoading={isChatLoading}
            chatError={chatError}
            onSelectTask={handleSelectTask}
            onUpdateDraft={handleUpdateDraft}
            onSubmitTask={(taskId) => void handleSubmitTask(taskId)}
            onSendChat={(taskId, q) => void handleSendChat(taskId, q)}
            onAcknowledgeTwist={handleAcknowledgeTwist}
            onOpenLogs={() => setView('logs')}
            onOpenIgnium={handleOpenIgnium}
            onLogCustomAction={handleLogCustomAction}
            onTriggerTwistNow={handleTriggerTwistNow}
            isSkipping={isSkipping}
            onSkipTask={(taskId) => void handleSkipTask(taskId)}
            isDifficultySaving={isDifficultySaving}
            onChangeDifficulty={(mode) => void handleChangeDifficulty(mode)}
            actionError={sideActionError}
          />
        )}
      </main>

      {signOutOpen && account && (
        <SignOutSheet
          session={account}
          hasProgress={Boolean(session)}
          onCancel={() => setSignOutOpen(false)}
          onConfirm={handleConfirmSignOut}
        />
      )}

      {recoverySession && (
        <NewPasswordSheet
          session={recoverySession}
          onDone={(changed) => {
            setRecoverySession(null)
            if (changed)
              setAccountNotice({ tone: 'info', text: '비밀번호를 바꿨어요. 다음부터 새 비밀번호로 로그인하세요.' })
          }}
        />
      )}

    </div>
  )
}

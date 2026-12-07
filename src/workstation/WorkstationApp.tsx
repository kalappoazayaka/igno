import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { KeyRound, X } from 'lucide-react'
import { Header } from '@/workstation/components/Header'
import { OnboardingView } from '@/workstation/components/OnboardingView'
import { ExperienceModeView } from '@/workstation/components/ExperienceModeView'
import { EntranceExamView } from '@/workstation/components/EntranceExamView'
import { WorkspaceView } from '@/workstation/components/WorkspaceView'
import { ProcessLogView } from '@/workstation/components/ProcessLogView'
import { IgniumReportView } from '@/workstation/components/IgniumReportView'
import { NewPasswordSheet, SignOutSheet } from '@/workstation/components/AccountSheets'
import { consumeAuthRedirect, signOut, type AuthSession } from '@/workstation/services/auth'
import { useAccount } from '@/workstation/services/useAccount'
import { DESIGNER_TRACKS } from '@/workstation/data/scenarios'
import {
  computeLevelFromXp,
  createInitialGamification,
  createSkippedExamResult,
  getLevelDifficultyConfig,
  getLevelProfile,
  getTaskLevelChallenge,
} from '@/workstation/data/entranceExam'
import { calculateMarginPct, gradeTargetSelection } from '@/workstation/data/salesData'
import {
  ApiClientError,
  checkServerHealth,
  clearBrowserApiKey,
  detectProviderFromKey,
  getBrowserAiProvider,
  getBrowserApiKey,
  requestIgniumReport,
  requestLeadChat,
  requestTaskReview,
  setBrowserAiProvider,
  setBrowserApiKey,
  type AiProvider,
  type ApiMode,
} from '@/workstation/services/api'
import type {
  AppView,
  ChatMessage,
  CompetencyScores,
  EntranceExamResult,
  GamificationBadge,
  GamificationState,
  ProcessLogEntry,
  SalesQuantitativeEval,
  SimulationSession,
  TaskDraft,
  TaskStatus,
  TaskSubmission,
  TrackCategory,
  TrackId,
} from '@/workstation/types/simulation'
import { formatVirtualTime } from '@/workstation/utils/image'
import { attachLightField } from '@/lightField'

const STORAGE_KEY = 'igno_designer_simulation_v1'

// `?workstation&embed` is the inline preview on the intro page (section 03).
const IS_EMBEDDED = new URLSearchParams(window.location.search).has('embed')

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

function rollRandomTwist(): { twistTriggerAfterStep: 1 | 2 | 3; twistTimeMinutes: number } {
  const steps: Array<1 | 2 | 3> = [1, 2, 3]
  const twistTriggerAfterStep = steps[Math.floor(Math.random() * steps.length)]
  const [min, max] =
    twistTriggerAfterStep === 1
      ? [70, 112] // 10:10 ~ 10:52
      : twistTriggerAfterStep === 2
        ? [252, 348] // 13:12 ~ 14:48
        : [445, 508] // 16:25 ~ 17:28
  const twistTimeMinutes = Math.floor(Math.random() * (max - min + 1)) + min
  return { twistTriggerAfterStep, twistTimeMinutes }
}

function getScheduledMinute(task: { timeSlot: string; isTwist?: boolean }, twistTimeMinutes: number): number {
  if (task.isTwist) return twistTimeMinutes
  if (task.timeSlot === '09:00') return 0
  if (task.timeSlot === '11:00') return 120
  if (task.timeSlot === '16:00') return 420
  return 0
}

function loadSavedSession(): SimulationSession | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as SimulationSession
    if (!parsed?.candidateName || !parsed?.trackId || !DESIGNER_TRACKS[parsed.trackId]) {
      return null
    }
    const withGamification: SimulationSession = parsed.gamification
      ? parsed
      : {
          ...parsed,
          gamification: {
            startingLevel: 1,
            currentLevel: 1,
            xp: 0,
            badges: [],
          },
        }
    if (!withGamification.twistTriggerAfterStep || typeof withGamification.twistTimeMinutes !== 'number') {
      const fallback = withGamification.twistUnlocked
        ? { twistTriggerAfterStep: 2 as const, twistTimeMinutes: 300 }
        : rollRandomTwist()
      return {
        ...withGamification,
        ...fallback,
      }
    }
    return withGamification
  } catch {
    return null
  }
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
        role: role === 'sales' ? 'sales' : 'design',
      }
    }
  } catch {
    // Ignore URL parse issues
  }
  return { isExperience: false, role: 'design' }
}

export default function App() {
  const [initialTrackId, setInitialTrackId] = useState<TrackId | undefined>(() => getInitialTrackFromUrl())
  const [session, setSession] = useState<SimulationSession | null>(() => loadSavedSession())
  const [pendingCandidate, setPendingCandidate] = useState<{ candidateName: string; trackId: TrackId } | null>(null)
  const [experienceRole, setExperienceRole] = useState<TrackCategory>(() => getInitialExperienceFromUrl().role)
  const [view, setView] = useState<AppView>(() => {
    if (loadSavedSession()) return 'workspace'
    return getInitialExperienceFromUrl().isExperience ? 'experience' : 'onboarding'
  })
  const [apiMode, setApiMode] = useState<ApiMode>('server')
  const [aiProvider, setAiProvider] = useState<AiProvider>(() => getBrowserAiProvider())
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null)
  const [hasBrowserKey, setHasBrowserKey] = useState<boolean>(() => Boolean(getBrowserApiKey()))
  const [apiKeyModalOpen, setApiKeyModalOpen] = useState(false)
  const [modalProvider, setModalProvider] = useState<AiProvider>(() => getBrowserAiProvider())
  const [apiKeyDraft, setApiKeyDraft] = useState<string>(() => getBrowserApiKey())

  const [isReviewLoading, setIsReviewLoading] = useState(false)
  const [reviewError, setReviewError] = useState<{ message: string; detail?: string } | null>(null)
  const [isChatLoading, setIsChatLoading] = useState(false)
  const [chatError, setChatError] = useState<string | null>(null)
  const [isIgniumLoading, setIsIgniumLoading] = useState(false)
  const [igniumError, setIgniumError] = useState<{ message: string; detail?: string } | null>(null)

  const account = useAccount()
  const [signOutOpen, setSignOutOpen] = useState(false)
  const [recoverySession, setRecoverySession] = useState<AuthSession | null>(null)
  const [accountNotice, setAccountNotice] = useState<{ tone: 'info' | 'error'; text: string } | null>(null)

  // Links from account emails come back with the session in the URL fragment.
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

  const handleConfirmSignOut = (clearProgress: boolean) => {
    setSignOutOpen(false)
    void signOut()
    if (clearProgress) {
      setSession(null)
      setPendingCandidate(null)
      setReviewError(null)
      setChatError(null)
      setIgniumError(null)
      setView('onboarding')
    }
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

  // Check backend health once on mount (falls back to static-byok when no Express backend is present)
  useEffect(() => {
    checkServerHealth()
      .then((res) => {
        setApiMode(res.mode)
        setAiProvider(res.provider)
        setAiConfigured(res.aiConfigured)
        if (res.mode === 'static-byok') {
          setHasBrowserKey(Boolean(getBrowserApiKey(res.provider)))
        }
      })
      .catch(() => setAiConfigured(null))
  }, [])

  // Persist session to localStorage (safely omitting huge base64 data if quota exceeded)
  useEffect(() => {
    if (!session) {
      window.localStorage.removeItem(STORAGE_KEY)
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    } catch {
      // Fallback: strip base64 blobs so session progress & logs never fail to persist
      const lightSession: SimulationSession = {
        ...session,
        drafts: Object.fromEntries(Object.entries(session.drafts).map(([k, d]) => [k, { ...d, attachedImage: null }])),
        submissions: Object.fromEntries(
          Object.entries(session.submissions).map(([k, list]) => [k, list.map((s) => ({ ...s, attachedImage: null }))]),
        ),
      }
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lightSession))
      } catch {
        // Ignore storage quota errors silently
      }
    }
  }, [session])

  // Gentle virtual workday ticker (+1 virtual minute every 45 real seconds while active)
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
    const baseTrack = DESIGNER_TRACKS[session.trackId]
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
      } else if (latest?.review.verdict === 'REVISE') {
        map[task.id] = 'REVISE'
      } else if (idx === 0) {
        map[task.id] = 'PENDING'
      } else if (task.isTwist && session.twistAcknowledged) {
        map[task.id] = 'PENDING'
      } else {
        const prevTask = activeTrack.tasks[idx - 1]
        const prevPassed = map[prevTask.id] === 'PASS'
        if (!prevPassed) {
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

  const allTasksPassed = useMemo(() => {
    if (!activeTrack) return false
    return activeTrack.tasks.every((t) => taskStatuses[t.id] === 'PASS')
  }, [activeTrack, taskStatuses])

  const averageScores = useMemo<CompetencyScores>(() => {
    if (!session || !activeTrack) {
      return { problemDefinition: 0, visualCraft: 0, designRationale: 0, communication: 0 }
    }
    const passedReviews = activeTrack.tasks
      .map((t) => {
        const subs = session.submissions[t.id] ?? []
        return subs[subs.length - 1]?.review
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

  const handleStartWorkday = (candidateName: string, trackId: TrackId, examResult?: EntranceExamResult) => {
    const track = DESIGNER_TRACKS[trackId]
    const nowIso = new Date().toISOString()
    const firstTask = track.tasks[0]
    const twistRoll = rollRandomTwist()
    const effectiveExam = examResult ?? createSkippedExamResult(trackId)
    const initialGamification = createInitialGamification(effectiveExam)
    const startProfile = getLevelProfile(initialGamification.startingLevel)

    const initialLogs: ProcessLogEntry[] = [
      ...(effectiveExam.skipped
        ? []
        : [
            {
              id: makeId('log'),
              timestamp: nowIso,
              virtualTime: '08:45',
              stageLabel: '입사시험 · 레벨 배정',
              category: 'CLOCK_IN' as const,
              title: `${track.title} 입사시험 완료: ${effectiveExam.score}점 (${startProfile.code} ${startProfile.title} 배정)`,
              detail: `${effectiveExam.correctCount}/${effectiveExam.totalCount}문항 정답 · 시작 ${initialGamification.xp} XP · 뱃지 ${initialGamification.badges.length}개 획득`,
              status: 'PASS' as const,
            },
          ]),
      {
        id: makeId('log'),
        timestamp: nowIso,
        virtualTime: '09:00',
        stageLabel: '출근 완료',
        category: 'CLOCK_IN',
        title: `${candidateName} ${startProfile.title}(${startProfile.code}) 출근 완료 (${track.title})`,
        detail: `${track.company} · ${track.teamName} 배정 (${track.leadName} ${track.leadTitle})`,
        status: 'PASS',
      },
      {
        id: makeId('log'),
        timestamp: nowIso,
        virtualTime: '09:02',
        stageLabel: `${firstTask.timeSlot} ${firstTask.shortLabel}`,
        category: 'BRIEF',
        title: `오전 브리프 수신 및 열람`,
        detail: firstTask.subject,
        status: 'PENDING',
      },
    ]

    setSession({
      candidateName,
      trackId,
      startedAt: nowIso,
      virtualMinutesFromNine: 2,
      activeTaskId: firstTask.id,
      twistTriggerAfterStep: twistRoll.twistTriggerAfterStep,
      twistTimeMinutes: twistRoll.twistTimeMinutes,
      twistUnlocked: false,
      twistAcknowledged: false,
      drafts: {},
      submissions: {},
      chatByTask: {},
      logs: initialLogs,
      igniumReport: null,
      examResult: effectiveExam,
      gamification: initialGamification,
    })
    setPendingCandidate(null)
    setReviewError(null)
    setChatError(null)
    setIgniumError(null)
    setView('workspace')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleReset = () => {
    if (
      session &&
      !window.confirm('현재 진행 중인 모의근무 세션과 과정 로그를 초기화하고 트랙 선택 화면으로 돌아갈까요?')
    ) {
      return
    }
    setSession(null)
    setPendingCandidate(null)
    setReviewError(null)
    setChatError(null)
    setIgniumError(null)
    setView('onboarding')
  }

  const handleSelectTask = (taskId: string) => {
    if (!session || !activeTrack) return
    const task = activeTrack.tasks.find((t) => t.id === taskId)
    if (!task) return
    setReviewError(null)
    setChatError(null)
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

  const handleSubmitTask = async (taskId: string) => {
    if (!session || !activeTrack) return
    const taskIndex = activeTrack.tasks.findIndex((t) => t.id === taskId)
    const task = taskIndex >= 0 ? activeTrack.tasks[taskIndex] : undefined
    if (!task) return

    const draft = session.drafts[taskId] ?? EMPTY_DRAFT
    const existingSubs = session.submissions[taskId] ?? []
    const attempt = existingSubs.length + 1
    const previousReview = existingSubs[existingSubs.length - 1]?.review
    const selectedOptions = task.options.filter((o) => draft.selectedOptionIds.includes(o.id))

    setIsReviewLoading(true)
    setReviewError(null)

    const scheduledStart = getScheduledMinute(task, session.twistTimeMinutes)
    const submitVirtualTime = formatVirtualTime(Math.max(session.virtualMinutesFromNine, scheduledStart + 18))

    const activeLevel = session.gamification?.currentLevel ?? 1
    const levelProfile = getLevelProfile(activeLevel)
    const difficulty = getLevelDifficultyConfig(activeLevel)
    const levelChallenge = getTaskLevelChallenge(task.id, activeLevel)

    // Compute deterministic quantitative auto-grading for Sales tracks (scaled by competency level)
    let salesEval: SalesQuantitativeEval | undefined
    const cfg = task.salesConfig
    if (cfg?.inputMode === 'select-targets' && cfg.groundTruthTargetIds) {
      const selectedIds = draft.selectedTargetIds ?? []
      const graded = gradeTargetSelection(selectedIds, cfg.groundTruthTargetIds)
      salesEval = {
        targetAccuracyPct: graded.accuracyPct,
        selectedTargetIds: selectedIds,
        groundTruthTargetIds: cfg.groundTruthTargetIds,
        targetHits: graded.hits,
        targetMissed: graded.missed,
        targetFalsePositives: graded.falsePositives,
        targetDenominator: graded.denominator,
        formulaNote: `정답 적중(${graded.hits.length}) ÷ max(선택 ${selectedIds.length}개, 정답 ${cfg.groundTruthTargetIds.length}개) × 100 = ${graded.accuracyPct}%`,
        summaryLine: `선별 정확도 ${graded.accuracyPct}% (적중 ${graded.hits.length}/${graded.denominator} · 누락 ${graded.missed.length}건 · 오답 선택 ${graded.falsePositives.length}건)`,
      }
    } else if (cfg?.inputMode === 'quote-margin') {
      const cost = cfg.defaultCost ?? 52_000_000
      const targetMargin = Math.max(cfg.targetMarginPct ?? 25, difficulty.b2bTargetMarginPct)
      const price = draft.proposedPrice ?? cfg.defaultQuotePrice ?? 76_000_000
      const discount = draft.discountRate ?? Number((((80_000_000 - price) / 80_000_000) * 100).toFixed(1))
      const marginPct = Number(calculateMarginPct(price, cost).toFixed(1))
      const marginPassed = marginPct >= targetMargin
      salesEval = {
        calculatedMarginPct: marginPct,
        marginPassed,
        proposedPrice: price,
        discountRate: discount,
        formulaNote: `(제안가 ${(price / 10_000).toLocaleString()}만 - 원가 ${(cost / 10_000).toLocaleString()}만) ÷ 제안가 × 100 = ${marginPct.toFixed(1)}% (${levelProfile.code} 기준 ≥ ${targetMargin}%)`,
        summaryLine: `제안가 ${(price / 10_000).toLocaleString()}만 원 (할인 ${discount}%) · 마진율 ${marginPct.toFixed(1)}% [${marginPassed ? `${targetMargin}% 기준 PASS` : `${targetMargin}% 미달 FAIL`}]`,
      }
    } else if (cfg?.inputMode === 'promo-roi') {
      const expected = cfg.expectedNetRoiPct ?? 52.0
      const tol = Math.min(cfg.roiTolerancePct ?? 2.0, difficulty.retailRoiTolerancePct)
      const submittedRoi = Number((draft.submittedRoiPct ?? 0).toFixed(1))
      const roiPassed = Math.abs(submittedRoi - expected) <= tol
      salesEval = {
        submittedRoiPct: submittedRoi,
        expectedRoiPct: expected,
        roiPassed,
        formulaNote: `(총 행사 매출 - 총 행사비) ÷ 총 행사비 × 100 · 정답 +${expected.toFixed(1)}% (${levelProfile.code} ±${tol}%p 이내 PASS)`,
        summaryLine: `제출 순 판촉 ROI ${submittedRoi >= 0 ? `+${submittedRoi.toFixed(1)}` : submittedRoi.toFixed(1)}% (정답 +${expected.toFixed(1)}%, ±${tol}%p 허용) [${roiPassed ? 'PASS' : '오차 초과 FAIL'}]`,
      }
    }

    try {
      const review = await requestTaskReview({
        candidateName: session.candidateName,
        trackTitle: activeTrack.title,
        trackCategory: activeTrack.category ?? 'design',
        leadName: activeTrack.leadName,
        leadTitle: activeTrack.leadTitle,
        task,
        attempt,
        selectedOptions,
        checkedConstraints: draft.checkedConstraints,
        rationale: draft.rationale,
        deliverableNotes: draft.deliverableNotes,
        previousReview,
        attachedImage: draft.attachedImage,
        salesEvalSummary: salesEval?.summaryLine,
        competencyLevel: activeLevel,
        levelTitle: `${levelProfile.code} ${levelProfile.title} (${difficulty.difficultyLabel})`,
        levelChallenge,
      })

      const nowIso = new Date().toISOString()
      const newSubmission: TaskSubmission = {
        id: makeId('sub'),
        taskId,
        attempt,
        submittedAt: nowIso,
        virtualTime: submitVirtualTime,
        selectedOptionIds: [...draft.selectedOptionIds],
        checkedConstraints: [...draft.checkedConstraints],
        rationale: draft.rationale,
        deliverableNotes: draft.deliverableNotes,
        attachedImage: draft.attachedImage,
        ...(salesEval ? { salesEval } : {}),
        review,
      }

      setSession((prev) => {
        if (!prev) return prev
        const nextTask = activeTrack.tasks[taskIndex + 1]
        const shouldUnlockTwist = Boolean(nextTask?.isTwist) && review.verdict === 'PASS' && !prev.twistUnlocked

        const nextVirtualMin =
          review.verdict === 'PASS'
            ? nextTask
              ? Math.max(prev.virtualMinutesFromNine, getScheduledMinute(nextTask, prev.twistTimeMinutes))
              : 540
            : Math.min(535, Math.max(prev.virtualMinutesFromNine + 12, scheduledStart + 30))

        const newLogs: ProcessLogEntry[] = [
          {
            id: makeId('log'),
            timestamp: nowIso,
            virtualTime: submitVirtualTime,
            stageLabel: `${task.timeSlot} ${task.shortLabel}`,
            category: 'SUBMIT',
            title: `${attempt}차 ${activeTrack.category === 'sales' ? '보고서·의사결정 제출' : '시안·의도 제출'}${draft.attachedImage ? ' (첨부 이미지 포함)' : ''}`,
            detail: `선택안: ${selectedOptions.map((o) => o.code).join(', ')} · 의도 ${draft.rationale.trim().length}자${salesEval ? ` · ${salesEval.summaryLine}` : ''}`,
            status: 'PENDING',
          },
          {
            id: makeId('log'),
            timestamp: nowIso,
            virtualTime: formatVirtualTime(nextVirtualMin),
            stageLabel: `${task.timeSlot} ${task.shortLabel}`,
            category: 'REVIEW',
            title: `${activeTrack.leadName} ${activeTrack.leadTitle} 판정: ${review.verdict} (${review.headline})`,
            detail: `역량 점수: 문제정의 ${review.scores.problemDefinition} · 시각 ${review.scores.visualCraft} · 논리 ${review.scores.designRationale} · 소통 ${review.scores.communication}`,
            status: review.verdict,
          },
        ]

        if (shouldUnlockTwist && nextTask) {
          const twistLabel = formatVirtualTime(prev.twistTimeMinutes)
          newLogs.push({
            id: makeId('log'),
            timestamp: nowIso,
            virtualTime: twistLabel,
            stageLabel: `${twistLabel} 돌발 업무`,
            category: 'TWIST',
            title: `${twistLabel} 예고 없는 긴급 돌발 업무 도착`,
            detail: nextTask.twistBannerTitle || nextTask.subject,
            status: 'REVISE',
          })
        }

        const wasAlreadyPassed = (prev.submissions[taskId] ?? []).some((s) => s.review.verdict === 'PASS')
        const curGam: GamificationState = prev.gamification ?? {
          startingLevel: 1,
          currentLevel: 1,
          xp: 0,
          badges: [],
        }
        let nextGam: GamificationState = curGam

        if (review.verdict === 'PASS' && !wasAlreadyPassed) {
          const levelProf = getLevelProfile(curGam.currentLevel)
          let rawXp = 100
          const reasons: string[] = ['과제 승인 +100']
          if (attempt === 1) {
            rawXp += 30
            reasons.push('1차 원샷 통과 +30')
          }
          if (task.isTwist) {
            rawXp += 50
            reasons.push('돌발 위기 돌파 +50')
          }
          if (salesEval?.targetAccuracyPct === 100) {
            rawXp += 40
            reasons.push('정답 100% +40')
          }
          if (salesEval?.marginPassed || salesEval?.roiPassed) {
            rawXp += 30
            reasons.push('수익성 PASS +30')
          }
          const gainedXp = Math.round(rawXp * (1 + levelProf.xpBonusRate))
          const nextXp = curGam.xp + gainedXp
          const nextLevel = computeLevelFromXp(nextXp, curGam.startingLevel)
          const leveledUp = nextLevel > curGam.currentLevel

          const newBadges: GamificationBadge[] = [...curGam.badges]
          const pushBadge = (id: string, label: string, detail: string) => {
            if (!newBadges.some((b) => b.id === id)) {
              newBadges.push({ id, label, detail, unlockedAt: nowIso })
            }
          }
          if (attempt === 1) {
            pushBadge('one-shot', '원샷 통과', '수정 요청 없이 1차 제출 즉시 승인')
          }
          if (task.isTwist) {
            pushBadge('crisis-solver', '돌발 위기 해결사', '예고 없는 긴급 돌발 상황 대응')
          }
          if (salesEval?.targetAccuracyPct === 100) {
            pushBadge('data-sniper', '데이터 저격수', '오류 명단·거래처 타깃 100% 정확 선별')
          }
          if (salesEval?.marginPassed || salesEval?.roiPassed) {
            pushBadge('profit-guardian', '수익성 수호자', '목표 마진율/순 판촉 ROI 정량 기준 통과')
          }
          const allNowPassed = activeTrack.tasks.every(
            (t) => t.id === taskId || (prev.submissions[t.id] ?? []).some((s) => s.review.verdict === 'PASS'),
          )
          if (allNowPassed) {
            pushBadge('first-day-complete', '완벽한 첫 출근', '하루 4단계 실무 과제 전체 승인 완료')
          }

          if (leveledUp) {
            const nextProf = getLevelProfile(nextLevel)
            newLogs.push({
              id: makeId('log'),
              timestamp: nowIso,
              virtualTime: formatVirtualTime(nextVirtualMin),
              stageLabel: '역량 레벨 승급',
              category: 'REVIEW',
              title: `${nextProf.code} ${nextProf.title} 승급 (${nextXp} XP 달성)`,
              detail: `${levelProf.code} ${levelProf.title}에서 한 단계 성장했습니다.`,
              status: 'PASS',
            })
          }

          nextGam = {
            ...curGam,
            currentLevel: nextLevel,
            xp: nextXp,
            badges: newBadges,
            lastXpGain: {
              amount: gainedXp,
              reason: reasons.join(' · '),
              leveledUp,
              timestamp: nowIso,
            },
          }
        }

        return {
          ...prev,
          virtualMinutesFromNine: nextVirtualMin,
          twistUnlocked: prev.twistUnlocked || shouldUnlockTwist,
          gamification: nextGam,
          submissions: {
            ...prev.submissions,
            [taskId]: [...(prev.submissions[taskId] ?? []), newSubmission],
          },
          logs: [...prev.logs, ...newLogs],
        }
      })
    } catch (err) {
      const apiErr = err instanceof ApiClientError ? err : null
      setReviewError({
        message: apiErr?.message || (err instanceof Error ? err.message : '팀장 리뷰 요청에 실패했습니다.'),
        detail: apiErr?.detail,
      })
    } finally {
      setIsReviewLoading(false)
    }
  }

  const handleSendChat = async (taskId: string, question: string) => {
    if (!session || !activeTrack) return
    const task = activeTrack.tasks.find((t) => t.id === taskId)
    if (!task) return

    const nowIso = new Date().toISOString()
    const vTime = formatVirtualTime(session.virtualMinutesFromNine)
    const candidateMsg: ChatMessage = {
      id: makeId('msg'),
      taskId,
      role: 'candidate',
      content: question,
      timestamp: nowIso,
      virtualTime: vTime,
    }

    const prevHistory = session.chatByTask[taskId] ?? []
    setChatError(null)
    setIsChatLoading(true)

    setSession((prev) => {
      if (!prev) return prev
      const totalQuestionsSoFar = Object.values(prev.chatByTask).reduce(
        (acc, list) => acc + list.filter((m) => m.role === 'candidate').length,
        0,
      )
      const curGam: GamificationState = prev.gamification ?? {
        startingLevel: 1,
        currentLevel: 1,
        xp: 0,
        badges: [],
      }
      let nextGam = curGam
      if (totalQuestionsSoFar < 3) {
        const nextXp = curGam.xp + 15
        const nextLevel = computeLevelFromXp(nextXp, curGam.startingLevel)
        const badges = [...curGam.badges]
        if (!badges.some((b) => b.id === 'curious-asker')) {
          badges.push({
            id: 'curious-asker',
            label: '적극 질문가',
            detail: 'AI 팀장에게 1:1 질문으로 업무 맥락 확인',
            unlockedAt: nowIso,
          })
        }
        nextGam = {
          ...curGam,
          currentLevel: nextLevel,
          xp: nextXp,
          badges,
          lastXpGain: {
            amount: 15,
            reason: 'AI 팀장 실무 질문 +15 XP',
            leveledUp: nextLevel > curGam.currentLevel,
            timestamp: nowIso,
          },
        }
      }

      return {
        ...prev,
        gamification: nextGam,
        chatByTask: {
          ...prev.chatByTask,
          [taskId]: [...(prev.chatByTask[taskId] ?? []), candidateMsg],
        },
        logs: [
          ...prev.logs,
          {
            id: makeId('log'),
            timestamp: nowIso,
            virtualTime: vTime,
            stageLabel: `${task.timeSlot} ${task.shortLabel}`,
            category: 'QUESTION',
            title: '팀장에게 실무 제약조건 질의',
            detail: question,
          },
        ],
      }
    })

    try {
      const res = await requestLeadChat({
        candidateName: session.candidateName,
        trackTitle: activeTrack.title,
        trackCategory: activeTrack.category ?? 'design',
        leadName: activeTrack.leadName,
        leadTitle: activeTrack.leadTitle,
        task,
        question,
        history: [...prevHistory, candidateMsg],
      })

      const replyMsg: ChatMessage = {
        id: makeId('msg'),
        taskId,
        role: 'lead',
        content: res.reply,
        taggedHint: res.taggedHint,
        timestamp: new Date().toISOString(),
        virtualTime: formatVirtualTime(session.virtualMinutesFromNine + 1),
      }

      setSession((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          virtualMinutesFromNine: Math.min(540, prev.virtualMinutesFromNine + 1),
          chatByTask: {
            ...prev.chatByTask,
            [taskId]: [...(prev.chatByTask[taskId] ?? []), replyMsg],
          },
        }
      })
    } catch (err) {
      setChatError(err instanceof Error ? err.message : '팀장 응답을 불러오지 못했습니다.')
    } finally {
      setIsChatLoading(false)
    }
  }

  const handleAcknowledgeTwist = () => {
    if (!session || !activeTrack) return
    const twistTask = activeTrack.tasks.find((t) => t.isTwist)
    if (!twistTask) return
    const nowIso = new Date().toISOString()
    const twistLabel = formatVirtualTime(session.twistTimeMinutes)
    const ackTime = formatVirtualTime(session.twistTimeMinutes + 2)

    setSession((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        twistAcknowledged: true,
        activeTaskId: twistTask.id,
        virtualMinutesFromNine: Math.max(prev.virtualMinutesFromNine, prev.twistTimeMinutes + 2),
        logs: [
          ...prev.logs,
          {
            id: makeId('log'),
            timestamp: nowIso,
            virtualTime: ackTime,
            stageLabel: `${twistLabel} 돌발 업무`,
            category: 'TWIST',
            title: '긴급 돌발 브리프 확인 및 대응 착수',
            detail: twistTask.subject,
            status: 'PENDING',
          },
        ],
      }
    })
    setReviewError(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleLogCustomAction = (title: string, detail: string) => {
    setSession((prev) => {
      if (!prev) return prev
      const vTime = formatVirtualTime(prev.virtualMinutesFromNine)
      return {
        ...prev,
        logs: [
          ...prev.logs,
          {
            id: makeId('log'),
            timestamp: new Date().toISOString(),
            virtualTime: vTime,
            stageLabel: `${vTime} 데이터 정제`,
            category: 'BRIEF',
            title,
            detail,
            status: 'PASS',
          },
        ],
      }
    })
  }

  const handleTriggerTwistNow = () => {
    if (!session || !activeTrack || session.twistUnlocked) return
    const twistTask = activeTrack.tasks.find((t) => t.isTwist)
    if (!twistTask) return
    const nowIso = new Date().toISOString()
    const currentMin = Math.max(session.virtualMinutesFromNine, 240)
    const twistLabel = formatVirtualTime(currentMin)

    setSession((prev) => {
      if (!prev || prev.twistUnlocked) return prev
      return {
        ...prev,
        twistTimeMinutes: currentMin,
        twistUnlocked: true,
        twistAcknowledged: false,
        logs: [
          ...prev.logs,
          {
            id: makeId('log'),
            timestamp: nowIso,
            virtualTime: twistLabel,
            stageLabel: `${twistLabel} 돌발 업무`,
            category: 'TWIST',
            title: `${twistLabel} 긴급 돌발 이슈 발생`,
            detail: twistTask.twistBannerTitle || twistTask.subject,
            status: 'REVISE',
          },
        ],
      }
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const generateIgnium = useCallback(async () => {
    if (!session || !activeTrack) return
    setIsIgniumLoading(true)
    setIgniumError(null)

    const submissionsSummary = activeTrack.tasks.map((task) => {
      const subs = session.submissions[task.id] ?? []
      const last = subs[subs.length - 1]
      return {
        timeSlot: task.timeSlot,
        taskTitle: task.shortLabel,
        attempts: subs.length,
        verdict: last?.review.verdict ?? 'PENDING',
        selectedDecisions: (last?.selectedOptionIds ?? []).map(
          (id) => task.options.find((o) => o.id === id)?.title ?? id,
        ),
        rationaleExcerpt: (last?.rationale ?? '').slice(0, 220),
        leadSummary: last?.review.summary ?? '',
        hasImage: Boolean(last?.attachedImage),
      }
    })

    const clarificationCount = Object.values(session.chatByTask).reduce(
      (acc, arr) => acc + arr.filter((c) => c.role === 'candidate').length,
      0,
    )
    const revisionCount = Object.values(session.submissions).reduce(
      (acc, arr) => acc + arr.filter((s) => s.review.verdict === 'REVISE').length,
      0,
    )

    try {
      const report = await requestIgniumReport({
        candidateName: session.candidateName,
        trackTitle: activeTrack.title,
        trackCategory: activeTrack.category ?? 'design',
        leadName: activeTrack.leadName,
        leadTitle: activeTrack.leadTitle,
        averageScores,
        submissionsSummary,
        processLogs: session.logs,
        clarificationCount,
        revisionCount,
        twistTimeLabel,
      })

      setSession((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          virtualMinutesFromNine: 540,
          igniumReport: report,
          logs: [
            ...prev.logs,
            {
              id: makeId('log'),
              timestamp: report.issuedAt,
              virtualTime: '18:00',
              stageLabel: '18:00 IGNIUM',
              category: 'IGNIUM',
              title: `IGNIUM 인증서 발급 완료 (${report.certificateId})`,
              detail: `종합 등급 ${report.overallGrade} · 과정 로그 무결성 검증 완료`,
              status: 'PASS',
            },
          ],
        }
      })
    } catch (err) {
      const apiErr = err instanceof ApiClientError ? err : null
      setIgniumError({
        message: apiErr?.message || (err instanceof Error ? err.message : 'IGNIUM 리포트 생성에 실패했습니다.'),
        detail: apiErr?.detail,
      })
    } finally {
      setIsIgniumLoading(false)
    }
  }, [session, activeTrack, averageScores, twistTimeLabel])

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

  const openApiKeyModal = () => {
    const active = getBrowserAiProvider()
    setModalProvider(active)
    setApiKeyDraft(getBrowserApiKey(active))
    setApiKeyModalOpen(true)
  }

  const handleSwitchModalProvider = (next: AiProvider) => {
    setModalProvider(next)
    setApiKeyDraft(getBrowserApiKey(next))
  }

  const handleSaveBrowserKey = (event: FormEvent) => {
    event.preventDefault()
    const detected = detectProviderFromKey(apiKeyDraft)
    const targetProvider = detected ?? modalProvider
    setBrowserAiProvider(targetProvider)
    setBrowserApiKey(targetProvider, apiKeyDraft)
    const configured = Boolean(apiKeyDraft.trim())
    setAiProvider(targetProvider)
    setModalProvider(targetProvider)
    setHasBrowserKey(configured)
    if (apiMode === 'static-byok') {
      setAiConfigured(configured)
    }
    setReviewError(null)
    setChatError(null)
    setIgniumError(null)
    setApiKeyModalOpen(false)
  }

  const handleClearBrowserKey = () => {
    clearBrowserApiKey(modalProvider)
    setApiKeyDraft('')
    const activeHasKey = Boolean(getBrowserApiKey(aiProvider))
    setHasBrowserKey(activeHasKey)
    if (apiMode === 'static-byok') {
      setAiConfigured(activeHasKey)
    }
  }

  return (
    <div className="ws-app min-h-screen text-[var(--charcoal)]">
      <Header
        view={view}
        session={session}
        allTasksPassed={allTasksPassed}
        apiMode={apiMode}
        aiProvider={aiProvider}
        hasBrowserKey={hasBrowserKey}
        onNavigate={(next) => {
          setView(next)
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
        onReset={handleReset}
        onOpenIgnium={handleOpenIgnium}
        onExitToIntro={handleExitToIntro}
        onOpenApiKeyModal={openApiKeyModal}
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

      <main>
        {view === 'experience' ? (
          <ExperienceModeView
            roleId={experienceRole}
            onSwitchRole={(nextRole) => setExperienceRole(nextRole)}
            onBackToOnboarding={() => {
              setView('onboarding')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
            onProceedToSimulation={(role) => {
              setInitialTrackId(role === 'sales' ? 'sales-b2b' : 'uiux')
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
              handleStartWorkday(pendingCandidate.candidateName, pendingCandidate.trackId, examResult)
            }
          />
        ) : !session || !activeTrack || view === 'onboarding' ? (
          <OnboardingView
            apiMode={apiMode}
            geminiConfigured={aiConfigured}
            initialTrackId={initialTrackId}
            onStartExam={handleStartExam}
            onSkipExamStart={(name, tId) => handleStartWorkday(name, tId, createSkippedExamResult(tId))}
            onStartExperience={handleStartExperience}
            onOpenApiKeyModal={openApiKeyModal}
            onRequestSignOut={() => setSignOutOpen(true)}
          />
        ) : view === 'logs' ? (
          <ProcessLogView
            track={activeTrack}
            session={session}
            allTasksPassed={allTasksPassed}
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
            aiProvider={aiProvider}
            taskStatuses={taskStatuses}
            allTasksPassed={allTasksPassed}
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

      {/* Static-Hosting Browser BYOK Modal (Gemini & Claude) */}
      {apiKeyModalOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#141414]/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="AI API 키 설정"
        >
          <form onSubmit={handleSaveBrowserKey} className="ws-sheet w-full max-w-md p-6 sm:p-7">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
              <div>
                <span className="igno-overline">팀장 피드백 연결</span>
                <h2 className="font-serif-editorial mt-2 flex items-center gap-2 text-[22px] font-bold tracking-[-0.02em] text-[var(--charcoal)]">
                  <KeyRound className="h-4 w-4" />
                  <span>AI 키 연결하기</span>
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setApiKeyModalOpen(false)}
                className="p-1 text-[var(--muted)] hover:text-[var(--charcoal)]"
                aria-label="닫기"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="ws-filter mt-5 grid w-full grid-cols-2" role="tablist" aria-label="AI 제공자 선택">
              <button
                type="button"
                role="tab"
                aria-selected={modalProvider === 'gemini'}
                onClick={() => handleSwitchModalProvider('gemini')}
              >
                Gemini (Google)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={modalProvider === 'claude'}
                onClick={() => handleSwitchModalProvider('claude')}
              >
                Claude (Anthropic)
              </button>
            </div>

            <p className="mt-4 text-[13px] leading-relaxed text-[var(--graphite)]">
              키를 넣으면 팀장 채점, 질문 답변, 퇴근 보고서 총평이 실제 AI로 동작해요. 키는 이 브라우저의{' '}
              <code className="bg-[var(--sand)] px-1 py-0.5 text-[11.5px]">localStorage</code>에만 저장되고, 선택한 AI
              회사 말고는 어디에도 보내지 않습니다.
            </p>

            <div className="mt-4">
              <label htmlFor="browser-ai-key" className="block text-[12.5px] font-medium text-[var(--charcoal)]">
                {modalProvider === 'claude' ? 'Claude (Anthropic) API Key' : 'Gemini (Google) API Key'}
              </label>
              <input
                id="browser-ai-key"
                type="password"
                value={apiKeyDraft}
                onChange={(e) => {
                  const val = e.target.value
                  setApiKeyDraft(val)
                  const detected = detectProviderFromKey(val)
                  if (detected) setModalProvider(detected)
                }}
                placeholder={modalProvider === 'claude' ? 'sk-ant-api03-...' : 'AIza... 또는 AQ...'}
                autoComplete="off"
                className="igno-input mt-1.5"
              />
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-4">
              {getBrowserApiKey(modalProvider) ? (
                <button
                  type="button"
                  onClick={handleClearBrowserKey}
                  className="igno-btn igno-btn--ghost text-[12.5px] text-[var(--revise)]"
                >
                  저장된 키 삭제
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setApiKeyModalOpen(false)}
                  className="igno-btn igno-btn--secondary igno-btn--sm"
                >
                  취소
                </button>
                <button type="submit" className="igno-btn igno-btn--primary igno-btn--sm">
                  저장하기
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

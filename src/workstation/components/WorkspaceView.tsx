import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  Lightbulb,
  Lock,
  Menu,
  MessageSquare,
  Paperclip,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  Upload,
  X,
  Zap,
} from 'lucide-react'
import { IgnoSymbol, StatusChip } from '@/workstation/components/IgnoBrand'
import {
  getDifficultyMode,
  getLevelDifficultyConfig,
  getLevelProfile,
  getPassRules,
  getTaskLevelChallenge,
  getTaskLevelHint,
  getXpProgressToNextLevel,
} from '@/workstation/data/entranceExam'
import {
  SalesDataSandbox,
  SalesEvalSummaryCard,
  SalesInboxSwitcher,
  SalesMiniCalculator,
  SalesReportInputs,
} from '@/workstation/components/SalesWidgets'
import { DifficultyPicker, SkipAdviceCard, SkipOffer, DifficultyGuideCard } from '@/workstation/components/SkipAndDifficulty'
import { GlossaryList, GlossaryText } from '@/workstation/components/Glossary'
import { glossaryTermsIn } from '@/workstation/data/glossary'
import type {
  AttachedImage,
  ChatMessage,
  DesignerTrack,
  DifficultyMode,
  SimulationSession,
  TaskDraft,
  TaskScenario,
  TaskStatus,
} from '@/workstation/types/simulation'
import { formatVirtualTime, processUploadedImage } from '@/workstation/utils/image'

interface WorkspaceViewProps {
  track: DesignerTrack
  session: SimulationSession
  twistTimeLabel: string
  taskStatuses: Record<string, TaskStatus>
  allTasksDone: boolean
  isReviewLoading: boolean
  reviewError: { message: string; detail?: string } | null
  isChatLoading: boolean
  chatError: string | null
  onSelectTask: (taskId: string) => void
  onUpdateDraft: (taskId: string, patch: Partial<TaskDraft>) => void
  onSubmitTask: (taskId: string) => void
  onSendChat: (taskId: string, question: string) => void
  onAcknowledgeTwist: () => void
  onOpenLogs: () => void
  onOpenIgnium: () => void
  onLogCustomAction: (title: string, detail: string) => void
  onTriggerTwistNow: () => void
  /** A skip request is on its way. */
  isSkipping: boolean
  /** Move past a task that was sent back (the server keeps its last grading and returns advice). */
  onSkipTask: (taskId: string) => void
  isDifficultySaving: boolean
  onChangeDifficulty: (mode: DifficultyMode) => void
  /** Why the last skip or difficulty change failed, shown beside those controls. */
  actionError: string | null
}

type WorkStep = 'brief' | 'submit' | 'review'
type MaterialTab = 'sandbox' | 'calc' | 'inbox' | 'metrics' | 'visual'

const EMPTY_DRAFT: TaskDraft = {
  selectedOptionIds: [],
  checkedConstraints: [],
  rationale: '',
  deliverableNotes: '',
  attachedImage: null,
}

function getDefaultMaterialTab(task: TaskScenario, isSales: boolean): MaterialTab {
  if (task.salesConfig?.sandboxType) return 'sandbox'
  if (task.salesConfig?.calculatorType) return 'calc'
  if (task.salesConfig?.inboxEmails && task.salesConfig.inboxEmails.length > 0) return 'inbox'
  if (!isSales) return 'visual'
  return 'metrics'
}

export function WorkspaceView({
  track,
  session,
  twistTimeLabel,
  taskStatuses,
  allTasksDone,
  isReviewLoading,
  reviewError,
  isChatLoading,
  chatError,
  onSelectTask,
  onUpdateDraft,
  onSubmitTask,
  onSendChat,
  onAcknowledgeTwist,
  onOpenLogs,
  onOpenIgnium,
  onLogCustomAction,
  onTriggerTwistNow,
  isSkipping,
  onSkipTask,
  isDifficultySaving,
  onChangeDifficulty,
  actionError,
}: WorkspaceViewProps) {
  // Data tracks (영업, 경영·사무): tables, figures and reports instead of design visuals
  const isSales = (track.category ?? 'design') !== 'design'
  const isAdmin = track.category === 'admin'
  const activeTask: TaskScenario =
    track.tasks.find((t) => t.id === session.activeTaskId) ?? track.tasks[0]
  const activeStatus = taskStatuses[activeTask.id] ?? 'PENDING'
  const draft = session.drafts[activeTask.id] ?? EMPTY_DRAFT
  const submissions = session.submissions[activeTask.id] ?? []
  const chats = session.chatByTask[activeTask.id] ?? []

  const [workStep, setWorkStep] = useState<WorkStep>('brief')
  const [materialTab, setMaterialTab] = useState<MaterialTab>(() =>
    getDefaultMaterialTab(activeTask, isSales),
  )
  const [quickDataOpen, setQuickDataOpen] = useState(false)
  // Open beside the form on desktop; folded on small screens so the form stays near the top
  const [briefPeekOpen, setBriefPeekOpen] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches,
  )
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [selectedAttemptIdx, setSelectedAttemptIdx] = useState<number | null>(null)
  const [dismissedLevelUpTs, setDismissedLevelUpTs] = useState<string | null>(null)
  const [showLevelHint, setShowLevelHint] = useState(true)
  const [showOptionalExtras, setShowOptionalExtras] = useState(() => !isSales)
  const [isDragging, setIsDragging] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [validationError, setValidationError] = useState('')
  const [chatInput, setChatInput] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setWorkStep('brief')
    setMaterialTab(getDefaultMaterialTab(activeTask, isSales))
    setQuickDataOpen(false)
    setSelectedAttemptIdx(null)
    setValidationError('')
  }, [activeTask.id, isSales])

  useEffect(() => {
    if (!drawerOpen && !chatOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false)
        setChatOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [drawerOpen, chatOpen])

  useEffect(() => {
    if (!chatOpen) return
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [chatOpen, chats.length, isChatLoading, chatError])

  const gamification = session.gamification ?? {
    startingLevel: 1 as const,
    currentLevel: 1 as const,
    xp: 0,
    badges: [],
  }
  const levelProfile = getLevelProfile(gamification.currentLevel)
  const difficulty = getLevelDifficultyConfig(gamification.currentLevel)
  // The pass line the server grades the next submission against (level and chosen difficulty)
  const difficultyMode: DifficultyMode = session.difficulty ?? 'normal'
  const rules = getPassRules(gamification.currentLevel, difficultyMode)
  const activeSkip = session.skips?.[activeTask.id] ?? null
  const xpProgress = getXpProgressToNextLevel(gamification.xp, gamification.currentLevel)
  const guide = activeTask.difficultyGuide
  // 어려움 hides the tips; 쉬움 shows its steps instead of hiding anything
  const levelHint = guide?.mode === 'hard' ? null : getTaskLevelHint(activeTask.id, gamification.currentLevel)
  const levelChallenge = getTaskLevelChallenge(activeTask.id, gamification.currentLevel)
  // The workplace terms this task's brief, options and prompts use
  const taskTerms = glossaryTermsIn([
    activeTask.subject,
    activeTask.summary,
    ...activeTask.briefParagraphs,
    ...activeTask.constraints,
    activeTask.decisionPrompt,
    ...activeTask.options.flatMap((o) => [o.title, o.detail, o.tradeoff]),
    activeTask.rationalePrompt,
    activeTask.deliverablePrompt,
    ...(activeTask.salesConfig?.inboxEmails ?? []).flatMap((e) => [e.subject, ...e.bodyParagraphs]),
    levelHint ?? '',
    levelChallenge ?? '',
    ...(guide?.steps ?? []),
  ])

  const latestSubmission = submissions.length > 0 ? submissions[submissions.length - 1] : null
  const viewedSubmission =
    selectedAttemptIdx !== null && submissions[selectedAttemptIdx]
      ? submissions[selectedAttemptIdx]
      : latestSubmission

  const hasInboxEmails = Boolean(
    activeTask.salesConfig?.inboxEmails && activeTask.salesConfig.inboxEmails.length > 0,
  )
  const hasQuickTools = Boolean(
    activeTask.salesConfig?.sandboxType || activeTask.salesConfig?.calculatorType,
  )
  const extrasExpanded =
    showOptionalExtras || Boolean(draft.attachedImage) || Boolean(draft.deliverableNotes.trim())

  const materialTabs: Array<{ id: MaterialTab; label: string }> = [
    ...(activeTask.salesConfig?.sandboxType ? [{ id: 'sandbox' as const, label: '데이터 표' }] : []),
    ...(activeTask.salesConfig?.calculatorType ? [{ id: 'calc' as const, label: '계산기' }] : []),
    ...(hasInboxEmails
      ? [{ id: 'inbox' as const, label: `메일함 (${activeTask.salesConfig!.inboxEmails!.length})` }]
      : []),
    ...(!isSales ? [{ id: 'visual' as const, label: '참고 시안' }] : []),
    { id: 'metrics' as const, label: '핵심 수치' },
  ]
  const resolvedMaterialTab = materialTabs.some((t) => t.id === materialTab)
    ? materialTab
    : materialTabs[0]?.id ?? 'metrics'

  const toggleOption = (optionId: string) => {
    setValidationError('')
    if (activeTask.decisionMultiSelect) {
      const exists = draft.selectedOptionIds.includes(optionId)
      const next = exists
        ? draft.selectedOptionIds.filter((id) => id !== optionId)
        : [...draft.selectedOptionIds, optionId]
      onUpdateDraft(activeTask.id, { selectedOptionIds: next })
    } else {
      onUpdateDraft(activeTask.id, { selectedOptionIds: [optionId] })
    }
  }

  const handleImageFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setUploadError('')
    try {
      const processed: AttachedImage = await processUploadedImage(files[0])
      onUpdateDraft(activeTask.id, { attachedImage: processed })
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : '이미지 처리 중 오류가 발생했습니다.')
    }
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    void handleImageFiles(event.dataTransfer.files)
  }

  const handleFormSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (draft.selectedOptionIds.length === 0) {
      setValidationError('실무 선택지를 최소 1개 이상 골라 주세요.')
      return
    }
    const salesInputMode = activeTask.salesConfig?.inputMode
    if (salesInputMode === 'select-targets' && (draft.selectedTargetIds?.length ?? 0) === 0) {
      setValidationError('고를 대상 ID를 최소 1개 이상 선택해 주세요.')
      return
    }
    if (
      salesInputMode === 'numeric' &&
      (draft.numericValue === null || draft.numericValue === undefined || Number.isNaN(draft.numericValue))
    ) {
      setValidationError(`${activeTask.salesConfig?.numericInput?.label ?? '계산한 수치'}를 입력해 주세요.`)
      return
    }
    if (
      salesInputMode === 'promo-roi' &&
      (draft.submittedRoiPct === null ||
        draft.submittedRoiPct === undefined ||
        Number.isNaN(draft.submittedRoiPct))
    ) {
      setValidationError('계산한 순 판촉 ROI(%) 수치를 입력해 주세요.')
      return
    }
    const minLen = rules.minRationaleLength
    if (draft.rationale.trim().length < minLen) {
      setValidationError(
        `${levelProfile.code} ${levelProfile.title} 기준에서는 판단 근거를 ${minLen}자 이상 작성해야 제출할 수 있습니다.`,
      )
      return
    }
    setValidationError('')
    setSelectedAttemptIdx(null)
    setWorkStep('review')
    onSubmitTask(activeTask.id)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleChatSubmit = (event: FormEvent) => {
    event.preventDefault()
    const q = chatInput.trim()
    if (!q || isChatLoading) return
    setChatInput('')
    onSendChat(activeTask.id, q)
  }

  const nextTask = track.tasks.find((t) => t.order === activeTask.order + 1)
  const nextTaskUnlocked = nextTask ? taskStatuses[nextTask.id] !== 'LOCKED' : false
  const twistTask = track.tasks.find((t) => t.isTwist)
  const passedCount = Object.values(taskStatuses).filter((s) => s === 'PASS' || s === 'SKIPPED').length
  const questionCount = chats.filter((c) => c.role === 'candidate').length
  const rationaleLength = draft.rationale.trim().length
  const rationalePct = Math.min(100, Math.round((rationaleLength / Math.max(1, rules.minRationaleLength)) * 100))

  const viewedAvgScore = viewedSubmission
    ? Math.round(
        (viewedSubmission.review.scores.problemDefinition +
          viewedSubmission.review.scores.visualCraft +
          viewedSubmission.review.scores.designRationale +
          viewedSubmission.review.scores.communication) /
          4,
      )
    : null

  return (
    <>
      <div className="igno-enter ws-shell pb-28 pt-8 md:pt-12">
      {/* ================= 1. TASK HEADER ================= */}
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[12.5px] text-[var(--muted)]">
            <span className="text-[var(--charcoal)]">과제</span>
            <span className="ws-num -ml-1.5 text-[17px] text-[var(--charcoal)]">
              0{activeTask.order}
              <span className="text-[var(--stone)]"> / 0{track.tasks.length}</span>
            </span>
            <span className="tabular-nums">{activeTask.timeSlot}</span>
            <span aria-hidden="true">·</span>
            <span>{activeTask.senderName}</span>
            {activeStatus === 'PASS' && <StatusChip status="PASS" label="승인" />}
            {activeStatus === 'REVISE' && <StatusChip status="REVISE" label="수정 요청" />}
            {activeStatus === 'SKIPPED' && <StatusChip status="NEUTRAL" label="건너뜀" />}
          </div>
          <h1 className="ws-title mt-3">{activeTask.shortLabel}</h1>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            title="직급, 경험치, 활동 기록"
            className="hidden items-baseline gap-1.5 px-2 text-[12.5px] text-[var(--muted)] transition-colors hover:text-[var(--charcoal)] sm:inline-flex"
          >
            <span className="font-medium text-[var(--charcoal)]">{levelProfile.code}</span>
            <span>{levelProfile.title}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{gamification.xp} XP</span>
            <span aria-hidden="true">·</span>
            <span>난이도 {getDifficultyMode(difficultyMode).label}</span>
          </button>
          <button
            type="button"
            aria-expanded={chatOpen}
            aria-controls="ws-chat-drawer"
            onClick={() => setChatOpen(true)}
            className="igno-btn igno-btn--secondary igno-btn--sm"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>팀장에게 묻기</span>
            {questionCount > 0 && (
              <span className="tabular-nums text-[11.5px] text-[var(--muted)]">{questionCount}</span>
            )}
          </button>
          <button
            type="button"
            aria-expanded={drawerOpen}
            aria-controls="ws-burger-drawer"
            onClick={() => setDrawerOpen(true)}
            className="ws-icon-btn"
            aria-label="메뉴 열기"
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Signature stairs: the day's tasks, clickable */}
      <nav
        aria-label="오늘의 과제"
        className="ws-stairs mt-8"
        style={{ gridTemplateColumns: `repeat(${track.tasks.length}, minmax(0, 1fr))` }}
      >
        {track.tasks.map((task, idx) => {
          const st = taskStatuses[task.id]
          const isActive = task.id === activeTask.id
          const locked = st === 'LOCKED'
          const state =
            st === 'PASS' ? 'done' : st === 'SKIPPED' ? 'skipped' : st === 'REVISE' ? 'revise' : isActive ? 'current' : 'todo'
          const barClass =
            state === 'done'
              ? 'igno-stair-done'
              : state === 'skipped'
                ? 'igno-stair-skipped'
                : state === 'revise'
                ? 'igno-stair-revise'
                : state === 'current'
                  ? 'igno-stair-current'
                  : 'igno-stair-todo'
          return (
            <button
              key={task.id}
              type="button"
              disabled={locked}
              onClick={() => onSelectTask(task.id)}
              className="ws-stair"
              data-state={state}
              aria-current={isActive ? 'step' : undefined}
              title={locked ? '앞 과제를 마치면 열려요' : task.subject}
            >
              <span className="flex h-[58px] items-end">
                <span className={`ws-stair-bar ${barClass}`} style={{ height: `${14 + idx * 14}px` }} />
              </span>
              <span className="ws-stair-meta">
                {locked && <Lock className="h-3 w-3 shrink-0 self-center text-[var(--stone)]" aria-label="잠김" />}
                <span className="ws-num">0{task.order}</span>
                <span className="ws-stair-label">
                  {task.shortLabel}
                  {task.isTwist && <span className="text-[var(--revise)]"> · 돌발</span>}
                  {st === 'SKIPPED' && <span className="text-[var(--muted)]"> · 건너뜀</span>}
                </span>
              </span>
            </button>
          )
        })}
      </nav>

      {/* Level-up notice (only on an actual level up) */}
      {gamification.lastXpGain?.leveledUp &&
        dismissedLevelUpTs !== gamification.lastXpGain.timestamp && (
          <div className="ws-toast mt-8" role="status">
            <IgnoSymbol className="ws-toast-mark h-6 w-auto" />
            <div className="min-w-0 flex-1">
              <div className="text-[13.5px] font-medium">
                {levelProfile.code} {levelProfile.title}로 올라갔어요
              </div>
              <div className="text-[12px] text-[var(--ivory)]/65">
                +{gamification.lastXpGain.amount} XP · 다음 과제부터 기준 상향
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDismissedLevelUpTs(gamification.lastXpGain?.timestamp ?? null)}
              className="p-1 text-[var(--ivory)]/70 hover:text-[var(--ivory)]"
              aria-label="알림 닫기"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

      {/* Urgent twist */}
      {session.twistUnlocked && !session.twistAcknowledged && twistTask && (
        <div role="alert" className="ws-toast mt-8 flex-col items-start sm:flex-row sm:items-center">
          <Zap className="h-5 w-5 shrink-0 text-[var(--revise-dark)]" />
          <div className="min-w-0 flex-1">
            <div className="tabular-nums text-[11.5px] text-[var(--revise-dark)]">
              {twistTimeLabel} · 급한 메일이 왔어요
            </div>
            <p className="font-serif-editorial mt-0.5 text-[16px] font-bold"><GlossaryText text={twistTask.twistBannerTitle ?? ''} /></p>
          </div>
          <button
            type="button"
            onClick={() => {
              setWorkStep('brief')
              onAcknowledgeTwist()
            }}
            className="igno-btn igno-btn--reverse igno-btn--sm w-full shrink-0 sm:w-auto"
          >
            <span>메일 열기</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* All tasks done */}
      {allTasksDone && (
        <div className="ws-toast mt-8 flex-col items-start sm:flex-row sm:items-center" role="status">
          <IgnoSymbol className="ws-toast-mark h-6 w-auto" />
          <div className="min-w-0 flex-1">
            <div className="text-[13.5px] font-medium">오늘 과제 완료</div>
            <div className="text-[12px] text-[var(--ivory)]/65">퇴근 보고서에서 IGNIUM 인증서를 발급받으세요.</div>
          </div>
          <button
            type="button"
            onClick={onOpenIgnium}
            className="igno-btn igno-btn--reverse igno-btn--sm w-full shrink-0 sm:w-auto"
          >
            <span>퇴근 보고서 열기</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* ================= 2. STEP TABS ================= */}
      <div role="tablist" aria-label="과제 진행 단계" className="ws-tabs mb-10 mt-10">
        {[
          { id: 'brief' as const, no: 'i', label: '과제 읽기' },
          { id: 'submit' as const, no: 'ii', label: '답안 쓰기' },
          { id: 'review' as const, no: 'iii', label: '피드백' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={workStep === tab.id}
            onClick={() => setWorkStep(tab.id)}
            className="ws-tab"
          >
            <span className="ws-num">{tab.no}</span>
            <span>{tab.label}</span>
            {tab.id === 'review' && submissions.length > 0 && (
              <span className="ws-tab-meta tabular-nums">{submissions.length}회</span>
            )}
          </button>
        ))}
      </div>

      {/* ================= STEP 1: BRIEF & INTEGRATED MATERIALS ================= */}
      {workStep === 'brief' && (
        <article>
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
            <div className="min-w-0 lg:col-span-5">
              <div className="flex items-center gap-3">
                <img
                  src={track.leadAvatar}
                  alt=""
                  className="h-9 w-9 rounded-full border border-[var(--border)] object-cover"
                />
                <div className="text-[12.5px] leading-tight">
                  <div className="font-medium text-[var(--charcoal)]">{activeTask.senderName}</div>
                  <div className="tabular-nums text-[var(--muted)]">오늘 {activeTask.timeSlot}에 보낸 메일</div>
                </div>
              </div>

              <h2 className="font-serif-editorial mt-6 text-[22px] font-bold leading-snug tracking-[-0.02em] text-[var(--charcoal)] sm:text-[25px]">
                {activeTask.subject}
              </h2>

              {hasInboxEmails ? (
                <p className="ws-prose mt-5">
                  <GlossaryText text={activeTask.summary} />
                </p>
              ) : (
                <div className="ws-prose mt-5 space-y-4">
                  {activeTask.briefParagraphs.map((para, i) => (
                    <p key={i}><GlossaryText text={para} /></p>
                  ))}
                </div>
              )}

              {/* Clean Bulleted Constraints */}
              <div className="mt-8">
                <div className="igno-overline">꼭 지켜야 할 조건</div>
                <ol className="mt-3 border-t border-[var(--border)]">
                  {activeTask.constraints.map((c, i) => (
                    <li
                      key={c}
                      className="flex items-baseline gap-4 border-b border-[var(--border)] py-3 text-[13.5px] leading-relaxed text-[var(--charcoal)]"
                    >
                      <span className="ws-num w-5 shrink-0 text-[16px] text-[var(--muted)]">{i + 1}</span>
                      <span>
                        <GlossaryText text={c} />
                        {c === guide?.extraConstraint && <span className="ml-1.5 text-[11px] font-medium text-[var(--revise)]">어려움 추가</span>}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              <DifficultyGuideCard guide={guide} />

              {/* Level Hint (LV.1~2) or Level Challenge (LV.3~4) */}
              {levelHint && (
                <div className="mt-6 rounded-[12px] bg-[var(--sand)] px-4 py-3.5">
                  <button
                    type="button"
                    aria-expanded={showLevelHint}
                    onClick={() => setShowLevelHint((prev) => !prev)}
                    className="flex w-full items-center justify-between text-[12.5px] font-medium text-[var(--charcoal)]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Lightbulb className="h-3.5 w-3.5 text-[var(--pending)]" />
                      <span>막히면 펼쳐 보세요 · {levelProfile.code} 팁</span>
                    </span>
                    {showLevelHint ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>
                  {showLevelHint && (
                    <p className="mt-2 text-[13px] leading-relaxed text-[var(--graphite)]">
                      <GlossaryText text={levelHint} />
                    </p>
                  )}
                </div>
              )}

              {levelChallenge && (
                <div className="mt-6 rounded-[12px] border border-[var(--charcoal)] px-4 py-3.5">
                  <div className="flex items-center justify-between gap-2 text-[12.5px] font-medium text-[var(--charcoal)]">
                    <span className="inline-flex items-center gap-1.5">
                      <Zap className="h-3.5 w-3.5 text-[var(--revise)]" />
                      <span>{levelProfile.code} 추가 미션 ({difficulty.difficultyLabel})</span>
                    </span>
                    <span className="text-[11px] text-[var(--muted)]">
                      {rules.missionRequired ? '필수 반영' : '선택 · 쉬움 난이도'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--charcoal)]">
                    <GlossaryText text={levelChallenge} />
                  </p>
                </div>
              )}

              <GlossaryList key={activeTask.id} entries={taskTerms} />
            </div>

            {/* Integrated Materials Viewer (1 view at a time via clean sub-tabs) */}
            <div className="min-w-0 lg:col-span-7">
              <div className="ws-card overflow-hidden lg:sticky lg:top-24">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3 sm:px-5">
                  <span className="igno-overline">참고 자료</span>
                  <div className="ws-filter" role="tablist" aria-label="참고 자료 전환">
                    {materialTabs.map((t) => {
                      const active = resolvedMaterialTab === t.id
                      return (
                        <button
                          key={t.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setMaterialTab(t.id)}
                        >
                          {t.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="p-4 sm:p-5">
                  {resolvedMaterialTab === 'sandbox' && activeTask.salesConfig?.sandboxType && (
                    <SalesDataSandbox
                      sandboxType={activeTask.salesConfig.sandboxType}
                      auditTable={activeTask.salesConfig.auditTable}
                      bare={guide?.mode === 'hard'}
                      onLogAction={onLogCustomAction}
                    />
                  )}

                  {resolvedMaterialTab === 'calc' && activeTask.salesConfig?.calculatorType && (
                    <SalesMiniCalculator
                      type={activeTask.salesConfig.calculatorType}
                      defaultQuotePrice={activeTask.salesConfig.defaultQuotePrice}
                      defaultCost={activeTask.salesConfig.defaultCost}
                      targetMarginPct={Math.max(
                        activeTask.salesConfig.targetMarginPct ?? 25,
                        rules.b2bTargetMarginPct,
                      )}
                      onApplyMargin={(proposedPrice, discountRate) => {
                        onUpdateDraft(activeTask.id, { proposedPrice, discountRate })
                        setWorkStep('submit')
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                      onApplyRoi={(roiPct) => {
                        onUpdateDraft(activeTask.id, { submittedRoiPct: roiPct })
                        setWorkStep('submit')
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                    />
                  )}

                  {resolvedMaterialTab === 'inbox' && hasInboxEmails && (
                    <SalesInboxSwitcher emails={activeTask.salesConfig!.inboxEmails!} />
                  )}

                  {resolvedMaterialTab === 'visual' && !isSales && (
                    <figure>
                      <img
                        src={activeTask.referenceImage}
                        alt={activeTask.referenceTitle}
                        className="h-56 w-full rounded-[10px] object-cover lg:h-[22rem]"
                      />
                      <figcaption className="ws-caption mt-3">
                        {activeTask.referenceCaption}
                      </figcaption>
                    </figure>
                  )}

                  {resolvedMaterialTab === 'metrics' && (
                    <div className="grid grid-cols-2 gap-px border border-[var(--border)] bg-[var(--border)] sm:grid-cols-4">
                      {activeTask.metrics.map((m) => (
                        <div key={m.label} className="bg-[var(--ivory)] px-3 py-2.5">
                          <div className="text-[11px] text-[var(--muted)]"><GlossaryText text={m.label} /></div>
                          <div
                            className={`tabular-nums mt-0.5 text-[15px] font-semibold ${
                              m.status === 'critical'
                                ? 'text-[var(--revise)]'
                                : m.status === 'warning'
                                  ? 'text-[var(--pending)]'
                                  : 'text-[var(--charcoal)]'
                            }`}
                          >
                            {m.value}
                          </div>
                          {m.note && (
                            <div className="mt-0.5 text-[10.5px] text-[var(--stone)]"><GlossaryText text={m.note} /></div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Single Primary CTA */}
          <div className="ws-actionbar -mx-[var(--ws-pad)] px-[var(--ws-pad)]">
            <div className="ws-actionbar-inner">
            <span />
            <button
              type="button"
              onClick={() => {
                setWorkStep('submit')
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
              className="igno-btn igno-btn--primary w-full sm:w-auto"
            >
              <span>답안 쓰러 가기</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            </div>
          </div>
        </article>
      )}

      {/* ================= STEP 2: FOCUSED SUBMISSION FORM ================= */}
      {workStep === 'submit' && activeSkip && (
        <div className="max-w-[640px] py-6">
          <h2 className="font-serif-editorial text-[22px] font-bold tracking-[-0.02em]">건너뛴 과제예요</h2>
          <p className="ws-prose mt-3">
            {activeSkip.basedOnAttempt}차 제출 결과로 마무리했어요. 건너뛴 과제는 다시 제출할 수 없고, 팀장의 조언은
            피드백 탭에서 볼 수 있어요.
          </p>
          <button
            type="button"
            onClick={() => setWorkStep('review')}
            className="igno-btn igno-btn--primary mt-8"
          >
            <span>팀장 조언 보기</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {workStep === 'submit' && !activeSkip && (() => {
        const strategyChoicesSection = (
          <div>
            <div className="mb-4 flex items-baseline gap-3">
              <span className="ws-num text-[22px] leading-none">1</span>
              <div>
                <div className="text-[15px] font-medium text-[var(--charcoal)]"><GlossaryText text={activeTask.decisionPrompt} /></div>
                {activeTask.decisionMultiSelect && !activeTask.decisionPrompt.includes('선택') && (
                  <div className="ws-caption mt-0.5">복수 선택 가능</div>
                )}
              </div>
            </div>
            <div className="space-y-2.5">
              {activeTask.options.map((opt) => {
                const selected = draft.selectedOptionIds.includes(opt.id)
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleOption(opt.id)}
                    className="ws-choice"
                  >
                    <span
                      className={`ws-choice-mark ${activeTask.decisionMultiSelect ? 'ws-choice-mark--square' : ''}`}
                    >
                      {selected && <Check className="h-3 w-3" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-[14px] font-medium text-[var(--charcoal)]">
                          <GlossaryText text={opt.title} />
                        </span>
                        <span className="tabular-nums text-[10.5px] tracking-[0.12em] text-[var(--stone)]">
                          {opt.code}
                        </span>
                      </div>
                      <p className="mt-1 text-[13px] leading-relaxed text-[var(--graphite)]">
                        <GlossaryText text={opt.detail} />
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        )

        const rationaleAndExtrasSection = (
          <>
            <div>
              <div className="mb-4 flex items-baseline gap-3">
                <span className="ws-num text-[22px] leading-none">2</span>
                <label htmlFor="rationale-input" className="text-[15px] font-medium text-[var(--charcoal)]">
                  <GlossaryText text={activeTask.rationalePrompt} />
                </label>
              </div>

              {levelChallenge && (
                <p className="mb-2 border-l-2 border-[var(--charcoal)] bg-[var(--sand)]/55 px-2.5 py-1.5 text-[12px] text-[var(--charcoal)]">
                  <GlossaryText text={levelChallenge} />
                </p>
              )}

              <textarea
                id="rationale-input"
                rows={5}
                value={draft.rationale}
                onChange={(e) => {
                  setValidationError('')
                  onUpdateDraft(activeTask.id, { rationale: e.target.value })
                }}
                placeholder={activeTask.rationalePlaceholder}
                className={`igno-textarea ${
                  validationError && draft.rationale.trim().length < rules.minRationaleLength
                    ? 'igno-textarea--error'
                    : ''
                }`}
              />
              <div
                className="ws-meter mt-2"
                data-done={rationaleLength >= rules.minRationaleLength}
                aria-hidden="true"
              >
                <span style={{ width: `${rationalePct}%` }} />
              </div>
              <div className="ws-caption mt-1.5 flex justify-between gap-3 tabular-nums">
                <span>
                  {rationaleLength >= rules.minRationaleLength
                    ? '제출할 수 있는 분량이에요'
                    : `${rules.minRationaleLength - rationaleLength}자 더 쓰면 제출할 수 있어요`}
                </span>
                <span>
                  {rationaleLength} / {rules.minRationaleLength}자
                </span>
              </div>
            </div>

            {/* Collapsible Optional Section */}
            <div className="border-t border-[var(--border)] pt-4">
              <button
                type="button"
                aria-expanded={extrasExpanded}
                onClick={() => setShowOptionalExtras((prev) => !prev)}
                className="flex w-full items-center justify-between text-[12.5px] font-medium text-[var(--muted)] hover:text-[var(--charcoal)]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Paperclip className="h-3.5 w-3.5" />
                  <span>추가 메모 · 이미지 첨부 (선택)</span>
                </span>
                {extrasExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>

              {extrasExpanded && (
                <div className="mt-3.5 space-y-3.5">
                  <div>
                    <label
                      htmlFor="deliverable-input"
                      className="mb-1.5 block text-[12.5px] font-medium text-[var(--charcoal)]"
                    >
                      <GlossaryText text={activeTask.deliverablePrompt} />
                    </label>
                    <input
                      id="deliverable-input"
                      type="text"
                      value={draft.deliverableNotes}
                      onChange={(e) => onUpdateDraft(activeTask.id, { deliverableNotes: e.target.value })}
                      placeholder={activeTask.deliverablePlaceholder}
                      className="igno-input"
                    />
                  </div>

                  <div>
                    {draft.attachedImage ? (
                      <div className="border border-[var(--charcoal)] bg-[var(--sand)] p-3">
                        <img
                          src={draft.attachedImage.dataUrl}
                          alt="첨부 이미지 미리보기"
                          className="max-h-52 w-full bg-[var(--ivory)] object-contain"
                        />
                        <div className="mt-2 flex items-center justify-between gap-2 text-[12px]">
                          <span className="truncate font-medium text-[var(--charcoal)]">
                            {draft.attachedImage.fileName} ({draft.attachedImage.sizeKb}KB)
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateDraft(activeTask.id, { attachedImage: null })}
                            className="inline-flex shrink-0 items-center gap-1 text-[var(--revise)] hover:underline"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>제거</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        onDragOver={(e) => {
                          e.preventDefault()
                          setIsDragging(true)
                        }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            fileInputRef.current?.click()
                          }
                        }}
                        className={`flex cursor-pointer items-center justify-center gap-2 border border-dashed px-4 py-3.5 text-center transition-colors ${
                          isDragging
                            ? 'border-[var(--charcoal)] bg-[var(--sand)]'
                            : 'border-[var(--stone)] bg-[var(--ivory)] hover:border-[var(--charcoal)]'
                        }`}
                      >
                        <Upload className="h-4 w-4 text-[var(--muted)]" />
                        <span className="text-[12.5px] font-medium text-[var(--charcoal)]">
                          {isAdmin
                            ? '검수표·문서 캡처 첨부 (선택)'
                            : isSales
                              ? '견적·분석 이미지 첨부 (선택)'
                              : '시안 이미지 첨부 (선택)'}
                        </span>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            void handleImageFiles(e.target.files)
                            e.target.value = ''
                          }}
                        />
                      </div>
                    )}
                    {uploadError && <p className="mt-1.5 text-[12px] text-[var(--revise)]">{uploadError}</p>}
                  </div>
                </div>
              )}
            </div>
          </>
        )

        return (
          <form onSubmit={handleFormSubmit}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-serif-editorial text-[22px] font-bold tracking-[-0.02em] text-[var(--charcoal)]">
                {activeStatus === 'REVISE' ? '수정본 작성' : '답안 작성'}
              </h2>
              <span className="ws-caption tabular-nums">
                난이도 {getDifficultyMode(difficultyMode).label} ·{' '}
                {submissions.length === 0
                  ? '첫 제출'
                  : activeStatus === 'REVISE'
                    ? `${submissions.length + 1}번째 제출`
                    : `${submissions.length}번 제출함`}
              </span>
            </div>

            {/* The brief, kept at hand while writing: mail on the left, conditions on the right */}
            <section className="ws-card mt-6 overflow-hidden" aria-label="과제 다시 보기">
              <button
                type="button"
                aria-expanded={briefPeekOpen}
                aria-controls="ws-brief-peek"
                onClick={() => setBriefPeekOpen((prev) => !prev)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left sm:px-5"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
                  <span className="igno-overline shrink-0">과제 다시 보기</span>
                  <span className="hidden truncate text-[13px] text-[var(--charcoal)] sm:inline">
                    {activeTask.subject}
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-[12px] text-[var(--muted)]">
                  {briefPeekOpen ? '접기' : '펼치기'}
                  {briefPeekOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </span>
              </button>
              {briefPeekOpen && (
                <div
                  id="ws-brief-peek"
                  className="grid gap-6 border-t border-[var(--border)] px-4 py-4 sm:px-5 lg:grid-cols-12 lg:gap-8"
                >
                  <div className="min-w-0 lg:col-span-7">
                    <div className="ws-caption tabular-nums">
                      {activeTask.senderName} · 오늘 {activeTask.timeSlot}
                    </div>
                    <p className="mt-1 text-[14px] font-medium text-[var(--charcoal)] sm:hidden">
                      {activeTask.subject}
                    </p>
                    <div className="mt-3 max-h-56 space-y-3 overflow-y-auto pr-2 text-[13.5px] leading-relaxed text-[var(--graphite)]">
                      {hasInboxEmails ? (
                        <p><GlossaryText text={activeTask.summary} /></p>
                      ) : (
                        activeTask.briefParagraphs.map((para, i) => <p key={i}><GlossaryText text={para} /></p>)
                      )}
                    </div>
                  </div>
                  <div className="min-w-0 lg:col-span-5">
                    <div className="igno-overline">꼭 지켜야 할 조건</div>
                    <ol className="mt-2">
                      {activeTask.constraints.map((c, i) => (
                        <li
                          key={c}
                          className="flex items-baseline gap-3 border-b border-[var(--border)] py-2 text-[13px] leading-relaxed text-[var(--charcoal)] last:border-b-0"
                        >
                          <span className="ws-num w-4 shrink-0 text-[14px] text-[var(--muted)]">{i + 1}</span>
                          <span>
                        <GlossaryText text={c} />
                        {c === guide?.extraConstraint && <span className="ml-1.5 text-[11px] font-medium text-[var(--revise)]">어려움 추가</span>}
                      </span>
                        </li>
                      ))}
                    </ol>
                    {guide?.mode === 'easy' && <DifficultyGuideCard guide={guide} />}
                  </div>
                </div>
              )}
            </section>

            {/* Mobile / Tablet Quick Material Peek inside Submit tab */}
            {hasQuickTools && (
              <div className="mt-6 overflow-hidden rounded-[12px] border border-[var(--border)] lg:hidden">
                <button
                  type="button"
                  onClick={() => setQuickDataOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between px-3.5 py-2 text-[12px] font-semibold text-[var(--charcoal)]"
                >
                  <span>표 · 계산기 빠르게 보기</span>
                  {quickDataOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
                {quickDataOpen && (
                  <div className="space-y-3 border-t border-[var(--border)] bg-[var(--ivory)] p-3">
                    {activeTask.salesConfig?.sandboxType && (
                      <SalesDataSandbox
                        sandboxType={activeTask.salesConfig.sandboxType}
                        auditTable={activeTask.salesConfig.auditTable}
                        bare={guide?.mode === 'hard'}
                        onLogAction={onLogCustomAction}
                      />
                    )}
                    {activeTask.salesConfig?.calculatorType && (
                      <SalesMiniCalculator
                        type={activeTask.salesConfig.calculatorType}
                        defaultQuotePrice={activeTask.salesConfig.defaultQuotePrice}
                        defaultCost={activeTask.salesConfig.defaultCost}
                        targetMarginPct={Math.max(
                          activeTask.salesConfig.targetMarginPct ?? 25,
                          rules.b2bTargetMarginPct,
                        )}
                        onApplyMargin={(proposedPrice, discountRate) =>
                          onUpdateDraft(activeTask.id, { proposedPrice, discountRate })
                        }
                        onApplyRoi={(roiPct) =>
                          onUpdateDraft(activeTask.id, { submittedRoiPct: roiPct })
                        }
                      />
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
              {hasQuickTools ? (
                <>
                  <div className="min-w-0 space-y-10 lg:col-span-6">
                    {strategyChoicesSection}
                    {isSales && (
                      <SalesReportInputs
                        task={activeTask}
                        draft={draft}
                        onUpdateDraft={(patch) => onUpdateDraft(activeTask.id, patch)}
                        overrideTargetMarginPct={rules.b2bTargetMarginPct}
                        overrideRoiTolerancePct={rules.retailRoiTolerancePct}
                      />
                    )}
                    {rationaleAndExtrasSection}
                  </div>

                  <aside className="ws-card hidden min-w-0 space-y-4 p-5 lg:sticky lg:top-24 lg:col-span-6 lg:block">
                    <div className="igno-overline">옆에 두고 보는 표 · 계산기</div>
                    {activeTask.salesConfig?.sandboxType && (
                      <SalesDataSandbox
                        sandboxType={activeTask.salesConfig.sandboxType}
                        auditTable={activeTask.salesConfig.auditTable}
                        bare={guide?.mode === 'hard'}
                        onLogAction={onLogCustomAction}
                      />
                    )}
                    {activeTask.salesConfig?.calculatorType && (
                      <SalesMiniCalculator
                        type={activeTask.salesConfig.calculatorType}
                        defaultQuotePrice={activeTask.salesConfig.defaultQuotePrice}
                        defaultCost={activeTask.salesConfig.defaultCost}
                        targetMarginPct={Math.max(
                          activeTask.salesConfig.targetMarginPct ?? 25,
                          rules.b2bTargetMarginPct,
                        )}
                        onApplyMargin={(proposedPrice, discountRate) =>
                          onUpdateDraft(activeTask.id, { proposedPrice, discountRate })
                        }
                        onApplyRoi={(roiPct) =>
                          onUpdateDraft(activeTask.id, { submittedRoiPct: roiPct })
                        }
                      />
                    )}
                  </aside>
                </>
              ) : (
                <>
                  <div className="min-w-0 space-y-10 lg:col-span-6">
                    {strategyChoicesSection}
                    {isSales && (
                      <SalesReportInputs
                        task={activeTask}
                        draft={draft}
                        onUpdateDraft={(patch) => onUpdateDraft(activeTask.id, patch)}
                        overrideTargetMarginPct={rules.b2bTargetMarginPct}
                        overrideRoiTolerancePct={rules.retailRoiTolerancePct}
                      />
                    )}
                  </div>

                  <div className="min-w-0 space-y-6 lg:col-span-6">
                    {rationaleAndExtrasSection}
                  </div>
                </>
              )}
            </div>

            {validationError && (
              <div role="alert" className="mt-6 flex items-start gap-2 rounded-[10px] border border-[var(--revise-border)] bg-[var(--revise-bg)] px-4 py-3 text-[13px] text-[var(--revise)]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{validationError}</span>
              </div>
            )}

            {/* Single Primary Submit CTA */}
            <div className="ws-actionbar -mx-[var(--ws-pad)] px-[var(--ws-pad)]">
              <div className="ws-actionbar-inner">
              <div className="flex items-center gap-5 text-[12.5px] text-[var(--muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className={`inline-flex h-4 w-4 items-center justify-center rounded-full border text-[var(--ivory)] ${draft.selectedOptionIds.length > 0 ? 'border-[var(--charcoal)] bg-[var(--charcoal)]' : 'border-[var(--border)]'}`}>
                    {draft.selectedOptionIds.length > 0 && <Check className="h-2.5 w-2.5" />}
                  </span>
                  선택
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className={`inline-flex h-4 w-4 items-center justify-center rounded-full border text-[var(--ivory)] ${rationaleLength >= rules.minRationaleLength ? 'border-[var(--charcoal)] bg-[var(--charcoal)]' : 'border-[var(--border)]'}`}>
                    {rationaleLength >= rules.minRationaleLength && <Check className="h-2.5 w-2.5" />}
                  </span>
                  근거
                </span>
              </div>
              <button
                type="submit"
                disabled={isReviewLoading}
                className="igno-btn igno-btn--primary w-full sm:w-auto"
              >
                <span>
                  {isReviewLoading
                    ? '팀장이 채점 중입니다...'
                    : activeStatus === 'REVISE'
                      ? '수정본 제출하기'
                      : `${track.leadName} 님께 제출하기`}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
              </div>
            </div>
          </form>
        )
      })()}

      {/* ================= STEP 3: AI GRADING & FEEDBACK ================= */}
      {workStep === 'review' && (
        <section>
          {isReviewLoading && (
            <div className="space-y-4 py-4">
              <div className="flex items-center gap-2.5 text-[14px] font-semibold text-[var(--charcoal)]">
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span>
                  {track.leadName} {track.leadTitle}가{' '}
                  {isAdmin ? '검수 결과와 기안을' : isSales ? '정량 수치와 보고서를' : '시안과 근거를'} 검토 중입니다...
                </span>
              </div>
              <div className="igno-skeleton h-5 w-2/3" />
              <div className="igno-skeleton h-20 w-full" />
            </div>
          )}

          {!isReviewLoading && reviewError && (
            <div className="rounded-[12px] border border-[var(--revise-border)] bg-[var(--revise-bg)] p-5">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--revise)]" />
                <div>
                  <p className="text-[13.5px] font-semibold text-[var(--revise)]">
                    채점 결과를 불러오지 못했습니다
                  </p>
                  <p className="mt-1 text-[13px] text-[var(--charcoal)]">{reviewError.message}</p>
                  {reviewError.detail && (
                    <p className="mt-1 font-mono text-[11px] text-[var(--muted)]">{reviewError.detail}</p>
                  )}
                  <button
                    type="button"
                    onClick={() => onSubmitTask(activeTask.id)}
                    className="igno-btn igno-btn--secondary igno-btn--sm mt-3"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>다시 검토 요청하기</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {!isReviewLoading && !reviewError && viewedSubmission && (
            <div className="space-y-5">
              {activeSkip && (
                <>
                  {/* The action bar below moves on to the next task */}
                  <SkipAdviceCard skip={activeSkip} leadName={track.leadName} leadTitle={track.leadTitle} />
                  <div className="igno-overline pt-4">건너뛰기 전 받은 피드백</div>
                </>
              )}

              {viewedSubmission.salesEval && (
                <SalesEvalSummaryCard salesEval={viewedSubmission.salesEval} />
              )}

              {submissions.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border)] pb-3">
                  <span className="mr-1 text-[12px] text-[var(--muted)]">지난 제출</span>
                  {submissions.map((sub, idx) => {
                    const isCurrent =
                      (selectedAttemptIdx === null && idx === submissions.length - 1) ||
                      selectedAttemptIdx === idx
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setSelectedAttemptIdx(idx)}
                        className={`tabular-nums h-7 rounded-full border px-3 text-[11.5px] transition-colors ${
                          isCurrent
                            ? 'border-[var(--charcoal)] bg-[var(--charcoal)] text-[var(--ivory)]'
                            : 'border-[var(--border)] text-[var(--muted)] hover:border-[var(--charcoal)]'
                        }`}
                      >
                        {sub.attempt}차 · {sub.review.verdict === 'PASS' ? '승인' : '수정'}
                      </button>
                    )
                  })}
                </div>
              )}

              <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
                <div className="min-w-0 space-y-8 lg:col-span-7">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusChip
                        status={viewedSubmission.review.verdict}
                        label={viewedSubmission.review.verdict === 'PASS' ? '승인' : '수정 요청'}
                      />
                      <span className="ws-caption tabular-nums">
                        {track.leadName} · {viewedSubmission.attempt}차 제출 · {viewedSubmission.virtualTime}
                      </span>
                    </div>
                    <h2 className="font-serif-editorial mt-5 text-[24px] font-bold leading-snug tracking-[-0.02em] text-[var(--charcoal)]">
                      {viewedSubmission.review.headline}
                    </h2>
                    <p className="ws-prose mt-4">
                      <GlossaryText text={viewedSubmission.review.summary} />
                    </p>
                  </div>

                  {viewedSubmission.review.visualCritique && (
                    <div className="ws-note flex-col gap-1">
                      <div className="text-[12px] font-medium text-[var(--charcoal)]">첨부한 이미지에 대해</div>
                      <p className="mt-1 text-[13px] leading-relaxed text-[var(--graphite)]">
                        {viewedSubmission.review.visualCritique}
                      </p>
                    </div>
                  )}

                  <div className="grid gap-8 border-t border-[var(--border)] pt-6 sm:grid-cols-2">
                    <div>
                      <div className="igno-overline !text-[var(--pass)]">잘한 점</div>
                      <ul className="mt-3 space-y-2.5 text-[13.5px] leading-relaxed text-[var(--graphite)]">
                        {viewedSubmission.review.strengths.map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--pass)]" />
                            <span><GlossaryText text={item} /></span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="igno-overline !text-[var(--revise)]">
                        {viewedSubmission.review.verdict === 'REVISE' ? '고칠 점' : '다음엔 이렇게'}
                      </div>
                      <ul className="mt-3 space-y-2.5 text-[13.5px] leading-relaxed text-[var(--graphite)]">
                        {viewedSubmission.review.improvements.map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--revise)]" />
                            <span><GlossaryText text={item} /></span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* 4 Competency Scores */}
                <div className="ws-card ws-card--tint min-w-0 p-6 sm:p-7 lg:col-span-5">
                  <div className="igno-overline">역량 점수</div>
                  {viewedAvgScore !== null && (
                    <div className="mt-4 flex items-baseline gap-2 border-b border-[var(--border)] pb-5">
                      <span className="ws-score">{viewedAvgScore}</span>
                      <span className="text-[13px] text-[var(--muted)]">/ 100 평균</span>
                    </div>
                  )}
                  <div className="mt-5 space-y-4">
                    {[
                      {
                        label: track.competencyLabels?.problemDefinition ?? '문제 파악',
                        val: viewedSubmission.review.scores.problemDefinition,
                      },
                      {
                        label: track.competencyLabels?.visualCraft ?? '완성도',
                        val: viewedSubmission.review.scores.visualCraft,
                      },
                      {
                        label: track.competencyLabels?.designRationale ?? '판단 논리',
                        val: viewedSubmission.review.scores.designRationale,
                      },
                      {
                        label: track.competencyLabels?.communication ?? '커뮤니케이션',
                        val: viewedSubmission.review.scores.communication,
                      },
                    ].map((item) => (
                      <div key={item.label}>
                        <div className="flex items-baseline justify-between text-[13px]">
                          <span className="text-[var(--graphite)]">{item.label}</span>
                          <span className="ws-num tabular-nums text-[18px] text-[var(--charcoal)]">{item.val}</span>
                        </div>
                        <div className="ws-bar mt-1.5">
                          <span style={{ width: `${Math.min(100, Math.max(0, item.val))}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {activeStatus === 'REVISE' && latestSubmission && (
                <SkipOffer
                  key={activeTask.id}
                  attempt={latestSubmission.attempt}
                  difficulty={difficultyMode}
                  level={gamification.currentLevel}
                  isSkipping={isSkipping}
                  isDifficultySaving={isDifficultySaving}
                  error={actionError}
                  onSkip={() => {
                    setSelectedAttemptIdx(null)
                    onSkipTask(activeTask.id)
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                  onChangeDifficulty={onChangeDifficulty}
                />
              )}

              {/* Single Primary Next-Step CTA */}
              <div className="ws-actionbar -mx-[var(--ws-pad)] px-[var(--ws-pad)]">
              <div className="ws-actionbar-inner">
                <span />
                {activeStatus === 'REVISE' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setWorkStep('submit')
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                    className="igno-btn igno-btn--primary w-full sm:w-auto"
                  >
                    <span>고쳐서 다시 내기</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (activeStatus === 'PASS' || activeStatus === 'SKIPPED') && nextTask && nextTaskUnlocked ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAttemptIdx(null)
                      onSelectTask(nextTask.id)
                    }}
                    className="igno-btn igno-btn--primary w-full sm:w-auto"
                  >
                    <span>다음 과제로</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (activeStatus === 'PASS' || activeStatus === 'SKIPPED') && !nextTask && allTasksDone ? (
                  <button
                    type="button"
                    onClick={onOpenIgnium}
                    className="igno-btn igno-btn--primary w-full sm:w-auto"
                  >
                    <span>퇴근 보고서 열기</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
              </div>
            </div>
          )}

          {!isReviewLoading && !reviewError && !viewedSubmission && (
            <div className="max-w-[640px] py-6">
              <span className="ws-num text-[40px] leading-none text-[var(--border)]">iii</span>
              <h2 className="font-serif-editorial mt-4 text-[22px] font-bold tracking-[-0.02em]">
                아직 받은 피드백이 없어요
              </h2>
              <p className="ws-prose mt-3">
                답안을 제출하면 {track.leadName} {track.leadTitle}의 피드백이 여기에 표시됩니다.
              </p>
              <p className="ws-caption mt-3">
                {levelProfile.code} · {difficulty.difficultyLabel}
              </p>
              <button
                type="button"
                onClick={() => {
                  setWorkStep('submit')
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                className="igno-btn igno-btn--primary mt-8"
              >
                <span>답안 쓰러 가기</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>
      )}
      </div>

      {/* Both drawers sit at z 150: above the fixed menu button (z 100) and the floating dock (z 95), below the full menu (z 200) */}
      {/* ================= WIDE FLOATING BURGER MENU OVERLAY ================= */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-[150] flex items-center justify-center bg-[#141414]/45 p-3 backdrop-blur-xs sm:p-5 md:p-6"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            id="ws-burger-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="워크스페이스 메뉴"
            onClick={(e) => e.stopPropagation()}
            className="igno-enter flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[1560px] flex-col overflow-hidden ws-sheet sm:max-h-[calc(100dvh-2.5rem)] md:max-h-[calc(100dvh-3rem)]"
          >
            {/* Header Bar */}
            <div className="flex shrink-0 items-center justify-between gap-4 border-b border-[var(--border)] px-5 py-5 sm:px-8">
              <div>
                <div className="ws-caption tabular-nums">
                  {track.company} · {formatVirtualTime(session.virtualMinutesFromNine)}
                </div>
                <div className="font-serif-editorial mt-1 text-[22px] font-bold tracking-[-0.02em] text-[var(--charcoal)] sm:text-[26px]">
                  {session.candidateName} 사원
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="ws-icon-btn"
                aria-label="메뉴 닫기"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Balanced 2-Column Content Grid */}
            <div className="flex-1 overflow-y-auto px-5 py-7 sm:px-8 sm:py-8">
              <div className="grid gap-10 md:grid-cols-12 md:gap-12">
              {/* Left Column: 4-Stage Tasks */}
              <section className="min-w-0 md:col-span-7">
                <div className="mb-3 flex items-center justify-between text-[12px] text-[var(--muted)]">
                  <span className="igno-overline">오늘의 과제</span>
                  <span className="tabular-nums">
                    {passedCount} / {track.tasks.length} 완료
                  </span>
                </div>
                <div className="border-t border-[var(--border)]">
                  {track.tasks.map((task) => {
                    const st = taskStatuses[task.id]
                    const locked = st === 'LOCKED'
                    const active = task.id === activeTask.id
                    return (
                      <button
                        key={task.id}
                        type="button"
                        disabled={locked}
                        onClick={() => {
                          setDrawerOpen(false)
                          onSelectTask(task.id)
                        }}
                        className={`flex w-full items-center justify-between gap-4 border-b border-[var(--border)] px-3 py-4 text-left transition-colors ${
                          active
                            ? 'rounded-[10px] border-transparent bg-[var(--charcoal)] text-[var(--ivory)]'
                            : locked
                              ? 'cursor-not-allowed opacity-45'
                              : 'text-[var(--charcoal)] hover:bg-[var(--sand)]'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div
                            className={`flex items-center gap-1.5 text-[11px] ${
                              active ? 'text-[var(--ivory)]/75' : 'text-[var(--muted)]'
                            }`}
                          >
                            <span className="ws-num text-[15px]">0{task.order}</span>
                            <span>·</span>
                            <span className="tabular-nums">{task.timeSlot}</span>
                            {task.isTwist && (
                              <span className={active ? 'text-[var(--revise-dark)]' : 'text-[var(--revise)]'}>
                                · 돌발
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 truncate text-[15px] font-medium">{task.shortLabel}</div>
                        </div>

                        <div className="shrink-0 text-[12px] font-semibold">
                          {locked ? (
                            <Lock className="h-4 w-4 opacity-60" />
                          ) : st === 'PASS' ? (
                            <span className={active ? 'text-[var(--pass-dark)]' : 'text-[var(--pass)]'}>완료</span>
                          ) : st === 'SKIPPED' ? (
                            <span className={active ? 'text-[var(--ivory)]/75' : 'text-[var(--muted)]'}>건너뜀</span>
                          ) : st === 'REVISE' ? (
                            <span className={active ? 'text-[var(--revise-dark)]' : 'text-[var(--revise)]'}>수정</span>
                          ) : (
                            <span className={active ? 'text-[var(--ivory)]' : 'text-[var(--pending)]'}>진행</span>
                          )}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </section>

              {/* Right Column: Level/XP/Badges, Tools, How-To */}
              <div className="min-w-0 space-y-6 md:col-span-5">
                {/* 0. Difficulty: the pass line for the submissions to come */}
                <section>
                  <div className="igno-overline mb-3">채점 난이도</div>
                  <DifficultyPicker
                    value={difficultyMode}
                    level={gamification.currentLevel}
                    saving={isDifficultySaving}
                    onChange={onChangeDifficulty}
                  />
                  {actionError && (
                    <p className="mt-2 text-[12px] text-[var(--revise)]" role="alert">
                      {actionError}
                    </p>
                  )}
                </section>

                {/* 1. Level, XP & Badges */}
                <section>
                  <div className="igno-overline mb-3">내 직급</div>
                  <div className="ws-card ws-card--tint p-5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[15px] font-bold text-[var(--charcoal)]">
                        {levelProfile.code} · {levelProfile.title}
                      </span>
                      <span className="tabular-nums text-[13px] font-semibold text-[var(--charcoal)]">
                        {gamification.xp} XP
                      </span>
                    </div>
                    <div className="mt-1 text-[11.5px] text-[var(--muted)]">
                      {difficulty.difficultyLabel} · 채점 난이도 {getDifficultyMode(difficultyMode).label} 적용 중
                    </div>
                    {xpProgress.nextLabel && (
                      <div className="mt-2.5">
                        <div className="h-1.5 w-full overflow-hidden bg-[var(--border)]">
                          <div
                            className="h-full w-full origin-left bg-[var(--charcoal)] transition-transform duration-500"
                            style={{ transform: `scaleX(${xpProgress.pct / 100})` }}
                          />
                        </div>
                        <div className="tabular-nums mt-1 text-[11px] text-[var(--muted)]">
                          다음 승급({xpProgress.nextLabel})까지 {xpProgress.remainingXp} XP 남음
                        </div>
                      </div>
                    )}

                    <div className="mt-3.5 border-t border-[var(--border)] pt-3">
                      <div className="mb-1.5 text-[11.5px] font-semibold text-[var(--charcoal)]">
                        획득 뱃지 ({gamification.badges.length}개)
                      </div>
                      {gamification.badges.length === 0 ? (
                        <p className="text-[12px] text-[var(--muted)]">
                          질문이나 과제 통과 시 실무 뱃지가 해금됩니다.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {gamification.badges.map((b) => (
                            <span
                              key={b.id}
                              title={b.detail}
                              className="inline-flex items-center gap-1 border border-[var(--border)] bg-[var(--ivory)] px-2 py-0.5 text-[11px] text-[var(--charcoal)]"
                            >
                              <Award className="h-3 w-3 text-[var(--pass)]" />
                              <span>{b.label}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </section>

                {/* 2. Quick Tools */}
                <section className="space-y-2.5">
                  <div className="igno-overline">더 보기</div>
                  {isSales && !session.twistUnlocked && (
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false)
                        onTriggerTwistNow()
                      }}
                      className="igno-btn igno-btn--secondary w-full justify-start border-[var(--revise-border)] bg-[var(--revise-bg)] text-[var(--revise)]"
                    >
                      <Zap className="h-4 w-4" />
                      <span>돌발 이슈 바로 체험</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false)
                      onOpenLogs()
                    }}
                    className="igno-btn igno-btn--secondary w-full justify-between"
                  >
                    <span>오늘 한 일 기록</span>
                    <span className="tabular-nums text-[var(--muted)]">{session.logs.length}건 →</span>
                  </button>

                  {allTasksDone && (
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false)
                        onOpenIgnium()
                      }}
                      className="igno-btn igno-btn--primary w-full"
                    >
                      <span>퇴근 보고서 열기</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </section>


              </div>
            </div>
          </div>
          </div>
        </div>
      )}

      {/* ================= RIGHT AI TEAM LEAD CHAT DRAWER ================= */}
      {chatOpen && (
        <div
          className="fixed inset-0 z-[150] flex justify-end bg-[#141414]/45 backdrop-blur-xs"
          onClick={() => setChatOpen(false)}
        >
          <div
            id="ws-chat-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="AI 팀장 질문"
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-[460px] flex-col border-l border-[var(--charcoal)] bg-[var(--ivory)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <img
                  src={track.leadAvatar}
                  alt={track.leadName}
                  className="h-10 w-10 rounded-full border border-[var(--border)] object-cover"
                />
                <div>
                  <div className="text-[14px] font-medium text-[var(--charcoal)]">
                    {track.leadName} · {track.leadTitle}
                  </div>
                  <div className="text-[11px] text-[var(--muted)]">
                    {track.teamName} · 서버에 기록되는 질문
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                className="ws-icon-btn"
                aria-label="질문 창 닫기"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
              <p className="text-[12px] leading-relaxed text-[var(--muted)]">
                조건이 헷갈리면 바로 질문하세요 (+15 XP).
              </p>

              {chats.length === 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className="igno-overline">이렇게 물어봐도 돼요</div>
                  {activeTask.quickQuestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={isChatLoading}
                      onClick={() => onSendChat(activeTask.id, q)}
                      className="block w-full rounded-[10px] border border-[var(--border)] px-3.5 py-2.5 text-left text-[12.5px] text-[var(--graphite)] transition-colors hover:border-[var(--charcoal)] hover:text-[var(--charcoal)]"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              {chats.map((msg: ChatMessage) => (
                <div
                  key={msg.id}
                  className={`ws-bubble ${msg.role === 'candidate' ? 'ws-bubble--me' : 'ws-bubble--lead'}`}
                >
                  <div className="mb-1 flex items-center justify-between text-[10.5px] opacity-70">
                    <span>
                      {msg.role === 'candidate'
                        ? `${session.candidateName} 사원`
                        : `${track.leadName} ${track.leadTitle}`}
                    </span>
                    <span className="tabular-nums">{msg.virtualTime}</span>
                  </div>
                  <p>{msg.content}</p>
                  {msg.taggedHint && (
                    <div className="mt-1.5 border-t border-[var(--border)] pt-1.5 text-[11px] font-medium text-[var(--muted)]">
                      핵심 메모: {msg.taggedHint}
                    </div>
                  )}
                </div>
              ))}

              {isChatLoading && (
                <div className="ws-bubble ws-bubble--lead text-[var(--muted)]">
                  {track.leadName} 님이 답장을 쓰고 있어요…
                </div>
              )}

              {chatError && (
                <div className="rounded-[10px] border border-[var(--revise-border)] bg-[var(--revise-bg)] p-3 text-[12px] text-[var(--revise)]">
                  {chatError}
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={handleChatSubmit} className="border-t border-[var(--border)] bg-[var(--ivory)] p-3.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={`${track.leadName} 님에게 물어보기`}
                  className="igno-input h-11 text-[13px]"
                  disabled={isChatLoading}
                />
                <button
                  type="submit"
                  disabled={isChatLoading || !chatInput.trim()}
                  className="igno-btn igno-btn--primary h-11 shrink-0 px-4"
                  aria-label="질문 전송"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

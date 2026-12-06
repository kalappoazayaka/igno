import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  HelpCircle,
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
import { StatusChip } from '@/workstation/components/IgnoBrand'
import {
  getLevelDifficultyConfig,
  getLevelProfile,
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
import type { AiProvider } from '@/workstation/services/api'
import type {
  AttachedImage,
  ChatMessage,
  DesignerTrack,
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
  aiProvider: AiProvider
  taskStatuses: Record<string, TaskStatus>
  allTasksPassed: boolean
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
  aiProvider,
  taskStatuses,
  allTasksPassed,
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
}: WorkspaceViewProps) {
  const isSales = track.category === 'sales'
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

  const gamification = session.gamification ?? {
    startingLevel: 1 as const,
    currentLevel: 1 as const,
    xp: 0,
    badges: [],
  }
  const levelProfile = getLevelProfile(gamification.currentLevel)
  const difficulty = getLevelDifficultyConfig(gamification.currentLevel)
  const xpProgress = getXpProgressToNextLevel(gamification.xp, gamification.currentLevel)
  const levelHint = getTaskLevelHint(activeTask.id, gamification.currentLevel)
  const levelChallenge = getTaskLevelChallenge(activeTask.id, gamification.currentLevel)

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
      setValidationError('선별할 대상 ID를 최소 1개 이상 선택해 주세요.')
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
    const minLen = difficulty.minRationaleLength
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
  const passedCount = Object.values(taskStatuses).filter((s) => s === 'PASS').length
  const questionCount = chats.filter((c) => c.role === 'candidate').length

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
      <div className="igno-enter mx-auto w-full max-w-[1600px] px-4 pb-20 pt-4 md:px-8 md:pt-6 lg:px-10">
      {/* ================= 1. ULTRA-CLEAN TOP CONTROL BAR ================= */}
      <div className="mb-4 flex items-center justify-between gap-2 border border-[var(--border)] bg-[var(--ivory)] px-3 py-2 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            aria-expanded={drawerOpen}
            aria-controls="ws-burger-drawer"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex shrink-0 items-center gap-1.5 border border-[var(--charcoal)] bg-[var(--sand)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--charcoal)] transition-colors hover:bg-[var(--charcoal)] hover:text-[var(--ivory)]"
          >
            <Menu className="h-3.5 w-3.5" />
            <span>메뉴</span>
          </button>

          <div className="flex min-w-0 items-center gap-1.5 text-[13px]">
            <span className="tabular-nums shrink-0 font-semibold text-[var(--muted)]">
              0{activeTask.order}/0{track.tasks.length}
            </span>
            <span className="truncate font-semibold text-[var(--charcoal)]">
              {activeTask.shortLabel}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            aria-expanded={chatOpen}
            aria-controls="ws-chat-drawer"
            onClick={() => setChatOpen(true)}
            className="inline-flex items-center gap-1.5 border border-[var(--border)] bg-[var(--ivory)] px-2.5 py-1.5 text-[11.5px] font-medium text-[var(--charcoal)] transition-colors hover:border-[var(--charcoal)]"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>질문</span>
            {questionCount > 0 && (
              <span className="tabular-nums text-[10.5px] font-semibold text-[var(--muted)]">
                ({questionCount})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            title="직급, XP, 전체 단계 열기"
            className="inline-flex items-center gap-1 border border-[var(--border)] bg-[var(--sand)]/70 px-2.5 py-1.5 text-[11.5px] font-semibold text-[var(--charcoal)] transition-colors hover:border-[var(--charcoal)]"
          >
            <span>{levelProfile.code}</span>
            <span className="hidden text-[var(--muted)] sm:inline">· {gamification.xp} XP</span>
          </button>
        </div>
      </div>

      {/* Level-Up Toast (Only on actual level up) */}
      {gamification.lastXpGain?.leveledUp &&
        dismissedLevelUpTs !== gamification.lastXpGain.timestamp && (
          <div className="mb-4 flex items-center justify-between gap-3 border border-[var(--pass-border)] bg-[var(--pass-bg)] px-4 py-2.5 text-[12.5px] text-[var(--pass)]">
            <span className="inline-flex items-center gap-2 font-semibold">
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>
                🎉 레벨 승급! {levelProfile.code} {levelProfile.title} 달성 (+{gamification.lastXpGain.amount} XP)
              </span>
            </span>
            <button
              type="button"
              onClick={() => setDismissedLevelUpTs(gamification.lastXpGain?.timestamp ?? null)}
              className="p-0.5 text-[var(--pass)] hover:opacity-75"
              aria-label="승급 알림 닫기"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

      {/* Urgent Twist Alert Banner */}
      {session.twistUnlocked && !session.twistAcknowledged && twistTask && (
        <div
          role="alert"
          className="mb-4 flex flex-col justify-between gap-3 border border-[var(--charcoal)] bg-[var(--charcoal)] px-5 py-4 text-[var(--ivory)] sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <Zap className="mt-0.5 h-5 w-5 shrink-0 text-[var(--revise-dark)]" />
            <div>
              <div className="text-[11px] font-medium text-[var(--revise-dark)]">
                {twistTimeLabel} · 긴급 돌발 상황 도착
              </div>
              <p className="font-serif-editorial mt-0.5 text-base font-bold text-[var(--ivory)]">
                {twistTask.twistBannerTitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setWorkStep('brief')
              onAcknowledgeTwist()
            }}
            className="igno-btn igno-btn--reverse w-full shrink-0 sm:w-auto"
          >
            <span>돌발 과제 확인하기</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* All Completed Banner */}
      {allTasksPassed && (
        <div className="mb-4 flex flex-col justify-between gap-3 border border-[var(--pass-border)] bg-[var(--pass-bg)] px-5 py-3.5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--pass)]">
            <Check className="h-4 w-4 shrink-0" />
            <span>전 과제 완료! 18:00 퇴근 인증서를 발급받을 수 있습니다.</span>
          </div>
          <button
            type="button"
            onClick={onOpenIgnium}
            className="igno-btn igno-btn--primary igno-btn--sm w-full shrink-0 sm:w-auto"
          >
            <span>IGNIUM 인증서 발급</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* ================= 2. FOCUSED 3-STEP WORKFLOW TABS ================= */}
      <div
        role="tablist"
        aria-label="작업 진행 단계"
        className="mb-5 grid grid-cols-3 border border-[var(--charcoal)] bg-[var(--ivory)]"
      >
        {[
          { id: 'brief' as const, label: '1. 과제 · 자료' },
          { id: 'submit' as const, label: '2. 답안 제출' },
          {
            id: 'review' as const,
            label: submissions.length > 0 ? `3. 채점 (${submissions.length})` : '3. 채점 결과',
          },
        ].map((tab, idx) => {
          const active = workStep === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setWorkStep(tab.id)}
              className={`py-3 text-center text-[13px] font-semibold transition-colors ${
                idx > 0 ? 'border-l border-[var(--charcoal)]' : ''
              } ${
                active
                  ? 'bg-[var(--charcoal)] text-[var(--ivory)]'
                  : 'text-[var(--charcoal)] hover:bg-[var(--sand)]'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* ================= STEP 1: BRIEF & INTEGRATED MATERIALS ================= */}
      {workStep === 'brief' && (
        <article className="border border-[var(--border)] bg-[var(--ivory)] p-5 sm:p-7">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
            <div className="min-w-0 lg:col-span-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--muted)]">
                <span>
                  {activeTask.senderName} · <span className="tabular-nums">{activeTask.timeSlot}</span>
                </span>
                {activeStatus === 'PASS' && <StatusChip status="PASS" label="승인 완료" />}
                {activeStatus === 'REVISE' && <StatusChip status="REVISE" label="수정 요청" />}
                {activeStatus === 'PENDING' && <StatusChip status="PENDING" label="진행 중" />}
              </div>

              <h1 className="font-serif-editorial mt-2.5 text-[21px] font-bold leading-snug text-[var(--charcoal)] sm:text-[24px]">
                {activeTask.subject}
              </h1>

              {hasInboxEmails ? (
                <p className="mt-3 text-[14.5px] leading-[1.7] text-[var(--graphite)]">
                  {activeTask.summary}
                </p>
              ) : (
                <div className="mt-3.5 space-y-2.5 text-[14.5px] leading-[1.7] text-[var(--graphite)]">
                  {activeTask.briefParagraphs.map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>
              )}

              {/* Clean Bulleted Constraints */}
              <div className="mt-5 border-t border-[var(--border)] pt-4">
                <div className="mb-2 text-[12px] font-semibold text-[var(--charcoal)]">
                  꼭 지켜야 할 조건
                </div>
                <ul className="space-y-1.5 text-[13px] leading-relaxed text-[var(--graphite)]">
                  {activeTask.constraints.map((c) => (
                    <li key={c} className="flex items-start gap-2">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--charcoal)]" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Level Hint (LV.1~2) or Level Challenge (LV.3~4) */}
              {levelHint && (
                <div className="mt-4 border border-[var(--pending-border)] bg-[var(--pending-bg)] px-3.5 py-2.5">
                  <button
                    type="button"
                    onClick={() => setShowLevelHint((prev) => !prev)}
                    className="flex w-full items-center justify-between text-[12px] font-semibold text-[var(--pending)]"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Lightbulb className="h-3.5 w-3.5" />
                      <span>{levelProfile.code} {levelProfile.title} 맞춤 실무 팁</span>
                    </span>
                    {showLevelHint ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>
                  {showLevelHint && (
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--charcoal)]">
                      {levelHint}
                    </p>
                  )}
                </div>
              )}

              {levelChallenge && (
                <div className="mt-4 border border-[var(--charcoal)] bg-[var(--sand)] px-3.5 py-3">
                  <div className="flex items-center justify-between gap-2 text-[12px] font-bold text-[var(--charcoal)]">
                    <span className="inline-flex items-center gap-1.5">
                      <Zap className="h-3.5 w-3.5 text-[var(--revise)]" />
                      <span>{levelProfile.code} 추가 미션 ({difficulty.difficultyLabel})</span>
                    </span>
                    <span className="text-[11px] text-[var(--muted)]">필수 반영</span>
                  </div>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--charcoal)]">
                    {levelChallenge}
                  </p>
                </div>
              )}
            </div>

            {/* Integrated Materials Viewer (1 view at a time via clean sub-tabs) */}
            <div className="min-w-0 lg:col-span-7">
              <div className="border border-[var(--border)] bg-[var(--ivory)]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--sand)]/65 px-3 py-2">
                  <span className="px-1 text-[11.5px] font-semibold text-[var(--charcoal)]">
                    참고 자료 · 작업 도구
                  </span>
                  <div className="flex flex-wrap gap-1" role="tablist" aria-label="참고 자료 전환">
                    {materialTabs.map((t) => {
                      const active = resolvedMaterialTab === t.id
                      return (
                        <button
                          key={t.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setMaterialTab(t.id)}
                          className={`border px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                            active
                              ? 'border-[var(--charcoal)] bg-[var(--charcoal)] text-[var(--ivory)]'
                              : 'border-[var(--border)] bg-[var(--ivory)] text-[var(--charcoal)] hover:border-[var(--charcoal)]'
                          }`}
                        >
                          {t.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="p-3.5 sm:p-4">
                  {resolvedMaterialTab === 'sandbox' && activeTask.salesConfig?.sandboxType && (
                    <SalesDataSandbox
                      sandboxType={activeTask.salesConfig.sandboxType}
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
                        difficulty.b2bTargetMarginPct,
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
                    <figure className="overflow-hidden border border-[var(--border)] bg-[var(--sand)]">
                      <img
                        src={activeTask.referenceImage}
                        alt={activeTask.referenceTitle}
                        className="h-52 w-full object-cover lg:h-80"
                      />
                      <figcaption className="border-t border-[var(--border)] px-3.5 py-2 text-[12px] text-[var(--muted)]">
                        {activeTask.referenceCaption}
                      </figcaption>
                    </figure>
                  )}

                  {resolvedMaterialTab === 'metrics' && (
                    <div className="grid grid-cols-2 gap-px border border-[var(--border)] bg-[var(--border)] sm:grid-cols-4">
                      {activeTask.metrics.map((m) => (
                        <div key={m.label} className="bg-[var(--ivory)] px-3 py-2.5">
                          <div className="text-[11px] text-[var(--muted)]">{m.label}</div>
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
                            <div className="mt-0.5 text-[10.5px] text-[var(--stone)]">{m.note}</div>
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
          <div className="mt-6 flex justify-end border-t border-[var(--border)] pt-5">
            <button
              type="button"
              onClick={() => {
                setWorkStep('submit')
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
              className="igno-btn igno-btn--primary w-full sm:w-auto"
            >
              <span>답안 작성하러 가기</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </article>
      )}

      {/* ================= STEP 2: FOCUSED SUBMISSION FORM ================= */}
      {workStep === 'submit' && (() => {
        const strategyChoicesSection = (
          <div>
            <div className="mb-2.5 text-[13.5px] font-semibold text-[var(--charcoal)]">
              1. {activeTask.decisionPrompt} <span className="text-[var(--revise)]">*</span>
            </div>
            <div className="space-y-2">
              {activeTask.options.map((opt) => {
                const selected = draft.selectedOptionIds.includes(opt.id)
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleOption(opt.id)}
                    className={`flex w-full items-start gap-3 border p-3.5 text-left transition-colors ${
                      selected
                        ? 'border-[var(--charcoal)] bg-[var(--sand)]'
                        : 'border-[var(--border)] bg-[var(--ivory)] hover:border-[var(--graphite)]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center border ${
                        selected
                          ? 'border-[var(--charcoal)] bg-[var(--charcoal)] text-[var(--ivory)]'
                          : 'border-[var(--border)] bg-[var(--ivory)]'
                      }`}
                    >
                      {selected && <Check className="h-3 w-3" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="tabular-nums text-[10.5px] font-semibold text-[var(--muted)]">
                          {opt.code}
                        </span>
                        <span className="text-[13.5px] font-semibold text-[var(--charcoal)]">
                          {opt.title}
                        </span>
                      </div>
                      <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--graphite)]">
                        {opt.detail}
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
              <div className="mb-1.5 flex items-baseline justify-between gap-3">
                <label htmlFor="rationale-input" className="text-[13.5px] font-semibold text-[var(--charcoal)]">
                  2. {activeTask.rationalePrompt} <span className="text-[var(--revise)]">*</span>
                </label>
                <span className="tabular-nums shrink-0 whitespace-nowrap text-[11.5px] text-[var(--muted)]">
                  {draft.rationale.trim().length}자 · {levelProfile.code} 최소 {difficulty.minRationaleLength}자
                </span>
              </div>

              {levelChallenge && (
                <p className="mb-2 border-l-2 border-[var(--charcoal)] bg-[var(--sand)]/55 px-2.5 py-1.5 text-[12px] text-[var(--charcoal)]">
                  {levelChallenge}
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
                  validationError && draft.rationale.trim().length < difficulty.minRationaleLength
                    ? 'igno-textarea--error'
                    : ''
                }`}
              />
            </div>

            {/* Collapsible Optional Section */}
            <div className="border-t border-[var(--border)] pt-3.5">
              <button
                type="button"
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
                      {activeTask.deliverablePrompt}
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
                          {isSales ? '견적·분석 이미지 첨부 (선택)' : '시안 이미지 첨부 (선택)'}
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
          <form onSubmit={handleFormSubmit} className="border border-[var(--charcoal)] bg-[var(--ivory)] p-5 sm:p-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border)] pb-3.5">
              <div>
                <h2 className="font-serif-editorial text-[20px] font-bold text-[var(--charcoal)]">
                  {isSales ? '답안 작성 및 보고서 제출' : '답안 작성 및 시안 제출'}
                </h2>
                <p className="mt-0.5 text-[12px] text-[var(--muted)]">{activeTask.shortLabel}</p>
              </div>
              <span className="tabular-nums text-[12px] font-medium text-[var(--muted)]">
                {submissions.length === 0
                  ? '1차 제출 준비'
                  : activeStatus === 'REVISE'
                    ? `${submissions.length + 1}차 수정 재제출`
                    : `${submissions.length}차 제출 완료`}
              </span>
            </div>

            {/* Mobile / Tablet Quick Material Peek inside Submit tab */}
            {hasQuickTools && (
              <div className="mt-4 border border-[var(--border)] bg-[var(--sand)]/45 lg:hidden">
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
                          difficulty.b2bTargetMarginPct,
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

            <div className="mt-5 grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
              {hasQuickTools ? (
                <>
                  <div className="min-w-0 space-y-5 lg:col-span-6">
                    {strategyChoicesSection}
                    {isSales && (
                      <SalesReportInputs
                        task={activeTask}
                        draft={draft}
                        onUpdateDraft={(patch) => onUpdateDraft(activeTask.id, patch)}
                        overrideTargetMarginPct={difficulty.b2bTargetMarginPct}
                        overrideRoiTolerancePct={difficulty.retailRoiTolerancePct}
                      />
                    )}
                    {rationaleAndExtrasSection}
                  </div>

                  <aside className="hidden min-w-0 space-y-4 border border-[var(--border)] bg-[var(--sand)]/35 p-4 lg:sticky lg:top-20 lg:col-span-6 lg:block">
                    <div className="border-b border-[var(--border)] pb-2 text-[12px] font-semibold text-[var(--charcoal)]">
                      참고 데이터 표 · 계산기
                    </div>
                    {activeTask.salesConfig?.sandboxType && (
                      <SalesDataSandbox
                        sandboxType={activeTask.salesConfig.sandboxType}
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
                          difficulty.b2bTargetMarginPct,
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
                  <div className="min-w-0 space-y-5 lg:col-span-6">
                    {strategyChoicesSection}
                    {isSales && (
                      <SalesReportInputs
                        task={activeTask}
                        draft={draft}
                        onUpdateDraft={(patch) => onUpdateDraft(activeTask.id, patch)}
                        overrideTargetMarginPct={difficulty.b2bTargetMarginPct}
                        overrideRoiTolerancePct={difficulty.retailRoiTolerancePct}
                      />
                    )}
                  </div>

                  <div className="min-w-0 space-y-4 lg:col-span-6">
                    {rationaleAndExtrasSection}
                  </div>
                </>
              )}
            </div>

            {validationError && (
              <div className="mt-4 flex items-start gap-2 border border-[var(--revise-border)] bg-[var(--revise-bg)] px-3.5 py-2.5 text-[12.5px] text-[var(--revise)]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{validationError}</span>
              </div>
            )}

            {/* Single Primary Submit CTA */}
            <div className="mt-6 flex justify-end border-t border-[var(--border)] pt-4">
              <button
                type="submit"
                disabled={isReviewLoading}
                className="igno-btn igno-btn--primary w-full sm:w-auto"
              >
                <span>
                  {isReviewLoading
                    ? '팀장이 채점 중입니다...'
                    : activeStatus === 'REVISE'
                      ? `수정본 재제출 (${submissions.length + 1}차)`
                      : '제출하고 채점받기'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        )
      })()}

      {/* ================= STEP 3: AI GRADING & FEEDBACK ================= */}
      {workStep === 'review' && (
        <section className="border border-[var(--border)] bg-[var(--ivory)] p-5 sm:p-7">
          {isReviewLoading && (
            <div className="space-y-4 py-4">
              <div className="flex items-center gap-2.5 text-[14px] font-semibold text-[var(--charcoal)]">
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span>
                  {track.leadName} {track.leadTitle}가{' '}
                  {isSales ? '정량 수치와 보고서를' : '시안과 근거를'} 검토 중입니다...
                </span>
              </div>
              <div className="igno-skeleton h-5 w-2/3" />
              <div className="igno-skeleton h-20 w-full" />
            </div>
          )}

          {!isReviewLoading && reviewError && (
            <div className="border border-[var(--revise-border)] bg-[var(--revise-bg)] p-4">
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
              {viewedSubmission.salesEval && (
                <SalesEvalSummaryCard salesEval={viewedSubmission.salesEval} />
              )}

              {submissions.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border)] pb-3">
                  <span className="mr-1 text-[11.5px] text-[var(--muted)]">제출 이력:</span>
                  {submissions.map((sub, idx) => {
                    const isCurrent =
                      (selectedAttemptIdx === null && idx === submissions.length - 1) ||
                      selectedAttemptIdx === idx
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setSelectedAttemptIdx(idx)}
                        className={`tabular-nums border px-2.5 py-1 text-[11.5px] ${
                          isCurrent
                            ? 'border-[var(--charcoal)] bg-[var(--charcoal)] text-[var(--ivory)]'
                            : 'border-[var(--border)] text-[var(--muted)] hover:border-[var(--charcoal)]'
                        }`}
                      >
                        {sub.attempt}차 · {sub.review.verdict}
                      </button>
                    )
                  })}
                </div>
              )}

              <div className="grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
                <div className="min-w-0 space-y-5 lg:col-span-7">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusChip
                        status={viewedSubmission.review.verdict}
                        label={viewedSubmission.review.verdict === 'PASS' ? 'PASS · 승인' : 'REVISE · 수정 요청'}
                      />
                      <span className="tabular-nums text-[12px] text-[var(--muted)]">
                        {viewedSubmission.attempt}차 제출 · {viewedSubmission.virtualTime}
                      </span>
                    </div>
                    <h2 className="font-serif-editorial mt-3 text-[20px] font-bold leading-snug text-[var(--charcoal)]">
                      {viewedSubmission.review.headline}
                    </h2>
                    <p className="mt-2 text-[14px] leading-[1.7] text-[var(--graphite)]">
                      {viewedSubmission.review.summary}
                    </p>
                  </div>

                  {viewedSubmission.review.visualCritique && (
                    <div className="border-l-2 border-[var(--charcoal)] bg-[var(--sand)] px-4 py-3">
                      <div className="text-[11.5px] font-semibold text-[var(--charcoal)]">첨부 이미지 피드백</div>
                      <p className="mt-1 text-[13px] leading-relaxed text-[var(--graphite)]">
                        {viewedSubmission.review.visualCritique}
                      </p>
                    </div>
                  )}

                  <div className="grid gap-4 border-t border-[var(--border)] pt-4 sm:grid-cols-2">
                    <div>
                      <div className="text-[12px] font-semibold text-[var(--pass)]">잘한 점</div>
                      <ul className="mt-1.5 space-y-1.5 text-[13px] text-[var(--graphite)]">
                        {viewedSubmission.review.strengths.map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--pass)]" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="text-[12px] font-semibold text-[var(--revise)]">
                        {viewedSubmission.review.verdict === 'REVISE' ? '수정할 점' : '더 좋아질 포인트'}
                      </div>
                      <ul className="mt-1.5 space-y-1.5 text-[13px] text-[var(--graphite)]">
                        {viewedSubmission.review.improvements.map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--revise)]" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* 4 Competency Scores */}
                <div className="min-w-0 border border-[var(--border)] bg-[var(--sand)]/40 p-5 lg:col-span-5">
                  <div className="mb-3.5 flex items-center justify-between text-[12.5px]">
                    <span className="font-semibold text-[var(--charcoal)]">4대 역량 점수</span>
                    {viewedAvgScore !== null && (
                      <span className="tabular-nums font-bold text-[var(--charcoal)]">
                        평균 {viewedAvgScore} / 100점
                      </span>
                    )}
                  </div>
                  <div className="space-y-3.5">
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
                        <div className="flex justify-between text-[12px]">
                          <span className="text-[var(--graphite)]">{item.label}</span>
                          <span className="tabular-nums font-semibold text-[var(--charcoal)]">
                            {item.val} / 100
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full bg-[var(--mist)]">
                          <div
                            className="h-full bg-[var(--charcoal)] transition-all duration-500"
                            style={{ width: `${Math.min(100, Math.max(0, item.val))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Single Primary Next-Step CTA */}
              <div className="flex justify-end border-t border-[var(--border)] pt-4">
                {activeStatus === 'REVISE' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setWorkStep('submit')
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                    className="igno-btn igno-btn--primary w-full sm:w-auto"
                  >
                    <span>피드백 반영해 수정하기</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : activeStatus === 'PASS' && nextTask && nextTaskUnlocked ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAttemptIdx(null)
                      onSelectTask(nextTask.id)
                    }}
                    className="igno-btn igno-btn--primary w-full sm:w-auto"
                  >
                    <span>다음 단계 ({nextTask.shortLabel}) 시작하기</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : activeStatus === 'PASS' && !nextTask && allTasksPassed ? (
                  <button
                    type="button"
                    onClick={onOpenIgnium}
                    className="igno-btn igno-btn--primary w-full sm:w-auto"
                  >
                    <span>18:00 퇴근 및 IGNIUM 인증서 발급</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
            </div>
          )}

          {!isReviewLoading && !reviewError && !viewedSubmission && (
            <div className="space-y-4 py-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusChip status="PENDING" label="아직 제출 전입니다" />
                <span className="border border-[var(--charcoal)] bg-[var(--sand)] px-2 py-0.5 text-[11px] font-semibold">
                  {levelProfile.code} · {difficulty.difficultyLabel}
                </span>
              </div>
              <p className="text-[13.5px] leading-relaxed text-[var(--graphite)]">
                <strong className="text-[var(--charcoal)]">2. 답안 제출</strong> 탭에서 답안을 제출하면{' '}
                {track.leadName} {track.leadTitle}가 아래 기준으로 즉시 채점합니다.
              </p>
              <div className="border border-[var(--border)] bg-[var(--sand)]/55 p-3.5 text-[12px] leading-relaxed text-[var(--graphite)]">
                • <strong>적용 기준:</strong> {difficulty.aiRubricSummary}
                <br />• <strong>4대 역량:</strong> {track.competencyLabels?.problemDefinition ?? '문제 파악'} ·{' '}
                {track.competencyLabels?.visualCraft ?? '완성도'} ·{' '}
                {track.competencyLabels?.designRationale ?? '판단 논리'} ·{' '}
                {track.competencyLabels?.communication ?? '커뮤니케이션'} (각 100점 균등 평균)
              </div>
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setWorkStep('submit')
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                  className="igno-btn igno-btn--primary w-full sm:w-auto"
                >
                  <span>답안 작성하러 가기</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </section>
      )}
      </div>

      {/* ================= WIDE FLOATING BURGER MENU OVERLAY ================= */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141414]/45 p-3 backdrop-blur-xs sm:p-5 md:p-6"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            id="ws-burger-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="워크스페이스 메뉴"
            onClick={(e) => e.stopPropagation()}
            className="igno-enter flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[1560px] flex-col overflow-hidden border border-[var(--charcoal)] bg-[var(--ivory)] shadow-2xl sm:max-h-[calc(100dvh-2.5rem)] md:max-h-[calc(100dvh-3rem)]"
          >
            {/* Header Bar */}
            <div className="flex shrink-0 items-center justify-between gap-4 border-b border-[var(--border)] bg-[var(--sand)] px-5 py-4 sm:px-7">
              <div>
                <div className="text-[11px] font-semibold text-[var(--muted)]">
                  {track.company} · {formatVirtualTime(session.virtualMinutesFromNine)}
                </div>
                <div className="font-serif-editorial mt-0.5 text-[20px] font-bold text-[var(--charcoal)] sm:text-[22px]">
                  {session.candidateName} 사원
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex items-center gap-1.5 border border-[var(--charcoal)] bg-[var(--ivory)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--charcoal)] transition-colors hover:bg-[var(--charcoal)] hover:text-[var(--ivory)]"
                aria-label="메뉴 닫기"
              >
                <span>닫기</span>
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Balanced 2-Column Content Grid */}
            <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-7 sm:py-7">
              <div className="grid gap-6 md:grid-cols-12 md:gap-8">
              {/* Left Column: 4-Stage Tasks */}
              <section className="min-w-0 md:col-span-7">
                <div className="mb-3 flex items-center justify-between text-[12px] font-semibold text-[var(--muted)]">
                  <span>오늘의 업무 단계</span>
                  <span className="tabular-nums">
                    {passedCount} / {track.tasks.length} 완료
                  </span>
                </div>
                <div className="space-y-2.5">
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
                        className={`flex w-full items-center justify-between gap-4 border px-4 py-3.5 text-left transition-colors ${
                          active
                            ? 'border-[var(--charcoal)] bg-[var(--charcoal)] text-[var(--ivory)]'
                            : locked
                              ? 'cursor-not-allowed border-[var(--border)] bg-[var(--ivory)] opacity-45'
                              : 'border-[var(--border)] bg-[var(--ivory)] text-[var(--charcoal)] hover:border-[var(--charcoal)] hover:bg-[var(--sand)]/60'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div
                            className={`flex items-center gap-1.5 text-[11px] ${
                              active ? 'text-[var(--ivory)]/75' : 'text-[var(--muted)]'
                            }`}
                          >
                            <span className="tabular-nums font-semibold">0{task.order}</span>
                            <span>·</span>
                            <span className="tabular-nums">{task.timeSlot}</span>
                            {task.isTwist && (
                              <span className={active ? 'text-[var(--revise-dark)]' : 'text-[var(--revise)]'}>
                                · 돌발
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 truncate text-[14.5px] font-semibold">{task.shortLabel}</div>
                          <div
                            className={`mt-0.5 truncate text-[12px] ${
                              active ? 'text-[var(--ivory)]/80' : 'text-[var(--graphite)]'
                            }`}
                          >
                            {task.subject}
                          </div>
                        </div>

                        <div className="shrink-0 text-[12px] font-semibold">
                          {locked ? (
                            <Lock className="h-4 w-4 opacity-60" />
                          ) : st === 'PASS' ? (
                            <span className={active ? 'text-[var(--pass-dark)]' : 'text-[var(--pass)]'}>완료</span>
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
                {/* 1. Level, XP & Badges */}
                <section>
                  <div className="mb-3 text-[12px] font-semibold text-[var(--muted)]">내 직급 · 경험치 · 뱃지</div>
                  <div className="border border-[var(--charcoal)] bg-[var(--sand)]/55 p-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[15px] font-bold text-[var(--charcoal)]">
                        {levelProfile.code} · {levelProfile.title}
                      </span>
                      <span className="tabular-nums text-[13px] font-semibold text-[var(--charcoal)]">
                        {gamification.xp} XP
                      </span>
                    </div>
                    <div className="mt-1 text-[11.5px] text-[var(--muted)]">{difficulty.difficultyLabel} 적용 중</div>
                    {xpProgress.nextLabel && (
                      <div className="mt-2.5">
                        <div className="h-1.5 w-full overflow-hidden bg-[var(--border)]">
                          <div
                            className="h-full bg-[var(--charcoal)] transition-all duration-500"
                            style={{ width: `${xpProgress.pct}%` }}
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
                  <div className="text-[12px] font-semibold text-[var(--muted)]">도구</div>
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
                    <span>활동 로그 전체 보기</span>
                    <span className="tabular-nums text-[var(--muted)]">{session.logs.length}건 →</span>
                  </button>

                  {allTasksPassed && (
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false)
                        onOpenIgnium()
                      }}
                      className="igno-btn igno-btn--primary w-full"
                    >
                      <span>IGNIUM 인증서 발급</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </section>

                {/* 3. Compact How-To Guide */}
                <section className="border-t border-[var(--border)] pt-4 text-[12px] leading-relaxed text-[var(--graphite)]">
                  <div className="mb-1 flex items-center gap-1.5 font-semibold text-[var(--charcoal)]">
                    <HelpCircle className="h-3.5 w-3.5" />
                    <span>이용 방법</span>
                  </div>
                  <p>1. 과제·자료 확인 → 2. 답안 제출 → 3. 채점 결과 확인 순서로 진행하세요.</p>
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
          className="fixed inset-0 z-50 flex justify-end bg-[#141414]/45 backdrop-blur-xs"
          onClick={() => setChatOpen(false)}
        >
          <div
            id="ws-chat-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="AI 팀장 질문"
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-[460px] flex-col border-l border-[var(--charcoal)] bg-[var(--ivory)] shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--sand)] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <img
                  src={track.leadAvatar}
                  alt={track.leadName}
                  className="h-9 w-9 border border-[var(--border)] object-cover"
                />
                <div>
                  <div className="text-[13.5px] font-bold text-[var(--charcoal)]">
                    {track.leadName} · {track.leadTitle}
                  </div>
                  <div className="text-[11px] text-[var(--muted)]">
                    {aiProvider === 'claude' ? 'Claude' : 'Gemini'} AI 팀장 · 실시간 질문
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                className="border border-[var(--border)] bg-[var(--ivory)] p-1.5 text-[var(--charcoal)] hover:border-[var(--charcoal)]"
                aria-label="질문 창 닫기"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
              <p className="text-[12px] leading-relaxed text-[var(--muted)]">
                과제 조건이나 헷갈리는 실무 맥락을 물어보면 바로 답변해 드립니다. (질문 시 +15 XP)
              </p>

              {chats.length === 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] font-semibold text-[var(--charcoal)]">추천 질문</div>
                  {activeTask.quickQuestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={isChatLoading}
                      onClick={() => onSendChat(activeTask.id, q)}
                      className="block w-full border border-[var(--border)] bg-[var(--ivory)] px-3 py-2 text-left text-[12px] text-[var(--graphite)] transition-colors hover:border-[var(--charcoal)] hover:bg-[var(--sand)]"
                    >
                      “{q}”
                    </button>
                  ))}
                </div>
              )}

              {chats.map((msg: ChatMessage) => (
                <div
                  key={msg.id}
                  className={`p-3 text-[12.5px] leading-relaxed ${
                    msg.role === 'candidate'
                      ? 'ml-6 border border-[var(--charcoal)] bg-[var(--charcoal)] text-[var(--ivory)]'
                      : 'mr-4 border border-[var(--border)] bg-[var(--sand)] text-[var(--charcoal)]'
                  }`}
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
                <div className="mr-4 border border-[var(--border)] bg-[var(--sand)] p-3 text-[12px] text-[var(--muted)]">
                  {track.leadName} {track.leadTitle}가 답변을 작성 중입니다...
                </div>
              )}

              {chatError && (
                <div className="border border-[var(--revise-border)] bg-[var(--revise-bg)] p-3 text-[12px] text-[var(--revise)]">
                  {chatError}
                </div>
              )}
            </div>

            <form onSubmit={handleChatSubmit} className="border-t border-[var(--border)] bg-[var(--ivory)] p-3.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="팀장에게 궁금한 점을 물어보세요..."
                  className="igno-input h-10 text-[12.5px]"
                  disabled={isChatLoading}
                />
                <button
                  type="submit"
                  disabled={isChatLoading || !chatInput.trim()}
                  className="igno-btn igno-btn--primary h-10 shrink-0 px-3.5"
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

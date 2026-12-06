import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  Award,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  FileImage,
  HelpCircle,
  Lightbulb,
  Lock,
  Mail,
  Menu,
  MessageSquare,
  Paperclip,
  RefreshCw,
  Send,
  Sparkles,
  Square,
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

const EMPTY_DRAFT: TaskDraft = {
  selectedOptionIds: [],
  checkedConstraints: [],
  rationale: '',
  deliverableNotes: '',
  attachedImage: null,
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

  const [rightTab, setRightTab] = useState<'review' | 'chat'>('review')
  const [mobilePane, setMobilePane] = useState<'work' | 'review' | 'chat'>('work')
  const [selectedAttemptIdx, setSelectedAttemptIdx] = useState<number | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [dismissedLevelUpTs, setDismissedLevelUpTs] = useState<string | null>(null)
  const [showLevelHint, setShowLevelHint] = useState(true)
  const [showOptionalExtras, setShowOptionalExtras] = useState(() => !isSales)

  useEffect(() => {
    if (!drawerOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [drawerOpen])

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
  const [showScoringGuide, setShowScoringGuide] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [validationError, setValidationError] = useState('')
  const [chatInput, setChatInput] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const latestSubmission = submissions.length > 0 ? submissions[submissions.length - 1] : null
  const viewedSubmission =
    selectedAttemptIdx !== null && submissions[selectedAttemptIdx]
      ? submissions[selectedAttemptIdx]
      : latestSubmission

  const hasInboxEmails = Boolean(activeTask.salesConfig?.inboxEmails && activeTask.salesConfig.inboxEmails.length > 0)
  const extrasExpanded = showOptionalExtras || Boolean(draft.attachedImage) || Boolean(draft.deliverableNotes.trim())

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

  const toggleConstraint = (constraint: string) => {
    const exists = draft.checkedConstraints.includes(constraint)
    const next = exists
      ? draft.checkedConstraints.filter((c) => c !== constraint)
      : [...draft.checkedConstraints, constraint]
    onUpdateDraft(activeTask.id, { checkedConstraints: next })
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
      setValidationError('실무 의사결정 선택지를 최소 1개 이상 선택한 뒤 제출해 주세요.')
      return
    }
    const salesInputMode = activeTask.salesConfig?.inputMode
    if (salesInputMode === 'select-targets' && (draft.selectedTargetIds?.length ?? 0) === 0) {
      setValidationError('선별할 대상 ID를 최소 1개 이상 선택한 뒤 제출해 주세요.')
      return
    }
    if (
      salesInputMode === 'promo-roi' &&
      (draft.submittedRoiPct === null || draft.submittedRoiPct === undefined || Number.isNaN(draft.submittedRoiPct))
    ) {
      setValidationError('계산한 순 판촉 ROI(%) 수치를 입력해 주세요.')
      return
    }
    const minLen = difficulty.minRationaleLength
    if (draft.rationale.trim().length < minLen) {
      setValidationError(
        `${levelProfile.code} ${levelProfile.title} 기준에서는 판단 근거를 ${minLen}자 이상 구체적으로 작성해야 제출할 수 있습니다.`,
      )
      return
    }
    setValidationError('')
    setSelectedAttemptIdx(null)
    setRightTab('review')
    setMobilePane('review')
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

  const channelMeta =
    activeTask.channel === 'EMAIL'
      ? { icon: Mail, tag: '사내 메일' }
      : activeTask.channel === 'URGENT_ALERT'
        ? { icon: Zap, tag: '긴급 돌발' }
        : activeTask.channel === 'APPROVAL'
          ? { icon: FileImage, tag: '최종 보고' }
          : { icon: MessageSquare, tag: isSales ? '실무 리뷰' : '디자인 리뷰' }

  const ChannelIcon = channelMeta.icon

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
    <div className="igno-enter mx-auto max-w-[1380px] px-4 pb-16 pt-4 md:px-8 md:pt-5">
      {/* ================= SLIM 1-ROW WORKSPACE BAR (All auxiliary controls inside Burger Menu) ================= */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border border-[var(--border)] bg-[var(--ivory)] px-3.5 py-2.5 sm:px-4">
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

          <div className="flex min-w-0 items-center gap-2 text-[13px]">
            <span className="tabular-nums shrink-0 font-semibold text-[var(--muted)]">
              0{activeTask.order}/0{track.tasks.length}
            </span>
            <span className="truncate font-semibold text-[var(--charcoal)]">
              {activeTask.shortLabel}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          title="내 레벨, XP, 획득 뱃지 및 전체 단계 열기"
          className="inline-flex shrink-0 items-center gap-1.5 border border-[var(--border)] bg-[var(--sand)]/70 px-2.5 py-1 text-[11.5px] font-semibold text-[var(--charcoal)] transition-colors hover:border-[var(--charcoal)]"
        >
          <span>{levelProfile.code} {levelProfile.title}</span>
          <span className="tabular-nums text-[var(--muted)]">· {gamification.xp} XP</span>
        </button>
      </div>

      {/* Level-Up Celebration Banner (Shown only on level-up until dismissed) */}
      {gamification.lastXpGain?.leveledUp &&
        dismissedLevelUpTs !== gamification.lastXpGain.timestamp && (
          <div className="mb-5 flex items-center justify-between gap-3 border border-[var(--pass-border)] bg-[var(--pass-bg)] px-4 py-2.5 text-[12.5px] text-[var(--pass)]">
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

      {/* ================= SLIDE-OVER BURGER MENU DRAWER ================= */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-[#141414]/45 backdrop-blur-xs"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            id="ws-burger-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="워크스페이스 메뉴"
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-[360px] flex-col overflow-y-auto border-r border-[var(--charcoal)] bg-[var(--ivory)] shadow-xl"
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--sand)] px-5 py-4">
              <div>
                <div className="text-[11px] font-semibold tracking-[0.12em] text-[var(--muted)]">
                  {track.company} · {formatVirtualTime(session.virtualMinutesFromNine)}
                </div>
                <div className="font-serif-editorial mt-0.5 text-[17px] font-bold text-[var(--charcoal)]">
                  {session.candidateName} 사원 워크스페이스
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="border border-[var(--border)] bg-[var(--ivory)] p-1.5 text-[var(--charcoal)] hover:border-[var(--charcoal)]"
                aria-label="메뉴 닫기"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-6 p-5">
              {/* 1. Level, XP & Badges */}
              <section>
                <div className="mb-2 text-[11px] font-semibold tracking-[0.12em] text-[var(--muted)]">
                  내 직급 · 경험치 · 뱃지
                </div>
                <div className="border border-[var(--charcoal)] bg-[var(--sand)]/55 p-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[14px] font-bold text-[var(--charcoal)]">
                      {levelProfile.code} · {levelProfile.title}
                    </span>
                    <span className="tabular-nums text-[12.5px] font-semibold text-[var(--charcoal)]">
                      {gamification.xp} XP
                    </span>
                  </div>
                  {xpProgress.nextLabel ? (
                    <div className="mt-2">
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
                  ) : (
                    <div className="mt-1 text-[11px] text-[var(--pass)]">최고 역량 레벨 달성</div>
                  )}

                  {levelProfile.xpBonusRate > 0 && (
                    <div className="mt-2 text-[11px] font-medium text-[var(--pass)]">
                      • 적용 혜택: 모든 과제 경험치 +{Math.round(levelProfile.xpBonusRate * 100)}% 보너스
                    </div>
                  )}

                  <div className="mt-3 border-t border-[var(--border)] pt-2.5">
                    <div className="mb-1.5 text-[11px] font-semibold text-[var(--charcoal)]">
                      획득 뱃지 ({gamification.badges.length}개)
                    </div>
                    {gamification.badges.length === 0 ? (
                      <p className="text-[11.5px] text-[var(--muted)]">
                        팀장 질문이나 과제 통과 시 실무 뱃지가 추가됩니다.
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

              {/* 2. 4-Stage Daily Task List */}
              <section>
                <div className="mb-2 flex items-center justify-between text-[11px] font-semibold tracking-[0.12em] text-[var(--muted)]">
                  <span>오늘의 업무 단계</span>
                  <span className="tabular-nums">
                    {passedCount} / {track.tasks.length} 완료
                  </span>
                </div>
                <div className="divide-y divide-[var(--border)] border border-[var(--border)]">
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
                          setValidationError('')
                          setSelectedAttemptIdx(null)
                          setMobilePane('work')
                          setDrawerOpen(false)
                          onSelectTask(task.id)
                        }}
                        className={`flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-colors ${
                          active
                            ? 'bg-[var(--charcoal)] text-[var(--ivory)]'
                            : locked
                              ? 'cursor-not-allowed opacity-45'
                              : 'bg-[var(--ivory)] text-[var(--charcoal)] hover:bg-[var(--sand)]/60'
                        }`}
                      >
                        <div className="min-w-0">
                          <div
                            className={`flex items-center gap-1.5 text-[10.5px] ${
                              active ? 'text-[var(--ivory)]/70' : 'text-[var(--muted)]'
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
                          <div className="truncate text-[13px] font-semibold">{task.shortLabel}</div>
                        </div>

                        <div className="shrink-0 text-[11px] font-semibold">
                          {locked ? (
                            <Lock className="h-3.5 w-3.5 opacity-60" />
                          ) : st === 'PASS' ? (
                            <span className={active ? 'text-[var(--pass-dark)]' : 'text-[var(--pass)]'}>
                              완료
                            </span>
                          ) : st === 'REVISE' ? (
                            <span className={active ? 'text-[var(--revise-dark)]' : 'text-[var(--revise)]'}>
                              수정
                            </span>
                          ) : (
                            <span className={active ? 'text-[var(--ivory)]' : 'text-[var(--pending)]'}>
                              진행 중
                            </span>
                          )}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </section>

              {/* 3. Quick Tools */}
              <section className="space-y-2">
                <div className="text-[11px] font-semibold tracking-[0.12em] text-[var(--muted)]">
                  빠른 실행 도구
                </div>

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
                    <span>18:00 IGNIUM 인증서 발급</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </section>

              {/* 4. Compact How-To Guide */}
              <section className="border-t border-[var(--border)] pt-4 text-[12px] leading-relaxed text-[var(--graphite)]">
                <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-[var(--charcoal)]">
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>이용 방법</span>
                </div>
                <p>
                  ① 왼쪽 브리프와 {isSales ? '데이터 표·계산기' : '참고 시안'}를 확인한 뒤 ② 아래 답안 폼을 제출하면 ③ 오른쪽 AI 팀장이 점수와 피드백을 드립니다.
                </p>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* Urgent Twist Alert Banner */}
      {session.twistUnlocked && !session.twistAcknowledged && twistTask && (
        <div
          role="alert"
          className="mb-5 flex flex-col justify-between gap-3 border border-[var(--charcoal)] bg-[var(--charcoal)] px-5 py-4 text-[var(--ivory)] md:flex-row md:items-center"
        >
          <div className="flex items-start gap-3">
            <Zap className="mt-0.5 h-5 w-5 shrink-0 text-[var(--revise-dark)]" />
            <div>
              <div className="text-[11px] font-medium tracking-[0.14em] text-[var(--revise-dark)]">
                {twistTimeLabel} · 긴급 돌발 상황 도착
              </div>
              <p className="font-serif-editorial mt-0.5 text-base font-bold text-[var(--ivory)]">
                {twistTask.twistBannerTitle}
              </p>
              <p className="mt-0.5 text-[13px] text-[var(--ivory)]/80">
                {twistTask.twistBannerBody}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setMobilePane('work')
              onAcknowledgeTwist()
            }}
            className="igno-btn igno-btn--reverse w-full shrink-0 md:w-auto"
          >
            <span>돌발 과제 확인하기</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* All Completed Banner */}
      {allTasksPassed && (
        <div className="mb-5 flex flex-col justify-between gap-3 border border-[var(--pass-border)] bg-[var(--pass-bg)] px-5 py-4 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusChip status="PASS" label="전 과제 승인 완료" />
              <span className="text-[13px] font-medium text-[var(--charcoal)]">
                {session.candidateName} 사원의 하루 일과가 모두 완료되었습니다.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenIgnium}
            className="igno-btn igno-btn--primary w-full shrink-0 md:w-auto"
          >
            <span>18:00 퇴근 및 IGNIUM 인증서 발급</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Mobile 3-Tab Switcher (<lg) */}
      <div
        role="tablist"
        aria-label="모바일 작업 화면 전환"
        className="mb-4 grid grid-cols-3 border border-[var(--charcoal)] bg-[var(--ivory)] lg:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === 'work'}
          onClick={() => setMobilePane('work')}
          className={`py-2.5 text-center text-[12.5px] font-medium transition-colors ${
            mobilePane === 'work'
              ? 'bg-[var(--charcoal)] text-[var(--ivory)]'
              : 'text-[var(--charcoal)] hover:bg-[var(--sand)]'
          }`}
        >
          과제 · 제출
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === 'review'}
          onClick={() => {
            setRightTab('review')
            setMobilePane('review')
          }}
          className={`border-l border-[var(--border)] py-2.5 text-center text-[12.5px] font-medium transition-colors ${
            mobilePane === 'review'
              ? 'bg-[var(--charcoal)] text-[var(--ivory)]'
              : 'text-[var(--charcoal)] hover:bg-[var(--sand)]'
          }`}
        >
          채점 결과 ({submissions.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === 'chat'}
          onClick={() => {
            setRightTab('chat')
            setMobilePane('chat')
          }}
          className={`border-l border-[var(--border)] py-2.5 text-center text-[12.5px] font-medium transition-colors ${
            mobilePane === 'chat'
              ? 'bg-[var(--charcoal)] text-[var(--ivory)]'
              : 'text-[var(--charcoal)] hover:bg-[var(--sand)]'
          }`}
        >
          질문 ({questionCount})
        </button>
      </div>

      {/* ================= CLEAN 2-COLUMN WORKSPACE (8 cols Main + 4 cols Sticky AI Panel) ================= */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* LEFT / MAIN COLUMN (8 cols): BRIEF + TOOLS + SUBMISSION FORM */}
        <section className={`${mobilePane === 'work' ? 'block' : 'hidden'} min-w-0 space-y-6 lg:col-span-8 lg:block`}>
          {/* 1. Brief & Reference Tools Card */}
          <article className="border border-[var(--border)] bg-[var(--ivory)]">
            <div
              className={`flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3 text-[12px] ${
                activeTask.isTwist
                  ? 'border-[var(--revise-border)] bg-[var(--revise-bg)] text-[var(--revise)]'
                  : 'border-[var(--border)] bg-[var(--sand)] text-[var(--muted)]'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2 font-medium">
                <ChannelIcon className="h-3.5 w-3.5" />
                <span>{channelMeta.tag}</span>
                <span>·</span>
                <span className="tabular-nums">{activeTask.timeSlot}</span>
                <span>·</span>
                <span className="text-[var(--charcoal)]">{activeTask.senderName}</span>
              </div>
              {activeStatus === 'PASS' && <StatusChip status="PASS" label="승인 완료" />}
              {activeStatus === 'REVISE' && <StatusChip status="REVISE" label="수정 요청" />}
              {activeStatus === 'PENDING' && <StatusChip status="PENDING" label="진행 중" />}
            </div>

            <div className="p-5 md:p-6">
              <h1 className="font-serif-editorial text-[20px] font-bold leading-snug text-[var(--charcoal)] sm:text-[22px]">
                {activeTask.subject}
              </h1>

              {/* Avoid repeating long paragraphs when Virtual Inbox already carries the authentic emails */}
              {hasInboxEmails ? (
                <>
                  <p className="mt-3 text-[14px] leading-relaxed text-[var(--graphite)]">
                    {activeTask.summary}
                  </p>
                  <SalesInboxSwitcher emails={activeTask.salesConfig!.inboxEmails!} />
                </>
              ) : (
                <div className="mt-3.5 space-y-2.5 text-[14px] leading-[1.7] text-[var(--graphite)]">
                  {activeTask.briefParagraphs.map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>
              )}

              {/* Compact 4-Metric Bar */}
              <div className="mt-5 grid grid-cols-2 gap-px border border-[var(--border)] bg-[var(--border)] sm:grid-cols-4">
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
                      <div className="mt-0.5 truncate text-[10.5px] text-[var(--stone)]" title={m.note}>
                        {m.note}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Interactive Data Sandbox / Calculator (Sales) or Reference Visual (Design) */}
              <div className="mt-5 space-y-4">
                {activeTask.salesConfig?.sandboxType ? (
                  <SalesDataSandbox
                    sandboxType={activeTask.salesConfig.sandboxType}
                    onLogAction={onLogCustomAction}
                  />
                ) : !isSales ? (
                  <figure className="overflow-hidden border border-[var(--border)] bg-[var(--sand)]">
                    <img
                      src={activeTask.referenceImage}
                      alt={activeTask.referenceTitle}
                      className="h-44 w-full object-cover"
                    />
                    <figcaption className="border-t border-[var(--border)] px-3.5 py-2 text-[12px] text-[var(--muted)]">
                      {activeTask.referenceCaption}
                    </figcaption>
                  </figure>
                ) : null}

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

              {/* Lightweight Constraints Checklist + Jump to Form */}
              <div className="mt-5 border-t border-[var(--border)] pt-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold text-[var(--charcoal)]">
                    꼭 지켜야 할 조건 ({draft.checkedConstraints.length}/{activeTask.constraints.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      document.getElementById('ws-submit-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--charcoal)] underline underline-offset-4"
                  >
                    <span>답안 작성으로 이동</span>
                    <ArrowDown className="h-3 w-3" />
                  </button>
                </div>
                <div className="space-y-1.5">
                  {activeTask.constraints.map((constraint) => {
                    const checked = draft.checkedConstraints.includes(constraint)
                    return (
                      <button
                        key={constraint}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => toggleConstraint(constraint)}
                        className="flex w-full items-start gap-2 text-left text-[12.5px] leading-snug text-[var(--graphite)] hover:text-[var(--charcoal)]"
                      >
                        {checked ? (
                          <CheckSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--pass)]" />
                        ) : (
                          <Square className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--stone)]" />
                        )}
                        <span className={checked ? 'line-through opacity-70' : ''}>{constraint}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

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
                  <div className="flex items-center justify-between gap-2 text-[11.5px] font-bold text-[var(--charcoal)]">
                    <span className="inline-flex items-center gap-1.5">
                      <Zap className="h-3.5 w-3.5 text-[var(--revise)]" />
                      <span>{levelProfile.code} {levelProfile.title} 추가 미션 ({difficulty.difficultyLabel})</span>
                    </span>
                    <span className="text-[10.5px] text-[var(--muted)]">필수 반영</span>
                  </div>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--charcoal)]">
                    {levelChallenge}
                  </p>
                </div>
              )}
            </div>
          </article>

          {/* 2. Clean Submission Form */}
          <form
            id="ws-submit-form"
            onSubmit={handleFormSubmit}
            className="scroll-mt-20 border border-[var(--charcoal)] bg-[var(--ivory)] p-5 md:p-6"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border)] pb-3.5">
              <h2 className="font-serif-editorial text-[19px] font-bold text-[var(--charcoal)]">
                {isSales ? '답안 작성 및 보고서 제출' : '답안 작성 및 시안 제출'}
              </h2>
              <span className="tabular-nums text-[12px] text-[var(--muted)]">
                {submissions.length === 0
                  ? '1차 제출 준비'
                  : activeStatus === 'REVISE'
                    ? `${submissions.length + 1}차 수정 재제출`
                    : `${submissions.length}차 제출 완료`}
              </span>
            </div>

            {/* Required 1: Strategy Options */}
            <div className="mt-5">
              <div className="mb-2.5 text-[13px] font-semibold text-[var(--charcoal)]">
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
                          <span className="tabular-nums text-[10.5px] font-semibold tracking-[0.12em] text-[var(--muted)]">
                            {opt.code}
                          </span>
                          <span className="text-[13.5px] font-semibold text-[var(--charcoal)]">
                            {opt.title}
                          </span>
                        </div>
                        <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--graphite)]">
                          {opt.detail}
                        </p>
                        <p className="mt-1 text-[11.5px] text-[var(--muted)]">
                          장단점: {opt.tradeoff}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Required 1.5: Sales Quantitative Inputs (Target IDs / Margin / Promo ROI) */}
            {isSales && (
              <SalesReportInputs
                task={activeTask}
                draft={draft}
                onUpdateDraft={(patch) => onUpdateDraft(activeTask.id, patch)}
                overrideTargetMarginPct={difficulty.b2bTargetMarginPct}
                overrideRoiTolerancePct={difficulty.retailRoiTolerancePct}
              />
            )}

            {/* Required 2: Rationale Textarea */}
            <div className="mt-5">
              <div className="mb-1.5 flex items-baseline justify-between gap-3">
                <label htmlFor="rationale-input" className="text-[13px] font-semibold text-[var(--charcoal)]">
                  2. {activeTask.rationalePrompt} <span className="text-[var(--revise)]">*</span>
                </label>
                <span className="tabular-nums shrink-0 whitespace-nowrap text-[11.5px] text-[var(--muted)]">
                  {draft.rationale.trim().length}자 · {levelProfile.code} 최소 {difficulty.minRationaleLength}자
                </span>
              </div>
              <textarea
                id="rationale-input"
                rows={4}
                value={draft.rationale}
                onChange={(e) => {
                  setValidationError('')
                  onUpdateDraft(activeTask.id, { rationale: e.target.value })
                }}
                placeholder={activeTask.rationalePlaceholder}
                className={`igno-textarea ${
                  validationError && draft.rationale.trim().length < difficulty.minRationaleLength ? 'igno-textarea--error' : ''
                }`}
              />
            </div>

            {/* Collapsible Optional Section (Memo + Image Attachment merged) */}
            <div className="mt-4 border-t border-[var(--border)] pt-3.5">
              <button
                type="button"
                onClick={() => setShowOptionalExtras((prev) => !prev)}
                className="flex w-full items-center justify-between text-[12.5px] font-medium text-[var(--muted)] hover:text-[var(--charcoal)]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Paperclip className="h-3.5 w-3.5" />
                  <span>
                    {isSales
                      ? '추가 메모 · 이미지 첨부 (선택 사항)'
                      : '추가 메모 · 디자인 시안 이미지 첨부 (선택 사항)'}
                  </span>
                </span>
                {extrasExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>

              {extrasExpanded && (
                <div className="mt-3.5 space-y-4">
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
                    <div className="mb-1.5 text-[12.5px] font-medium text-[var(--charcoal)]">
                      {isSales
                        ? '견적서·분석 이미지 첨부 (PNG/JPG/WebP, 최대 4MB)'
                        : 'Figma 시안·스케치 이미지 첨부 (PNG/JPG/WebP, 최대 4MB)'}
                    </div>

                    {draft.attachedImage ? (
                      <div className="border border-[var(--charcoal)] bg-[var(--sand)] p-3">
                        <div className="overflow-hidden border border-[var(--border)] bg-[var(--ivory)]">
                          <img
                            src={draft.attachedImage.dataUrl}
                            alt="첨부 이미지 미리보기"
                            className="max-h-56 w-full object-contain"
                          />
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-2 text-[12px]">
                          <div className="min-w-0 truncate text-[var(--graphite)]">
                            <span className="font-medium text-[var(--charcoal)]">
                              {draft.attachedImage.fileName}
                            </span>{' '}
                            <span className="tabular-nums text-[var(--muted)]">
                              · {draft.attachedImage.sizeKb}KB
                            </span>
                          </div>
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
                        className={`flex cursor-pointer items-center justify-center gap-2.5 border border-dashed px-4 py-4 text-center transition-colors ${
                          isDragging
                            ? 'border-[var(--charcoal)] bg-[var(--sand)]'
                            : 'border-[var(--stone)] bg-[var(--ivory)] hover:border-[var(--charcoal)] hover:bg-[var(--sand)]/50'
                        }`}
                      >
                        <Upload className="h-4 w-4 shrink-0 text-[var(--muted)]" />
                        <span className="text-[12.5px] font-medium text-[var(--charcoal)]">
                          이미지 파일을 끌어다 놓거나 클릭하여 첨부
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

                    {uploadError && (
                      <p className="mt-1.5 text-[12px] text-[var(--revise)]">{uploadError}</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {validationError && (
              <div className="mt-4 flex items-start gap-2 border border-[var(--revise-border)] bg-[var(--revise-bg)] px-3.5 py-2.5 text-[12.5px] text-[var(--revise)]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{validationError}</span>
              </div>
            )}

            <div className="mt-5 flex flex-col-reverse gap-2.5 border-t border-[var(--border)] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => {
                  setRightTab('chat')
                  setMobilePane('chat')
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                className="igno-btn igno-btn--secondary igno-btn--sm w-full sm:w-auto"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>제출 전 팀장에게 질문</span>
              </button>

              <button
                type="submit"
                disabled={isReviewLoading}
                className="igno-btn igno-btn--primary w-full sm:w-auto"
              >
                <span>
                  {isReviewLoading
                    ? isSales
                      ? '팀장이 보고서를 검토 중입니다...'
                      : '팀장이 시안을 검토 중입니다...'
                    : activeStatus === 'REVISE'
                      ? `수정본 재제출하기 (${submissions.length + 1}차)`
                      : submissions.length > 0
                        ? `추가 제출하기 (${submissions.length + 1}차)`
                        : isSales
                          ? '보고서 제출하기'
                          : '시안 제출하기'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        </section>

        {/* RIGHT COLUMN (4 cols, Sticky): AI LEAD REVIEW & CHAT */}
        <aside
          className={`${
            mobilePane === 'review' || mobilePane === 'chat' ? 'block' : 'hidden'
          } min-w-0 lg:sticky lg:top-20 lg:col-span-4 lg:block`}
        >
          <div className="border border-[var(--border)] bg-[var(--ivory)]">
            {/* Lead Header + Tabs */}
            <div className="border-b border-[var(--border)] bg-[var(--sand)] px-4 pt-4 sm:px-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src={track.leadAvatar}
                    alt={track.leadName}
                    className="h-9 w-9 border border-[var(--border)] object-cover"
                  />
                  <div>
                    <div className="text-[13.5px] font-semibold text-[var(--charcoal)]">
                      {track.leadName} · {track.leadTitle}
                    </div>
                    <div className="text-[11px] text-[var(--muted)]">
                      {aiProvider === 'claude' ? 'Claude' : 'Gemini'} AI 팀장 · 실시간 채점
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--pass)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--pass)]" />
                  <span>온라인</span>
                </span>
              </div>

              <div className="mt-3.5 hidden gap-6 border-t border-[var(--border)] lg:flex">
                <button
                  type="button"
                  onClick={() => {
                    setRightTab('review')
                    setMobilePane('review')
                  }}
                  className={`relative py-2.5 text-[13px] font-medium ${
                    rightTab === 'review' ? 'text-[var(--charcoal)]' : 'text-[var(--muted)]'
                  }`}
                >
                  채점 결과 ({submissions.length})
                  {rightTab === 'review' && (
                    <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[var(--charcoal)]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRightTab('chat')
                    setMobilePane('chat')
                  }}
                  className={`relative py-2.5 text-[13px] font-medium ${
                    rightTab === 'chat' ? 'text-[var(--charcoal)]' : 'text-[var(--muted)]'
                  }`}
                >
                  팀장에게 질문 ({questionCount})
                  {rightTab === 'chat' && (
                    <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[var(--charcoal)]" />
                  )}
                </button>
              </div>
              <div className="mt-3 h-px bg-[var(--border)] lg:hidden" />
            </div>

            {/* TAB 1: REVIEW */}
            {rightTab === 'review' ? (
              <div className="p-4 sm:p-5">
                {isReviewLoading && (
                  <div className="space-y-3.5">
                    <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--charcoal)]">
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      <span>
                        {track.leadName} {track.leadTitle}가{' '}
                        {isSales ? '보고서와 수치를' : '시안과 근거를'} 검토 중입니다...
                      </span>
                    </div>
                    <div className="igno-skeleton h-5 w-2/3" />
                    <div className="igno-skeleton h-16 w-full" />
                    <div className="grid grid-cols-2 gap-2">
                      <div className="igno-skeleton h-10" />
                      <div className="igno-skeleton h-10" />
                    </div>
                  </div>
                )}

                {!isReviewLoading && reviewError && (
                  <div className="border border-[var(--revise-border)] bg-[var(--revise-bg)] p-4">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--revise)]" />
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-[var(--revise)]">
                          채점 결과를 불러오지 못했습니다
                        </p>
                        <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--charcoal)]">
                          {reviewError.message}
                        </p>
                        {reviewError.detail && (
                          <p className="mt-1 break-all font-mono text-[11px] text-[var(--muted)]">
                            {reviewError.detail}
                          </p>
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

                {!isReviewLoading && viewedSubmission && (
                  <div className="space-y-4">
                    {viewedSubmission.salesEval && (
                      <SalesEvalSummaryCard salesEval={viewedSubmission.salesEval} />
                    )}

                    {submissions.length > 1 && (
                      <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border)] pb-3">
                        <span className="mr-1 text-[11px] text-[var(--muted)]">이력:</span>
                        {submissions.map((sub, idx) => {
                          const isCurrent =
                            (selectedAttemptIdx === null && idx === submissions.length - 1) ||
                            selectedAttemptIdx === idx
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => setSelectedAttemptIdx(idx)}
                              className={`tabular-nums border px-2 py-0.5 text-[11px] ${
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

                    {/* Verdict & Summary */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <StatusChip
                          status={viewedSubmission.review.verdict}
                          label={
                            viewedSubmission.review.verdict === 'PASS'
                              ? 'PASS · 승인'
                              : 'REVISE · 수정 요청'
                          }
                        />
                        <span className="tabular-nums text-[11px] text-[var(--muted)]">
                          {viewedSubmission.attempt}차 제출 · {viewedSubmission.virtualTime}
                        </span>
                      </div>
                      <h3 className="font-serif-editorial mt-2.5 text-[18px] font-bold leading-snug text-[var(--charcoal)]">
                        {viewedSubmission.review.headline}
                      </h3>
                      <p className="mt-1.5 text-[13px] leading-[1.65] text-[var(--graphite)]">
                        {viewedSubmission.review.summary}
                      </p>
                    </div>

                    {viewedSubmission.review.visualCritique && (
                      <div className="border-l-2 border-[var(--charcoal)] bg-[var(--sand)] px-3 py-2.5">
                        <div className="text-[11px] font-semibold text-[var(--charcoal)]">첨부 이미지 피드백</div>
                        <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--graphite)]">
                          {viewedSubmission.review.visualCritique}
                        </p>
                      </div>
                    )}

                    {/* Strengths & Improvements */}
                    <div className="space-y-3 border-t border-[var(--border)] pt-3.5 text-[12.5px]">
                      <div>
                        <div className="text-[11.5px] font-semibold text-[var(--pass)]">잘한 점</div>
                        <ul className="mt-1 space-y-1 text-[var(--graphite)]">
                          {viewedSubmission.review.strengths.map((item, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--pass)]" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="text-[11.5px] font-semibold text-[var(--revise)]">
                          {viewedSubmission.review.verdict === 'REVISE' ? '수정할 점' : '더 좋아질 포인트'}
                        </div>
                        <ul className="mt-1 space-y-1 text-[var(--graphite)]">
                          {viewedSubmission.review.improvements.map((item, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--revise)]" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* 4-Competency Score Bars */}
                    <div className="border-t border-[var(--border)] pt-3.5">
                      <div className="mb-2.5 flex items-center justify-between text-[12px]">
                        <span className="font-semibold text-[var(--charcoal)]">4대 역량 점수</span>
                        {viewedAvgScore !== null && (
                          <span className="tabular-nums font-semibold text-[var(--charcoal)]">
                            평균 {viewedAvgScore} / 100점
                          </span>
                        )}
                      </div>
                      <div className="space-y-2">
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
                            <div className="flex justify-between text-[11.5px]">
                              <span className="text-[var(--graphite)]">{item.label}</span>
                              <span className="tabular-nums font-semibold text-[var(--charcoal)]">
                                {item.val}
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

                      <div className="mt-2.5 pt-2">
                        <button
                          type="button"
                          onClick={() => setShowScoringGuide((prev) => !prev)}
                          className="inline-flex items-center gap-1 text-[11.5px] text-[var(--muted)] hover:text-[var(--charcoal)]"
                        >
                          <HelpCircle className="h-3.5 w-3.5" />
                          <span>점수 계산 방식 {showScoringGuide ? '닫기' : '보기'}</span>
                        </button>
                        {showScoringGuide && (
                          <div className="mt-2 space-y-1 bg-[var(--sand)]/60 p-2.5 text-[11.5px] leading-relaxed text-[var(--graphite)]">
                            {isSales && (
                              <p>
                                • <strong>정량 카운트:</strong> 선별 정확도{' '}
                                <code className="bg-[var(--ivory)] px-1">적중 ÷ max(선택, 정답) × 100</code>, 마진 25% 이상, 순 ROI +52%(±2%p) 기준 자동 판정
                              </p>
                            )}
                            <p>
                              • <strong>역량 평균:</strong> 4개 항목(각 100점)을 25%씩 균등 평균하며, 최종 IGNIUM 인증서는 전체 4단계 평균으로 집계됩니다.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Next Action */}
                    <div className="border-t border-[var(--border)] pt-3.5">
                      <p className="text-[12px] text-[var(--muted)]">
                        <strong className="font-semibold text-[var(--charcoal)]">다음 행동:</strong>{' '}
                        {viewedSubmission.review.nextAction}
                      </p>

                      {activeStatus === 'REVISE' && (
                        <button
                          type="button"
                          onClick={() => {
                            setMobilePane('work')
                            document.getElementById('ws-submit-form')?.scrollIntoView({ behavior: 'smooth' })
                          }}
                          className="igno-btn igno-btn--primary mt-3 w-full lg:hidden"
                        >
                          <span>피드백 반영해 수정하기</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      )}

                      {activeStatus === 'PASS' && nextTask && nextTaskUnlocked && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAttemptIdx(null)
                            setMobilePane('work')
                            onSelectTask(nextTask.id)
                          }}
                          className="igno-btn igno-btn--primary mt-3 w-full"
                        >
                          <span>다음 단계 ({nextTask.shortLabel})로 이동</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      )}

                      {activeStatus === 'PASS' && !nextTask && allTasksPassed && (
                        <button
                          type="button"
                          onClick={onOpenIgnium}
                          className="igno-btn igno-btn--primary mt-3 w-full"
                        >
                          <span>18:00 퇴근 및 IGNIUM 인증서 발급</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Concise Empty State Before Submission */}
                {!isReviewLoading && !reviewError && !viewedSubmission && (
                  <div className="space-y-3.5 py-1">
                    <StatusChip status="PENDING" label="제출 대기 중" />
                    <p className="text-[13px] leading-relaxed text-[var(--graphite)]">
                      왼쪽에서 과제와 자료를 확인하고 답안을 제출하면{' '}
                      <strong className="font-semibold text-[var(--charcoal)]">
                        {track.leadName} {track.leadTitle}
                      </strong>
                      가 바로 채점하고 피드백을 드립니다.
                    </p>

                    <div className="border-t border-[var(--border)] pt-3 text-[12px] text-[var(--muted)]">
                      <div className="mb-1.5 flex items-center justify-between gap-2 font-semibold text-[var(--charcoal)]">
                        <span>채점 기준 (각 100점 · 4항목 평균)</span>
                        <span className="border border-[var(--charcoal)] bg-[var(--sand)] px-1.5 py-0.5 text-[10.5px]">
                          {levelProfile.code} · {difficulty.difficultyLabel}
                        </span>
                      </div>
                      <p className="mb-2 bg-[var(--sand)]/60 px-2.5 py-2 text-[11.5px] leading-relaxed text-[var(--graphite)]">
                        • <strong>적용 기준:</strong> {difficulty.aiRubricSummary}
                        {isSales && (
                          <>
                            <br />• 선별 정확도: <code className="bg-[var(--ivory)] px-1">적중 ÷ max(선택, 정답) × 100</code>
                          </>
                        )}
                      </p>
                      <ul className="space-y-1 text-[12px]">
                        <li>1. {track.competencyLabels?.problemDefinition ?? '문제 파악 및 제약 확인'}</li>
                        <li>2. {track.competencyLabels?.visualCraft ?? '시각 완성도 및 기준 준수'}</li>
                        <li>3. {track.competencyLabels?.designRationale ?? '판단 논리 및 대안 설득력'}</li>
                        <li>4. {track.competencyLabels?.communication ?? '협업·보고 커뮤니케이션'}</li>
                      </ul>
                      <p className="mt-2.5 text-[11.5px] text-[var(--muted)]">
                        기준 충족 시 <strong className="text-[var(--pass)]">PASS</strong>(다음 단계 열림), 보완 필요 시{' '}
                        <strong className="text-[var(--revise)]">REVISE</strong>(무제한 재제출 가능)
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* TAB 2: CLARIFICATION CHAT */
              <div className="flex h-[60dvh] min-h-[360px] max-h-[540px] flex-col lg:h-[540px]">
                <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
                  <p className="text-[12px] leading-relaxed text-[var(--muted)]">
                    과제 중 헷갈리는 기준이나 상황이 있으면 제출 전에 바로 물어보세요.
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

                <form onSubmit={handleChatSubmit} className="border-t border-[var(--border)] bg-[var(--ivory)] p-3">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="궁금한 점을 질문하세요..."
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
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}

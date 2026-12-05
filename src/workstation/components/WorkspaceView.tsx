import { useRef, useState, type DragEvent, type FormEvent } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Compass,
  FileImage,
  HelpCircle,
  Lock,
  Mail,
  MessageSquare,
  RefreshCw,
  Send,
  Square,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react'
import { StairProgress, StatusChip, type StairStepItem } from '@/workstation/components/IgnoBrand'
import {
  SalesDataSandbox,
  SalesEvalSummaryCard,
  SalesInboxSwitcher,
  SalesMiniCalculator,
  SalesPipelineStepper,
  SalesReportInputs,
  SalesTwistTriggerControl,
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
import { formatClockTimestamp, formatVirtualTime, processUploadedImage } from '@/workstation/utils/image'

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
  const [mobileScheduleOpen, setMobileScheduleOpen] = useState(false)
  const [selectedAttemptIdx, setSelectedAttemptIdx] = useState<number | null>(null)
  const [showRefPanel, setShowRefPanel] = useState(true)
  const [showWorkspaceGuide, setShowWorkspaceGuide] = useState(true)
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

  // Build IGNO 5-step Stair Progress
  const stairSteps: StairStepItem[] = [
    ...track.tasks.map((t, idx) => {
      const st = taskStatuses[t.id]
      const state: StairStepItem['state'] =
        st === 'PASS'
          ? 'done'
          : st === 'REVISE'
            ? 'revise'
            : t.id === activeTask.id
              ? 'current'
              : 'todo'
      return {
        code: `0${idx + 1}`,
        label: t.timeSlot,
        state,
      }
    }),
    {
      code: '05',
      label: '18:00',
      state: allTasksPassed ? 'done' : 'todo',
    },
  ]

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
      setValidationError('선별/식별할 대상 ID를 최소 1개 이상 선택한 뒤 제출해 주세요.')
      return
    }
    if (
      salesInputMode === 'promo-roi' &&
      (draft.submittedRoiPct === null || draft.submittedRoiPct === undefined || Number.isNaN(draft.submittedRoiPct))
    ) {
      setValidationError('정제 후 산출한 순 판촉 ROI(%) 수치를 입력해 주세요.')
      return
    }
    if (draft.rationale.trim().length < 25) {
      setValidationError(
        isSales
          ? '팀장 검토가 가능하도록 판단 근거와 실행 계획을 25자 이상 구체적으로 작성해 주세요.'
          : '팀장 리뷰가 가능하도록 디자인 의도와 판단 근거를 25자 이상 구체적으로 작성해 주세요.',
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
      ? { icon: Mail, tag: '사내 메일 브리프' }
      : activeTask.channel === 'URGENT_ALERT'
        ? { icon: Zap, tag: '긴급 돌발 슬랙' }
        : activeTask.channel === 'APPROVAL'
          ? { icon: FileImage, tag: '최종 결재 기안' }
          : { icon: MessageSquare, tag: isSales ? '실무 리뷰 스레드' : '디자인 리뷰 스레드' }

  const ChannelIcon = channelMeta.icon

  const jumpToSection = (section: 'brief' | 'data' | 'submit' | 'review') => {
    if (section === 'review') {
      setRightTab('review')
      setMobilePane('review')
    } else {
      setMobilePane('work')
      if (section === 'data') {
        setShowRefPanel(true)
      }
    }
    const targetId =
      section === 'brief'
        ? 'ws-step-brief'
        : section === 'data'
          ? 'ws-step-data'
          : section === 'submit'
            ? 'ws-step-submit'
            : 'ws-step-review'
    window.setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 40)
  }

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
    <div className="igno-enter mx-auto max-w-[1520px] px-4 pb-16 pt-4 md:px-8 md:pt-6">
      {/* First-Time Spatial Workflow Orientation Bar */}
      <div className="mb-4 border border-[var(--charcoal)] bg-[var(--ivory)]">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--sand)] px-4 py-2.5 sm:px-5">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-[var(--charcoal)]">
            <Compass className="h-3.5 w-3.5 shrink-0" />
            <span>이 화면 진행 순서 (1 → 2 → 3 → 4 클릭 시 바로 이동)</span>
          </div>
          <button
            type="button"
            onClick={() => setShowWorkspaceGuide((prev) => !prev)}
            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[var(--muted)] hover:text-[var(--charcoal)]"
          >
            <span>{showWorkspaceGuide ? '안내 접기' : '진행 순서 펼치기'}</span>
            {showWorkspaceGuide ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>

        {showWorkspaceGuide && (
          <div className="grid grid-cols-2 gap-px border-t border-[var(--border)] bg-[var(--border)] lg:grid-cols-4">
            {[
              {
                key: 'brief' as const,
                step: 'STEP ①',
                title: '과제 · 메일 읽기',
                desc: '가운데 상단에서 팀장 지시와 조건 확인',
              },
              {
                key: 'data' as const,
                step: 'STEP ②',
                title: isSales ? '데이터 표 · 계산기' : '참고 자료 · 지표 확인',
                desc: isSales
                  ? '표에서 오류·빈칸 필터링 및 수치 계산'
                  : '참고 시안과 필수 수치 기준 확인',
              },
              {
                key: 'submit' as const,
                step: 'STEP ③',
                title: '아래 답안 작성 · 제출',
                desc: isSales
                  ? '선택지 · 정답 ID/수치 · 근거 입력 후 제출'
                  : '선택지 · 이유 작성(이미지 첨부 선택) 후 제출',
              },
              {
                key: 'review' as const,
                step: 'STEP ④',
                title: '오른쪽 AI 팀장 채점',
                desc: '자동 점수·피드백 확인 및 제출 전 1:1 질문',
              },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => jumpToSection(item.key)}
                className="flex flex-col items-start bg-[var(--ivory)] px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--sand)]/65"
              >
                <span className="tabular-nums text-[10px] font-semibold tracking-[0.14em] text-[var(--muted)]">
                  {item.step}
                </span>
                <span className="mt-0.5 text-[12.5px] font-semibold text-[var(--charcoal)]">
                  {item.title}
                </span>
                <span className="mt-0.5 text-[11px] leading-snug text-[var(--muted)]">
                  {item.desc}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Sales 5-Step Pipeline Stepper (Sales Tracks Only) */}
      {isSales && track.pipelineSteps && (
        <SalesPipelineStepper
          steps={track.pipelineSteps}
          activeTaskOrder={activeTask.order}
          allTasksPassed={allTasksPassed}
        />
      )}

      {/* Random-Time Urgent Twist Banner */}
      {session.twistUnlocked && !session.twistAcknowledged && twistTask && (
        <div
          role="alert"
          className="mb-5 flex flex-col justify-between gap-4 border border-[var(--charcoal)] bg-[var(--charcoal)] px-4 py-4 text-[var(--ivory)] sm:px-6 sm:py-5 md:flex-row md:items-center"
        >
          <div className="flex items-start gap-3">
            <Zap className="mt-0.5 h-5 w-5 shrink-0 text-[var(--revise-dark)]" />
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] tracking-[0.16em] text-[var(--ivory)]/75">
                <span className="tabular-nums font-medium text-[var(--revise-dark)]">
                  {twistTimeLabel} · URGENT TWIST
                </span>
                <span>·</span>
                <span>{track.leadName} {track.leadTitle}</span>
              </div>
              <p className="font-serif-editorial mt-1 text-base font-bold text-[var(--ivory)] sm:text-lg">
                {twistTask.twistBannerTitle}
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-[var(--ivory)]/80 sm:text-[13.5px]">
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
            <span>긴급 브리프 확인 및 대응 시작</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* All Completed Banner */}
      {allTasksPassed && (
        <div className="mb-5 flex flex-col justify-between gap-4 border border-[var(--pass-border)] bg-[var(--pass-bg)] px-4 py-4 sm:px-6 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusChip status="PASS" label="18:00 전 과제 최종 승인" />
              <span className="text-[12.5px] text-[var(--graphite)]">
                {session.candidateName} 사원의 하루 일과가 모두 기록되었습니다.
              </span>
            </div>
            <p className="mt-1.5 text-[13.5px] font-medium text-[var(--charcoal)] sm:text-[14px]">
              타임스탬프 과정 로그와 AI 팀장 종합 총평이 담긴 IGNIUM 수료 인증서를 발급받을 수 있습니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenIgnium}
            className="igno-btn igno-btn--primary w-full shrink-0 md:w-auto"
          >
            <span>18:00 퇴근 및 IGNIUM 발급</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Mobile Workday Drawer & 3-Pane Segmented Switcher (<lg) */}
      <div className="mb-5 space-y-3 lg:hidden">
        {/* Collapsible Workday Schedule & Log Bar */}
        <div className="border border-[var(--border)] bg-[var(--ivory)]">
          <button
            type="button"
            aria-expanded={mobileScheduleOpen}
            onClick={() => setMobileScheduleOpen((prev) => !prev)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] text-[var(--muted)]">
                <span className="tabular-nums font-semibold text-[var(--charcoal)]">
                  {activeTask.timeSlot}
                </span>
                <span>·</span>
                <span>{passedCount} / {track.tasks.length} 완료</span>
                <span>·</span>
                <span className="tabular-nums">로그 {session.logs.length}건</span>
              </div>
              <div className="mt-0.5 truncate text-[13.5px] font-semibold text-[var(--charcoal)]">
                {activeTask.shortLabel}
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 text-[12px] font-medium text-[var(--charcoal)]">
              <span>일정 · 로그</span>
              {mobileScheduleOpen ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </span>
          </button>

          {mobileScheduleOpen && (
            <div className="space-y-4 border-t border-[var(--border)] bg-[var(--sand)]/40 p-4">
              <StairProgress steps={stairSteps} compact />

              <div className="divide-y divide-[var(--border)] border border-[var(--border)] bg-[var(--ivory)]">
                {track.tasks.map((task) => {
                  const st = taskStatuses[task.id]
                  const locked = st === 'LOCKED'
                  const active = task.id === activeTask.id
                  const attempts = (session.submissions[task.id] ?? []).length

                  return (
                    <button
                      key={task.id}
                      type="button"
                      disabled={locked}
                      onClick={() => {
                        setValidationError('')
                        setSelectedAttemptIdx(null)
                        setMobileScheduleOpen(false)
                        setMobilePane('work')
                        onSelectTask(task.id)
                      }}
                      className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left ${
                        active ? 'bg-[var(--sand)]' : locked ? 'opacity-45' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-[11px] text-[var(--muted)]">
                          <span className="tabular-nums font-semibold text-[var(--charcoal)]">
                            {task.timeSlot}
                          </span>
                          {task.isTwist && <span className="font-medium text-[var(--revise)]">· 돌발</span>}
                          {attempts > 0 && <span className="tabular-nums">· {attempts}차</span>}
                        </div>
                        <div className="truncate text-[13px] font-medium text-[var(--charcoal)]">
                          {task.shortLabel}
                        </div>
                      </div>
                      <div className="shrink-0">
                        {locked ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--stone)]">
                            <Lock className="h-3 w-3" />
                            <span>잠금</span>
                          </span>
                        ) : st === 'PASS' ? (
                          <StatusChip status="PASS" label="승인" />
                        ) : st === 'REVISE' ? (
                          <StatusChip status="REVISE" label="수정" />
                        ) : (
                          <StatusChip status="PENDING" label="진행" />
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>

              <div className="flex items-center justify-between text-[12px]">
                <span className="text-[var(--muted)]">
                  최근 기록: {session.logs[session.logs.length - 1]?.title}
                </span>
                <button
                  type="button"
                  onClick={onOpenLogs}
                  className="shrink-0 font-medium text-[var(--charcoal)] underline underline-offset-4"
                >
                  전체 로그
                </button>
              </div>

              {isSales && !session.twistUnlocked && (
                <SalesTwistTriggerControl onTrigger={onTriggerTwistNow} />
              )}
            </div>
          )}
        </div>

        {/* Mobile 3-Pane Switcher */}
        <div
          role="tablist"
          aria-label="모바일 작업 패널 전환"
          className="grid grid-cols-3 border border-[var(--charcoal)] bg-[var(--ivory)]"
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
            팀장 리뷰 ({submissions.length})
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
            실시간 질문 ({questionCount})
          </button>
        </div>
      </div>

      {/* 3-Pane Architectural Workspace Grid */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* ================= LEFT RAIL: TIMELINE & PROCESS LOG TICKER (Desktop) ================= */}
        <aside className="hidden min-w-0 space-y-6 lg:col-span-3 lg:block">
          {/* Workday Status & Signature Stair Progress */}
          <div className="border-t border-[var(--charcoal)] pt-4">
            <div className="flex items-baseline justify-between">
              <span className="igno-overline">WORKDAY TIMELINE</span>
              <span className="tabular-nums text-[12px] font-medium text-[var(--charcoal)]">
                {formatVirtualTime(session.virtualMinutesFromNine)} / 18:00
              </span>
            </div>
            <p className="mt-1 text-[13px] text-[var(--muted)]">
              {track.company} · {session.candidateName} 사원
            </p>
            <div className="mt-4">
              <StairProgress steps={stairSteps} compact />
            </div>
          </div>

          {/* 4-Stage Task List */}
          <div className="border-t border-[var(--border)] pt-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="igno-overline">DAILY TASKS</span>
              <span className="tabular-nums text-[11px] text-[var(--muted)]">
                {Object.values(taskStatuses).filter((s) => s === 'PASS').length} / {track.tasks.length} 완료
              </span>
            </div>

            <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
              {track.tasks.map((task) => {
                const st = taskStatuses[task.id]
                const locked = st === 'LOCKED'
                const active = task.id === activeTask.id
                const attempts = (session.submissions[task.id] ?? []).length

                return (
                  <button
                    key={task.id}
                    type="button"
                    disabled={locked}
                    onClick={() => {
                      setValidationError('')
                      setSelectedAttemptIdx(null)
                      onSelectTask(task.id)
                    }}
                    className={`flex w-full items-start justify-between gap-2 px-3 py-3.5 text-left transition-colors ${
                      active
                        ? 'bg-[var(--sand)]'
                        : locked
                          ? 'cursor-not-allowed opacity-45'
                          : 'hover:bg-[var(--sand)]/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] text-[var(--muted)]">
                        <span className="tabular-nums font-semibold text-[var(--charcoal)]">
                          {task.timeSlot}
                        </span>
                        {task.isTwist && (
                          <span className="font-medium text-[var(--revise)]">· 돌발</span>
                        )}
                        {attempts > 0 && <span className="tabular-nums">· {attempts}차 제출</span>}
                      </div>
                      <div className="mt-1 truncate text-[13.5px] font-medium text-[var(--charcoal)]">
                        {task.shortLabel}
                      </div>
                    </div>

                    <div className="shrink-0 pt-0.5">
                      {locked ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[var(--stone)]">
                          <Lock className="h-3 w-3" />
                          <span>잠금</span>
                        </span>
                      ) : st === 'PASS' ? (
                        <StatusChip status="PASS" label="승인" />
                      ) : st === 'REVISE' ? (
                        <StatusChip status="REVISE" label="수정" />
                      ) : (
                        <StatusChip status="PENDING" label="진행 중" />
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Live Process Log Ticker */}
          <div className="border-t border-[var(--border)] pt-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="igno-overline">REALTIME PROCESS LOG</span>
              <button
                type="button"
                onClick={onOpenLogs}
                className="text-[11.5px] font-medium text-[var(--charcoal)] underline underline-offset-4"
              >
                전체 보기 ({session.logs.length})
              </button>
            </div>
            <ul className="space-y-2.5 text-[12px]">
              {session.logs
                .slice(-5)
                .reverse()
                .map((log) => (
                  <li key={log.id} className="border-l border-[var(--border)] pl-3">
                    <div className="flex items-center gap-2 text-[11px] text-[var(--muted)]">
                      <span className="tabular-nums font-medium text-[var(--charcoal)]">
                        {log.virtualTime}
                      </span>
                      <span>·</span>
                      <span className="tabular-nums">{formatClockTimestamp(log.timestamp)}</span>
                    </div>
                    <div className="mt-0.5 text-[var(--graphite)]">{log.title}</div>
                  </li>
                ))}
            </ul>
          </div>

          {isSales && !session.twistUnlocked && (
            <SalesTwistTriggerControl onTrigger={onTriggerTwistNow} />
          )}
        </aside>

        {/* ================= CENTER WORK STAGE: BRIEF & HYBRID SUBMISSION ================= */}
        <section className={`${mobilePane === 'work' ? 'block' : 'hidden'} min-w-0 space-y-6 lg:col-span-5 lg:block`}>
          {/* Authentic Mail / Slack Brief Header */}
          <article id="ws-step-brief" className="scroll-mt-20 border border-[var(--border)] bg-[var(--ivory)]">
            <div
              className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 text-[11.5px] sm:px-5 ${
                activeTask.isTwist
                  ? 'border-[var(--revise-border)] bg-[var(--revise-bg)] text-[var(--revise)]'
                  : 'border-[var(--border)] bg-[var(--sand)] text-[var(--muted)]'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2 font-medium">
                <span className="bg-[var(--charcoal)] px-1.5 py-0.5 text-[10px] font-semibold tracking-[0.08em] text-[var(--ivory)]">
                  STEP ①
                </span>
                <ChannelIcon className="h-3.5 w-3.5" />
                <span>{channelMeta.tag}</span>
                <span>·</span>
                <span className="tabular-nums">{activeTask.timeSlot}</span>
              </div>
              <div className="flex items-center gap-2">
                {activeStatus === 'PASS' && <StatusChip status="PASS" label="승인 완료 PASS" />}
                {activeStatus === 'REVISE' && <StatusChip status="REVISE" label="수정 요청 REVISE" />}
                {activeStatus === 'PENDING' && <StatusChip status="PENDING" label="진행 중 PENDING" />}
              </div>
            </div>

            <div className="p-4 sm:p-5 md:p-6">
              {/* Sender Metadata */}
              <div className="flex items-center gap-3 border-b border-[var(--border)] pb-4">
                <img
                  src={track.leadAvatar}
                  alt={track.leadName}
                  className="h-10 w-10 shrink-0 border border-[var(--border)] object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-semibold text-[var(--charcoal)]">
                    {activeTask.senderName}
                  </div>
                  <div className="break-all text-[12px] leading-snug text-[var(--muted)] sm:truncate">
                    {activeTask.senderRole} · &lt;{activeTask.senderEmail}&gt;
                  </div>
                </div>
              </div>

              {/* Brief Subject & Body */}
              <h1 className="font-serif-editorial mt-5 text-[22px] font-bold leading-snug text-[var(--charcoal)]">
                {activeTask.subject}
              </h1>

              <div className="mt-4 space-y-3 text-[14.5px] leading-[1.7] text-[var(--graphite)]">
                {activeTask.briefParagraphs.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>

              {/* Sales Virtual Inbox (2 internal/customer emails) */}
              {activeTask.salesConfig?.inboxEmails && activeTask.salesConfig.inboxEmails.length > 0 && (
                <SalesInboxSwitcher emails={activeTask.salesConfig.inboxEmails} />
              )}

              {/* Collapsible Reference Visual & Workplace Metrics */}
              <div id="ws-step-data" className="mt-6 scroll-mt-20 border-t border-[var(--border)] pt-4">
                <button
                  type="button"
                  onClick={() => setShowRefPanel((prev) => !prev)}
                  className="flex w-full items-center justify-between text-left"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="bg-[var(--charcoal)] px-1.5 py-0.5 text-[10px] font-semibold tracking-[0.08em] text-[var(--ivory)]">
                        STEP ②
                      </span>
                      <span className="igno-overline">
                        {isSales ? '데이터 표 · 계산기 · 기준 수치' : '참고 시안 · 핵심 지표'}
                      </span>
                    </div>
                    <div className="mt-1 text-[13.5px] font-semibold text-[var(--charcoal)]">
                      {activeTask.referenceTitle}
                    </div>
                  </div>
                  {showRefPanel ? (
                    <ChevronUp className="h-4 w-4 text-[var(--muted)]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[var(--muted)]" />
                  )}
                </button>

                {showRefPanel && (
                  <div className="mt-4 space-y-4">
                    {activeTask.salesConfig?.sandboxType ? (
                      <SalesDataSandbox
                        sandboxType={activeTask.salesConfig.sandboxType}
                        onLogAction={onLogCustomAction}
                      />
                    ) : (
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
                    )}

                    {activeTask.salesConfig?.calculatorType && (
                      <SalesMiniCalculator
                        type={activeTask.salesConfig.calculatorType}
                        defaultQuotePrice={activeTask.salesConfig.defaultQuotePrice}
                        defaultCost={activeTask.salesConfig.defaultCost}
                        targetMarginPct={activeTask.salesConfig.targetMarginPct}
                        onApplyMargin={(proposedPrice, discountRate) =>
                          onUpdateDraft(activeTask.id, { proposedPrice, discountRate })
                        }
                        onApplyRoi={(roiPct) =>
                          onUpdateDraft(activeTask.id, { submittedRoiPct: roiPct })
                        }
                      />
                    )}

                    <div>
                      <div className="mb-2 text-[11.5px] font-medium text-[var(--muted)]">
                        {activeTask.metricsTitle}
                      </div>
                      <div className="grid grid-cols-2 gap-px border border-[var(--border)] bg-[var(--border)]">
                        {activeTask.metrics.map((m) => (
                          <div key={m.label} className="bg-[var(--ivory)] p-3">
                            <div className="text-[11px] text-[var(--muted)]">{m.label}</div>
                            <div
                              className={`tabular-nums mt-1 text-[16px] font-semibold ${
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
                              <div className="mt-0.5 text-[11px] text-[var(--stone)]">{m.note}</div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Pre-flight Constraint Self-Audit Checklist */}
              <div className="mt-6 border-t border-[var(--border)] pt-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="igno-overline">CONSTRAINTS SELF-AUDIT</span>
                  <span className="tabular-nums text-[11.5px] text-[var(--muted)]">
                    {draft.checkedConstraints.length} / {activeTask.constraints.length} 확인
                  </span>
                </div>
                <div className="space-y-2">
                  {activeTask.constraints.map((constraint) => {
                    const checked = draft.checkedConstraints.includes(constraint)
                    return (
                      <button
                        key={constraint}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => toggleConstraint(constraint)}
                        className="flex w-full items-start gap-2.5 text-left text-[13px] leading-snug text-[var(--graphite)] hover:text-[var(--charcoal)]"
                      >
                        {checked ? (
                          <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pass)]" />
                        ) : (
                          <Square className="mt-0.5 h-4 w-4 shrink-0 text-[var(--stone)]" />
                        )}
                        <span className={checked ? 'line-through opacity-75' : ''}>{constraint}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Quick Jump to Submission Form */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-4">
                <span className="text-[12px] text-[var(--muted)]">
                  과제와 자료를 확인했다면 아래 입력 폼에서 답안을 작성하세요.
                </span>
                <button
                  type="button"
                  onClick={() => jumpToSection('submit')}
                  className="igno-btn igno-btn--secondary igno-btn--sm"
                >
                  <span>STEP ③ 답안 작성하러 가기</span>
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </article>

          {/* Hybrid Submission Workspace Form */}
          <form
            id="ws-step-submit"
            onSubmit={handleFormSubmit}
            className="scroll-mt-20 border-t-2 border-[var(--charcoal)] bg-[var(--ivory)] pt-5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="bg-[var(--charcoal)] px-1.5 py-0.5 text-[10px] font-semibold tracking-[0.08em] text-[var(--ivory)]">
                    STEP ③
                  </span>
                  <span className="igno-overline">WORK SUBMISSION · 여기서 답안을 작성해 제출합니다</span>
                </div>
                <h2 className="font-serif-editorial mt-1.5 text-[20px] font-bold text-[var(--charcoal)]">
                  {isSales ? '영업 의사결정 및 보고서 제출' : '의사결정 및 시안 제출'}
                </h2>
              </div>
              <span className="tabular-nums text-[12px] text-[var(--muted)]">
                {submissions.length === 0
                  ? '1차 제출 준비'
                  : activeStatus === 'REVISE'
                    ? `${submissions.length + 1}차 수정 재제출`
                    : `${submissions.length}차 제출 완료`}
              </span>
            </div>

            {/* 1. Decision Options */}
            <div className="mt-5">
              <div className="mb-2.5 text-[13px] font-semibold text-[var(--charcoal)]">
                1. {activeTask.decisionPrompt} <span className="text-[var(--revise)]">*</span>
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
                      className={`flex w-full items-start gap-3 border p-4 text-left transition-colors ${
                        selected
                          ? 'border-[var(--charcoal)] bg-[var(--sand)]'
                          : 'border-[var(--border)] bg-[var(--ivory)] hover:border-[var(--graphite)]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border text-[11px] ${
                          selected
                            ? 'border-[var(--charcoal)] bg-[var(--charcoal)] text-[var(--ivory)]'
                            : 'border-[var(--border)] bg-[var(--ivory)]'
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="tabular-nums text-[10.5px] font-semibold tracking-[0.14em] text-[var(--muted)]">
                            {opt.code}
                          </span>
                          <span className="text-[14px] font-semibold text-[var(--charcoal)]">
                            {opt.title}
                          </span>
                        </div>
                        <p className="mt-1 text-[13px] leading-relaxed text-[var(--graphite)]">
                          {opt.detail}
                        </p>
                        <p className="mt-1.5 text-[12px] text-[var(--muted)]">
                          장단점: {opt.tradeoff}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* 1.5 Sales Quantitative Inputs (Lead/Account Selection, Quote/Margin, Promo ROI) */}
            {isSales && (
              <SalesReportInputs
                task={activeTask}
                draft={draft}
                onUpdateDraft={(patch) => onUpdateDraft(activeTask.id, patch)}
              />
            )}

            {/* 2. Design / Sales Rationale */}
            <div className="mt-6">
              <div className="mb-2 flex items-baseline justify-between gap-3">
                <label htmlFor="rationale-input" className="text-[13px] font-semibold text-[var(--charcoal)]">
                  2. {activeTask.rationalePrompt} <span className="text-[var(--revise)]">*</span>
                </label>
                <span className="tabular-nums shrink-0 whitespace-nowrap text-[11.5px] text-[var(--muted)]">
                  {draft.rationale.trim().length}자 · 권장 80자+
                </span>
              </div>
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
                  validationError && draft.rationale.trim().length < 25 ? 'igno-textarea--error' : ''
                }`}
              />
            </div>

            {/* 3. Deliverable / Handoff Notes */}
            <div className="mt-5">
              <label htmlFor="deliverable-input" className="mb-2 block text-[13px] font-semibold text-[var(--charcoal)]">
                3. {activeTask.deliverablePrompt}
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

            {/* 4. Optional Visual Draft / Document Image Upload */}
            <div className="mt-5">
              <div className="mb-2">
                <div className="text-[13px] font-semibold text-[var(--charcoal)]">
                  {isSales
                    ? '4. 견적서·분석 시트 이미지 첨부 (선택 · PNG/JPG/WebP, 최대 4MB)'
                    : '4. 시안 이미지 첨부 (선택 · PNG/JPG/WebP, 최대 4MB)'}
                </div>
                <p className="mt-0.5 text-[11.5px] text-[var(--muted)]">
                  {isSales
                    ? '첨부 시 AI 팀장이 정량 표/시트 구성까지 함께 검토합니다.'
                    : '첨부 시 AI 팀장이 시각 위계·대비·여백까지 함께 비평합니다.'}
                </p>
              </div>

              {draft.attachedImage ? (
                <div className="border border-[var(--charcoal)] bg-[var(--sand)] p-3">
                  <div className="overflow-hidden border border-[var(--border)] bg-[var(--ivory)]">
                    <img
                      src={draft.attachedImage.dataUrl}
                      alt="첨부된 디자인 시안 미리보기"
                      className="max-h-64 w-full object-contain"
                    />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2 text-[12px]">
                    <div className="min-w-0 truncate text-[var(--graphite)]">
                      <span className="font-medium text-[var(--charcoal)]">
                        {draft.attachedImage.fileName}
                      </span>{' '}
                      <span className="tabular-nums text-[var(--muted)]">
                        · {draft.attachedImage.width}×{draft.attachedImage.height} · {draft.attachedImage.sizeKb}KB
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
                  className={`flex cursor-pointer flex-col items-center justify-center border border-dashed px-4 py-6 text-center transition-colors ${
                    isDragging
                      ? 'border-[var(--charcoal)] bg-[var(--sand)]'
                      : 'border-[var(--stone)] bg-[var(--ivory)] hover:border-[var(--charcoal)] hover:bg-[var(--sand)]/50'
                  }`}
                >
                  <Upload className="h-5 w-5 text-[var(--muted)]" />
                  <p className="mt-2 text-[13px] font-medium text-[var(--charcoal)]">
                    {isSales
                      ? '견적서나 분석 시트 이미지를 끌어다 놓거나 클릭하여 첨부'
                      : 'Figma 시안 또는 스케치 이미지를 끌어다 놓거나 클릭하여 첨부'}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[var(--muted)]">
                    이미지 없이도 의사결정과 의도 서술만으로 제출할 수 있습니다
                  </p>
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
                <p className="mt-2 text-[12px] text-[var(--revise)]">{uploadError}</p>
              )}
            </div>

            {validationError && (
              <div className="mt-4 flex items-start gap-2 border border-[var(--revise-border)] bg-[var(--revise-bg)] px-3.5 py-2.5 text-[12.5px] text-[var(--revise)]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{validationError}</span>
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 border-t border-[var(--border)] pt-5 sm:flex-row sm:items-center sm:justify-between">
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
                        ? `개선안 추가 제출하기 (${submissions.length + 1}차)`
                        : isSales
                          ? '팀장에게 보고서 제출하기'
                          : '팀장에게 시안 제출하기'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        </section>

        {/* ================= RIGHT RAIL: AI LEAD REVIEW & CLARIFICATION CHAT ================= */}
        <aside
          id="ws-step-review"
          className={`${
            mobilePane === 'review' || mobilePane === 'chat' ? 'block' : 'hidden'
          } min-w-0 scroll-mt-20 lg:sticky lg:top-20 lg:col-span-4 lg:block`}
        >
          <div className="border border-[var(--border)] bg-[var(--ivory)]">
            {/* Lead Header + Tab Switch */}
            <div className="border-b border-[var(--border)] bg-[var(--sand)] px-4 pt-3.5 sm:px-5">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="bg-[var(--charcoal)] px-1.5 py-0.5 text-[10px] font-semibold tracking-[0.08em] text-[var(--ivory)]">
                    STEP ④
                  </span>
                  <span className="text-[11px] font-semibold text-[var(--charcoal)]">
                    AI 팀장 채점 · 1:1 질문
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--pass)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--pass)]" />
                  <span>온라인</span>
                </span>
              </div>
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
                    <div className="text-[11.5px] text-[var(--muted)]">
                      {aiProvider === 'claude' ? 'Claude' : 'Gemini'} AI 팀장 · 실시간 채점 및 질문 응답
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 hidden gap-6 border-t border-[var(--border)] lg:flex">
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
                  팀장 리뷰 ({submissions.length})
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
                  실시간 질문 ({questionCount})
                  {rightTab === 'chat' && (
                    <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[var(--charcoal)]" />
                  )}
                </button>
              </div>
              <div className="mt-3 h-px bg-[var(--border)] lg:hidden" />
            </div>

            {/* TAB 1: AI TEAM LEAD REVIEW */}
            {rightTab === 'review' ? (
              <div className="p-4 sm:p-5">
                {/* Loading Skeleton */}
                {isReviewLoading && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--charcoal)]">
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      <span>
                        {track.leadName} {track.leadTitle}가{' '}
                        {isSales ? '보고서와 정량 수치를' : '시안과 의도를'} 검토하고 있습니다...
                      </span>
                    </div>
                    <div className="igno-skeleton h-5 w-2/3" />
                    <div className="igno-skeleton h-20 w-full" />
                    <div className="grid grid-cols-2 gap-2">
                      <div className="igno-skeleton h-12" />
                      <div className="igno-skeleton h-12" />
                      <div className="igno-skeleton h-12" />
                      <div className="igno-skeleton h-12" />
                    </div>
                  </div>
                )}

                {/* Explicit API Error State (Never Faked) */}
                {!isReviewLoading && reviewError && (
                  <div className="border border-[var(--revise-border)] bg-[var(--revise-bg)] p-4">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--revise)]" />
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-semibold text-[var(--revise)]">
                          팀장 리뷰를 불러오지 못했습니다
                        </p>
                        <p className="mt-1 text-[13px] leading-relaxed text-[var(--charcoal)]">
                          {reviewError.message}
                        </p>
                        {reviewError.detail && (
                          <p className="mt-1.5 break-all font-mono text-[11px] text-[var(--muted)]">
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

                {/* Reviewed Output */}
                {!isReviewLoading && viewedSubmission && (
                  <div className="space-y-5">
                    {viewedSubmission.salesEval && (
                      <SalesEvalSummaryCard salesEval={viewedSubmission.salesEval} />
                    )}
                    {/* Attempt switcher if multiple attempts */}
                    {submissions.length > 1 && (
                      <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border)] pb-3">
                        <span className="mr-1 text-[11px] text-[var(--muted)]">제출 이력:</span>
                        {submissions.map((sub, idx) => {
                          const isCurrent =
                            (selectedAttemptIdx === null && idx === submissions.length - 1) ||
                            selectedAttemptIdx === idx
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => setSelectedAttemptIdx(idx)}
                              className={`tabular-nums border px-2 py-0.5 text-[11.5px] ${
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

                    {/* Verdict Header */}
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
                        <span className="tabular-nums text-[11.5px] text-[var(--muted)]">
                          {viewedSubmission.attempt}차 제출 · {viewedSubmission.virtualTime}
                        </span>
                      </div>
                      <h3 className="font-serif-editorial mt-3 text-[19px] font-bold leading-snug text-[var(--charcoal)]">
                        {viewedSubmission.review.headline}
                      </h3>
                      <p className="mt-2 text-[13.5px] leading-[1.7] text-[var(--graphite)]">
                        {viewedSubmission.review.summary}
                      </p>
                    </div>

                    {/* Visual Critique when image uploaded */}
                    {viewedSubmission.review.visualCritique && (
                      <div className="border-l-2 border-[var(--charcoal)] bg-[var(--sand)] px-3.5 py-3">
                        <div className="igno-overline">VISUAL DRAFT CRITIQUE</div>
                        <p className="mt-1 text-[13px] leading-relaxed text-[var(--charcoal)]">
                          {viewedSubmission.review.visualCritique}
                        </p>
                      </div>
                    )}

                    {/* Strengths & Improvements */}
                    <div className="space-y-4 border-t border-[var(--border)] pt-4">
                      <div>
                        <div className="text-[11.5px] font-semibold tracking-[0.06em] text-[var(--pass)]">
                          잘한 점 (STRENGTHS)
                        </div>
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
                        <div className="text-[11.5px] font-semibold tracking-[0.06em] text-[var(--revise)]">
                          {viewedSubmission.review.verdict === 'REVISE'
                            ? '필수 수정 지시 (REQUIRED REVISIONS)'
                            : '현업 고도화 제안 (NEXT-LEVEL POLISH)'}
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

                    {/* 4-Competency Architectural Score Bars */}
                    <div className="border-t border-[var(--border)] pt-4">
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <span className="igno-overline">4대 역량 점수 (각 100점)</span>
                        {viewedAvgScore !== null && (
                          <span className="tabular-nums text-[12px] font-semibold text-[var(--charcoal)]">
                            평균 {viewedAvgScore} / 100점
                          </span>
                        )}
                      </div>
                      <div className="space-y-2.5">
                        {[
                          {
                            label: track.competencyLabels?.problemDefinition ?? '문제 정의',
                            val: viewedSubmission.review.scores.problemDefinition,
                          },
                          {
                            label: track.competencyLabels?.visualCraft ?? '시각 완성도',
                            val: viewedSubmission.review.scores.visualCraft,
                          },
                          {
                            label: track.competencyLabels?.designRationale ?? '디자인 논리',
                            val: viewedSubmission.review.scores.designRationale,
                          },
                          {
                            label: track.competencyLabels?.communication ?? '실무 커뮤니케이션',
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

                      {/* Transparent Scoring Breakdown Disclosure */}
                      <div className="mt-3 border-t border-[var(--border)] pt-2.5">
                        <button
                          type="button"
                          onClick={() => setShowScoringGuide((prev) => !prev)}
                          className="flex w-full items-center justify-between text-[11.5px] font-medium text-[var(--muted)] hover:text-[var(--charcoal)]"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <HelpCircle className="h-3.5 w-3.5" />
                            <span>점수 산정 및 카운트 기준 보기</span>
                          </span>
                          {showScoringGuide ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </button>
                        {showScoringGuide && (
                          <div className="mt-2 space-y-1.5 bg-[var(--sand)]/60 p-3 text-[11.5px] leading-relaxed text-[var(--graphite)]">
                            {isSales ? (
                              <>
                                <p>
                                  <strong className="text-[var(--charcoal)]">① 정량 자동 카운트:</strong>{' '}
                                  선별 정확도는{' '}
                                  <code className="bg-[var(--ivory)] px-1">적중 수 ÷ max(선택 수, 정답 수) × 100</code>
                                  으로 계산되며, 견적 과제는 마진율 25% 이상, ROI 과제는 정답(+52.0% ±2%p) 기준 충족 여부를 자동 판정합니다.
                                </p>
                                <p>
                                  <strong className="text-[var(--charcoal)]">② AI 4대 역량(각 25% 균등 평균):</strong>{' '}
                                  선택안 적합성·정량 결과·필수 조건 반영·서술 논리를 항목별 0~100점으로 평가해 평균을 산출합니다.
                                </p>
                              </>
                            ) : (
                              <p>
                                <strong className="text-[var(--charcoal)]">① AI 4대 역량(각 25% 균등 평균):</strong>{' '}
                                선택한 전략, 필수 제약 조건 충족, 근거 서술(및 첨부 시안)을 항목별 0~100점으로 채점해 평균을 냅니다.
                              </p>
                            )}
                            <p>
                              <strong className="text-[var(--charcoal)]">통과(PASS) · 인증서 반영:</strong>{' '}
                              핵심 제약과 정량 기준을 충족하면 PASS로 다음 과제가 열리며, 최종 IGNIUM 종합 점수는 완료된 4개 과제의 4대 역량 전체 평균입니다.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Next Action Callout */}
                    <div className="border-t border-[var(--border)] pt-4">
                      <p className="text-[12.5px] text-[var(--muted)]">
                        <strong className="font-semibold text-[var(--charcoal)]">다음 행동:</strong>{' '}
                        {viewedSubmission.review.nextAction}
                      </p>

                      {activeStatus === 'REVISE' && (
                        <button
                          type="button"
                          onClick={() => {
                            setMobilePane('work')
                            window.scrollTo({ top: 0, behavior: 'smooth' })
                          }}
                          className="igno-btn igno-btn--primary mt-3 w-full lg:hidden"
                        >
                          <span>피드백 반영해 과제 수정하기</span>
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
                          <span>
                            {nextTask.timeSlot} {nextTask.shortLabel}로 이동
                          </span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      )}

                      {activeStatus === 'PASS' && !nextTask && allTasksPassed && (
                        <button
                          type="button"
                          onClick={onOpenIgnium}
                          className="igno-btn igno-btn--primary mt-3 w-full"
                        >
                          <span>18:00 퇴근 및 IGNIUM 발급</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Empty State Before First Submission */}
                {!isReviewLoading && !reviewError && !viewedSubmission && (
                  <div className="space-y-4 py-2">
                    <StatusChip status="PENDING" label="제출 대기 중" />
                    <p className="text-[13.5px] leading-relaxed text-[var(--graphite)]">
                      왼쪽 중앙에서 <strong className="font-semibold text-[var(--charcoal)]">STEP ①~③</strong>을 순서대로 작성해 제출하면{' '}
                      <strong className="font-semibold text-[var(--charcoal)]">
                        {track.leadName} {track.leadTitle}
                      </strong>
                      가{' '}
                      {isSales
                        ? '정량 자동 채점과 실무 보고 기준으로 '
                        : '실제 현업 디자인 기준으로 '}
                      <span className="font-medium text-[var(--pass)]">PASS</span> 또는{' '}
                      <span className="font-medium text-[var(--revise)]">REVISE</span> 판정을 내려드립니다.
                    </p>

                    {isSales && (
                      <div className="border border-[var(--border)] bg-[var(--sand)]/55 p-3 text-[12px] leading-relaxed text-[var(--graphite)]">
                        <div className="mb-1.5 font-semibold text-[var(--charcoal)]">
                          정량 자동 채점 카운트 방식
                        </div>
                        <ul className="space-y-1 text-[11.5px]">
                          <li>
                            • <strong>선별 정확도:</strong>{' '}
                            <code className="bg-[var(--ivory)] px-1">정답 적중 수 ÷ max(선택 수, 정답 수) × 100</code>{' '}
                            (예: 3개 중 2개 적중·1개 오답 = 67%)
                          </li>
                          <li>
                            • <strong>수익성 기준:</strong> B2B 마진율{' '}
                            <span className="tabular-nums font-semibold">25.0% 이상</span> / 유통 순 ROI{' '}
                            <span className="tabular-nums font-semibold">+52.0% (±2%p)</span>
                          </li>
                        </ul>
                      </div>
                    )}

                    <div className="border-t border-[var(--border)] pt-4">
                      <div className="igno-overline mb-2.5">AI 4대 역량 채점 기준 (각 100점 · 균등 평균)</div>
                      <ul className="space-y-2 text-[12.5px] text-[var(--muted)]">
                        {isSales ? (
                          <>
                            <li>01 · 명단·실적표 정리(25%) — 오류·빈칸·중복 식별 및 선별 정확도</li>
                            <li>02 · 수익성 지키기(25%) — 목표 이익률(25%) · 행사 수익률(+52%) 준수</li>
                            <li>03 · 협상 논리(25%) — 돌발 할인·클레임 대안 조건 설득력</li>
                            <li>04 · 실무 보고(25%) — 고객·팀장 설득 글쓰기 및 필수 조건 반영</li>
                          </>
                        ) : (
                          <>
                            <li>01 · 문제 파악(25%) — 핵심 원인과 현실 제약 조건 파악</li>
                            <li>02 · 화면·시각 완성도(25%) — 글자 크기·대비·여백의 일관성</li>
                            <li>03 · 판단 논리(25%) — 대안 선택의 이유와 설득력</li>
                            <li>04 · 협업 전달력(25%) — 개발팀·인쇄소가 바로 일할 수 있는 정리</li>
                          </>
                        )}
                      </ul>
                      <p className="mt-3 border-t border-[var(--border)] pt-2.5 text-[11.5px] leading-relaxed text-[var(--muted)]">
                        <strong className="text-[var(--charcoal)]">통과 기준:</strong> 필수 제약과 정량 기준을 만족하고 근거가 구체적이면{' '}
                        <span className="font-semibold text-[var(--pass)]">PASS</span>, 보완이 필요하면{' '}
                        <span className="font-semibold text-[var(--revise)]">REVISE</span>(횟수 제한 없이 재제출 가능)로 안내됩니다.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* TAB 2: REAL-TIME CLARIFICATION CHAT */
              <div className="flex h-[62dvh] min-h-[380px] max-h-[560px] flex-col lg:h-[560px]">
                <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
                  <div className="border-l-2 border-[var(--border)] pl-3 text-[12.5px] text-[var(--muted)]">
                    브리프에서 모호한 제약조건, 협업 부서(PM·개발·인쇄소) 맥락이 있다면 제출 전에 바로 물어보세요.
                    모든 질의 기록은 적극적 실무 커뮤니케이션 로그로 남습니다.
                  </div>

                  {/* Quick Workplace Questions */}
                  {chats.length === 0 && (
                    <div className="space-y-2 pt-2">
                      <div className="igno-overline">자주 묻는 실무 확인 질문</div>
                      {activeTask.quickQuestions.map((q) => (
                        <button
                          key={q}
                          type="button"
                          disabled={isChatLoading}
                          onClick={() => onSendChat(activeTask.id, q)}
                          className="block w-full border border-[var(--border)] bg-[var(--ivory)] px-3.5 py-2.5 text-left text-[12.5px] text-[var(--graphite)] transition-colors hover:border-[var(--charcoal)] hover:bg-[var(--sand)]"
                        >
                          “{q}”
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Chat Thread */}
                  {chats.map((msg: ChatMessage) => (
                    <div
                      key={msg.id}
                      className={`p-3.5 text-[13px] leading-relaxed ${
                        msg.role === 'candidate'
                          ? 'ml-6 border border-[var(--charcoal)] bg-[var(--charcoal)] text-[var(--ivory)]'
                          : 'mr-4 border border-[var(--border)] bg-[var(--sand)] text-[var(--charcoal)]'
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between text-[10.5px] opacity-70">
                        <span>
                          {msg.role === 'candidate' ? `${session.candidateName} 사원` : `${track.leadName} ${track.leadTitle}`}
                        </span>
                        <span className="tabular-nums">{msg.virtualTime}</span>
                      </div>
                      <p>{msg.content}</p>
                      {msg.taggedHint && (
                        <div className="mt-2 border-t border-[var(--border)] pt-1.5 text-[11.5px] font-medium text-[var(--muted)]">
                          핵심 메모: {msg.taggedHint}
                        </div>
                      )}
                    </div>
                  ))}

                  {isChatLoading && (
                    <div className="mr-4 border border-[var(--border)] bg-[var(--sand)] p-3.5 text-[12.5px] text-[var(--muted)]">
                      {track.leadName} {track.leadTitle}가 답변을 작성 중입니다...
                    </div>
                  )}

                  {chatError && (
                    <div className="border border-[var(--revise-border)] bg-[var(--revise-bg)] p-3 text-[12.5px] text-[var(--revise)]">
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
                      placeholder="팀장에게 제약조건이나 맥락을 질문하세요..."
                      className="igno-input h-10 text-[13px]"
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

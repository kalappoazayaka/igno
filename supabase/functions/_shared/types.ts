export type TrackId =
  | 'uiux'
  | 'brand'
  | 'content'
  | 'sales-b2b'
  | 'sales-retail'
  | 'admin-finance'
  | 'admin-fpa'
  | 'admin-hr'
  | 'admin-ga'
  | 'mkt-performance'
  | 'mkt-brand'
  | 'mkt-crm'
  | 'mkt-agency'

/** design: 디자인 · sales: 영업·영업관리 · admin: 경영·사무 · marketing: 마케팅·광고 */
export type TrackCategory = 'design' | 'sales' | 'admin' | 'marketing'

export type TaskStatus = 'LOCKED' | 'PENDING' | 'REVISE' | 'PASS' | 'SKIPPED'

/**
 * How strict the pass line is. Only what counts as a pass changes with it; the four
 * competency scores are always worked out the same way, so certificates stay comparable.
 */
export type DifficultyMode = 'easy' | 'normal' | 'hard'

export type AppView = 'onboarding' | 'experience' | 'exam' | 'workspace' | 'logs' | 'ignium'

export type CompetencyLevel = 1 | 2 | 3 | 4

export interface EntranceExamQuestion {
  id: string
  skillTag: string
  prompt: string
  choices: string[]
  correctIndex: number
  explanation: string
}

export interface EntranceExamAnswerRecord {
  questionId: string
  selectedIndex: number
  isCorrect: boolean
}

export interface EntranceExamResult {
  trackId: TrackId
  score: number
  correctCount: number
  totalCount: number
  maxStreak: number
  assignedLevel: CompetencyLevel
  earnedXp: number
  skipped?: boolean
  completedAt: string
  answers: EntranceExamAnswerRecord[]
}

export interface GamificationBadge {
  id: string
  label: string
  detail: string
  unlockedAt: string
}

export interface GamificationState {
  startingLevel: CompetencyLevel
  currentLevel: CompetencyLevel
  xp: number
  badges: GamificationBadge[]
  lastXpGain?: {
    amount: number
    reason: string
    leveledUp?: boolean
    timestamp: string
  }
}

export interface DecisionOption {
  id: string
  code: string
  title: string
  tradeoff: string
  detail: string
}

export interface BriefMetric {
  label: string
  value: string
  note?: string
  status?: 'normal' | 'warning' | 'critical'
}

export interface InboxEmailItem {
  id: string
  tag: string
  senderName: string
  senderRole: string
  senderEmail: string
  time: string
  subject: string
  bodyParagraphs: string[]
}

/**
 * A raw ledger the candidate checks row by row (경영·사무: 3-Way Match, 법인카드, 입퇴사 서류…).
 * It shows the data only, never which rows are wrong: finding them is the task.
 */
export interface AuditTable {
  fileName: string
  /** Column headers; the first column holds the row id. */
  columns: string[]
  rows: Array<{ id: string; cells: string[] }>
  /** Columns shown right-aligned as figures (by index). */
  numericColumns?: number[]
  /** One line under the table: units, the date the ledger was pulled. */
  note?: string
}

/** One figure the candidate works out and types in (가산세, 일할계산, 차이 금액…). */
export interface NumericInputConfig {
  label: string
  unit: string
  expected: number
  /** How far the answer may be from the expected figure: 0 for 1원 단위 amounts. */
  tolerance: number
  /** The formula, shown under the input and on the result card. */
  formula: string
  placeholder?: string
  step?: number
}

export interface SalesTaskConfig {
  inboxEmails?: InboxEmailItem[]
  sandboxType?: 'crm-leads' | 'retail-accounts' | 'audit'
  calculatorType?: 'margin' | 'promo-roi'
  inputMode?: 'select-targets' | 'quote-margin' | 'promo-roi' | 'negotiation-report' | 'numeric'
  /** sandboxType 'audit': the ledger to check; with 'select-targets' its rows are the choices. */
  auditTable?: AuditTable
  /** inputMode 'numeric': the figure to work out. */
  numericInput?: NumericInputConfig
  targetLabel?: string
  groundTruthTargetIds?: string[]
  defaultQuotePrice?: number
  defaultCost?: number
  targetMarginPct?: number
  expectedNetRoiPct?: number
  roiTolerancePct?: number
}

export interface TaskScenario {
  id: string
  order: number
  timeSlot: string
  shortLabel: string
  channel: 'EMAIL' | 'SLACK' | 'URGENT_ALERT' | 'APPROVAL'
  senderName: string
  senderRole: string
  senderEmail: string
  subject: string
  summary: string
  briefParagraphs: string[]
  referenceTitle: string
  referenceCaption: string
  referenceImage: string
  metricsTitle: string
  metrics: BriefMetric[]
  constraints: string[]
  decisionPrompt: string
  decisionMultiSelect?: boolean
  options: DecisionOption[]
  rationalePrompt: string
  rationalePlaceholder: string
  deliverablePrompt: string
  deliverablePlaceholder: string
  quickQuestions: string[]
  isTwist?: boolean
  twistBannerTitle?: string
  twistBannerBody?: string
  salesConfig?: SalesTaskConfig
  /** Set by taskForDifficulty (taskDifficulty.ts): how the chosen difficulty changed this task. */
  difficultyGuide?: TaskDifficultyGuide
}

/** What 쉬움 or 어려움 did to a task; normal tasks carry none. */
export interface TaskDifficultyGuide {
  mode: 'easy' | 'hard'
  /** 쉬움: the order to work the task in, shown above the answer. */
  steps?: string[]
  /** 쉬움: the trap option taken out of the choices. */
  removedOptionId?: string
  /** 어려움: the condition added to the task's constraints (graded like the others). */
  extraConstraint?: string
}

export interface CompetencyLabels {
  problemDefinition: string
  visualCraft: string
  designRationale: string
  communication: string
}

export interface DesignerTrack {
  id: TrackId
  category?: TrackCategory
  code: string
  title: string
  englishTitle: string
  company: string
  teamName: string
  leadName: string
  leadTitle: string
  leadEmail: string
  leadAvatar: string
  heroImage: string
  summary: string
  focusAreas: string[]
  pipelineSteps?: string[]
  competencyLabels?: CompetencyLabels
  tasks: TaskScenario[]
}

export type WorkstationTrack = DesignerTrack

export interface AttachedImage {
  dataUrl: string
  base64: string
  mimeType: string
  fileName: string
  width: number
  height: number
  sizeKb: number
}

export interface CompetencyScores {
  problemDefinition: number
  visualCraft: number
  designRationale: number
  communication: number
}

export interface LeadReview {
  verdict: 'PASS' | 'REVISE'
  headline: string
  summary: string
  strengths: string[]
  improvements: string[]
  visualCritique: string
  nextAction: string
  scores: CompetencyScores
  modelUsed: string
  reviewedAt: string
}

export interface SalesQuantitativeEval {
  targetAccuracyPct?: number
  selectedTargetIds?: string[]
  groundTruthTargetIds?: string[]
  targetHits?: string[]
  targetMissed?: string[]
  targetFalsePositives?: string[]
  targetDenominator?: number
  calculatedMarginPct?: number
  marginPassed?: boolean
  proposedPrice?: number
  discountRate?: number
  submittedRoiPct?: number
  expectedRoiPct?: number
  roiPassed?: boolean
  /** inputMode 'numeric': what was typed, what is right and whether it is within tolerance. */
  numericValue?: number
  expectedValue?: number
  numericUnit?: string
  numericPassed?: boolean
  formulaNote?: string
  summaryLine: string
}

export interface TaskSubmission {
  id: string
  taskId: string
  attempt: number
  /** The pass line this attempt was graded against (absent on older records: 'normal'). */
  difficulty?: DifficultyMode
  submittedAt: string
  virtualTime: string
  selectedOptionIds: string[]
  checkedConstraints: string[]
  rationale: string
  deliverableNotes: string
  attachedImage?: AttachedImage | null
  salesEval?: SalesQuantitativeEval
  review: LeadReview
}

export interface ChatMessage {
  id: string
  taskId: string
  role: 'candidate' | 'lead'
  content: string
  taggedHint?: string
  timestamp: string
  virtualTime: string
}

export interface ProcessLogEntry {
  id: string
  timestamp: string
  virtualTime: string
  stageLabel: string
  category: 'CLOCK_IN' | 'BRIEF' | 'QUESTION' | 'SUBMIT' | 'REVIEW' | 'TWIST' | 'IGNIUM' | 'SKIP' | 'SETTING'
  title: string
  detail: string
  status?: 'PASS' | 'PENDING' | 'REVISE'
  /** 'server': recorded by the server as it happened; 'candidate': a note the candidate wrote. */
  source?: 'server' | 'candidate'
}

export interface InterviewPoint {
  title: string
  starSummary: string
  evidenceTimestamp: string
}

export interface IgniumReport {
  certificateId: string
  issuedAt: string
  overallGrade: 'S' | 'A+' | 'A' | 'B+'
  leadClosingNote: string
  processHighlight: string
  crisisAssessment: string
  interviewTalkingPoints: InterviewPoint[]
  growthRecommendations: string[]
  twistTimeLabel?: string
  /** The pass line the workday ended on (absent on older certificates: 'normal'). */
  difficulty?: DifficultyMode
  /** Tasks the candidate moved past without a pass; each counts with the attempt named. */
  skippedTasks?: Array<{ taskId: string; label: string; basedOnAttempt: number }>
  modelUsed: string
}

/** What the lead hands over when the candidate moves past a task without a pass. */
export interface SkipAdvice {
  headline: string
  summary: string
  /** What the last attempt still lacked (the checks it failed). */
  missed: string[]
  /** The moves that would have passed: recommended options, constraints, the model answer's gist. */
  modelAnswer: string[]
  /** How to write it next time. */
  coachingTips: string[]
  /** One thing to carry into the next task. */
  nextTip: string
  modelUsed: string
}

export interface TaskSkip {
  taskId: string
  skippedAt: string
  virtualTime: string
  /** The attempt whose grading counts for this task on the certificate. */
  basedOnAttempt: number
  scores: CompetencyScores
  advice: SkipAdvice
}

export interface TaskDraft {
  selectedOptionIds: string[]
  checkedConstraints: string[]
  rationale: string
  deliverableNotes: string
  attachedImage: AttachedImage | null
  selectedTargetIds?: string[]
  proposedPrice?: number | null
  discountRate?: number | null
  submittedRoiPct?: number | null
  numericValue?: number | null
}

/**
 * The page's view of a workday: the server's recorded state (WorkdayState) plus what only the
 * page keeps (drafts, the open task).
 */
export interface SimulationSession {
  /** The server's record of this workday (ws_sessions.id). */
  serverSessionId: string
  /** Whose sign-in the record belongs to: the account, or this browser's guest sign-in. */
  owner: 'account' | 'guest'
  candidateName: string
  trackId: TrackId
  startedAt: string
  virtualMinutesFromNine: number
  activeTaskId: string
  twistTriggerAfterStep: 1 | 2 | 3
  twistTimeMinutes: number
  twistUnlocked: boolean
  twistAcknowledged: boolean
  drafts: Record<string, TaskDraft>
  /** The pass line now in force (absent on copies saved by older versions). */
  difficulty?: DifficultyMode
  /** Tasks moved past without a pass, by task id. */
  skips?: Record<string, TaskSkip>
  submissions: Record<string, TaskSubmission[]>
  chatByTask: Record<string, ChatMessage[]>
  logs: ProcessLogEntry[]
  igniumReport: IgniumReport | null
  examResult?: EntranceExamResult | null
  gamification?: GamificationState
}

/* ---------- Workday API (igno-workday Edge Function) ----------
 * The server keeps the workday: the page sends what the candidate did and gets back the whole
 * recorded state, which it shows as it is.
 */

export interface WorkdayTwist {
  afterStep: 1 | 2 | 3
  minute: number
  unlocked: boolean
  acknowledged: boolean
}

export interface WorkdayState {
  sessionId: string
  trackId: TrackId
  candidateName: string
  status: 'active' | 'completed'
  startedAt: string
  exam: EntranceExamResult
  twist: WorkdayTwist
  virtualMinute: number
  difficulty: DifficultyMode
  events: ProcessLogEntry[]
  submissions: Record<string, TaskSubmission[]>
  skips: Record<string, TaskSkip>
  chat: Record<string, ChatMessage[]>
  gamification: GamificationState
  certificate: IgniumReport | null
}

export interface WorkdaySubmitAnswer {
  selectedOptionIds: string[]
  rationale: string
  deliverableNotes: string
  sales?: {
    selectedTargetIds?: string[]
    proposedPrice?: number | null
    discountRate?: number | null
    submittedRoiPct?: number | null
    numericValue?: number | null
  }
  image?: { base64: string; mimeType: string; fileName: string; width: number; height: number } | null
}

/** What GET /certificate?code= shows anyone holding the code. */
export interface CertificateLookup {
  valid: true
  code: string
  candidateName: string
  trackId: TrackId
  trackTitle: string
  company: string
  overallGrade: IgniumReport['overallGrade']
  averageScores: CompetencyScores
  issuedAt: string
  leadClosingNote: string
  tasksPassed: number
  /** Tasks moved past without a pass (absent from older servers). */
  tasksSkipped?: number
  difficulty?: DifficultyMode
  revisions: number
  questions: number
}

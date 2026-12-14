import type {
  CompetencyLevel,
  CompetencyScores,
  DifficultyMode,
  EntranceExamResult,
  GamificationBadge,
  GamificationState,
  IgniumReport,
  SalesQuantitativeEval,
  TaskScenario,
  TrackCategory,
} from './types.ts'
import {
  computeLevelFromXp,
  getLevelDifficultyConfig,
  getLevelProfile,
  getPassRules,
  getTaskLevelChallenge,
} from './levels.ts'
import { calculateMarginPct, gradeTargetSelection } from './salesData.ts'
import { createInitialGamification } from './entranceExam.ts'
import { NUMERIC_KEYS, ROI_KEYS, TARGET_KEYS, optionQuality } from './answerKeys.server.ts'

// The option ratings live with the other answer keys; re-exported for the tests and prompts
export { OPTION_QUALITY, optionQuality, type OptionQuality } from './answerKeys.server.ts'

/*
 * Grading: numbers by code, words by AI.
 *
 * The verdict (PASS / REVISE), the four competency scores and the sales figures are all
 * decided here, by fixed rules over what the candidate submitted. The AI only writes the
 * feedback text around a verdict it cannot change. SERVER ONLY: this file reads the answer
 * keys (answerKeys.server.ts), so the page never imports it (vite.config.ts refuses).
 */

/* ---------- What a submission carries ---------- */

export interface SalesInput {
  selectedTargetIds?: string[]
  proposedPrice?: number | null
  discountRate?: number | null
  submittedRoiPct?: number | null
  /** inputMode 'numeric': the figure the candidate worked out. */
  numericValue?: number | null
}

export interface SubmissionAnswer {
  selectedOptionIds: string[]
  rationale: string
  deliverableNotes: string
  hasImage: boolean
  sales?: SalesInput
}

/** One check the rules ran, for the feedback writer and the candidate. */
export interface GradingCheck {
  code: string
  passed: boolean
  /** What the candidate should know, in Korean. */
  message: string
  /** Shown to the candidate but not needed to pass (e.g. the level mission in easy mode). */
  optional?: boolean
}

export interface GradingResult {
  verdict: 'PASS' | 'REVISE'
  scores: CompetencyScores
  checks: GradingCheck[]
  salesEval?: SalesQuantitativeEval
  /** The constraints the answer covered and missed, for the feedback writer. */
  coveredConstraints: string[]
  missedConstraints: string[]
  level: CompetencyLevel
  /** The pass line the verdict was decided against (absent on older records: 'normal'). */
  difficulty?: DifficultyMode
}

/* ---------- Keyword coverage ----------
 * A requirement (a constraint or a level mission) counts as addressed when enough of its key
 * terms appear in the answer. Terms are the requirement's words with Korean particles and verb
 * endings stripped, so "법적 문구를 먼저 확인할 것" asks for 법적, 문구, 확인.
 */

const PARTICLE_ENDINGS = [
  '으로', '에서', '에게', '까지', '부터', '처럼', '보다', '이나', '이며', '이고', '마다',
  '은', '는', '이', '가', '을', '를', '의', '에', '로', '와', '과', '도', '만', '랑',
]
const VERB_ENDINGS = [
  '하세요', '으세요', '세요', '하지', '하고', '하기', '하여', '해서', '하며', '하는', '되는', '하면', '할', '한', '된', '해',
]
const STOP_TERMS = new Set([
  '것', '및', '각', '등', '모두', '먼저', '말고', '않고', '위해', '위한', '대한', '있는', '없는', '함께', '바로',
  '적을', '적고', '적어', '적으', '작성', '제시', '담으', '남기', '지킬', '지키', '나누', '갖추', '완결', '완성',
  '기준', '이상', '이내', '이하', '추가', '미션', '사항', '경우', '그대로', '정리', '확정', '대로',
  '남길', '적는', '넘어갈', '안에서', '모든', '여부', '실제', '명시', '통과',
  'lv', 'lv.3', 'lv.4',
])

function stripEnding(token: string): string {
  let t = token
  for (const end of VERB_ENDINGS) {
    if (t.length - end.length >= 2 && t.endsWith(end)) {
      t = t.slice(0, -end.length)
      break
    }
  }
  for (const end of PARTICLE_ENDINGS) {
    if (t.length - end.length >= 2 && t.endsWith(end)) {
      t = t.slice(0, -end.length)
      break
    }
  }
  return t
}

/** The key terms of a requirement sentence. */
export function keyTerms(text: string): string[] {
  const tokens = text
    .toLowerCase()
    .replace(/(\d),(?=\d{3})/g, '$1') // 6,500만 → 6500만
    .replace(/[`'"“”‘’()[\]{}<>]/g, ' ')
    .split(/[\s·,/|~→=+!?;_]+/)
    .map((t) => t.replace(/^[.:\-_]+|[.:\-_]+$/g, ''))
    .filter(Boolean)
  const terms = new Set<string>()
  for (const raw of tokens) {
    const term = /[가-힣]/.test(raw) ? stripEnding(raw) : raw
    if (term.length < 2 || STOP_TERMS.has(term) || PARTICLE_ENDINGS.includes(term)) continue
    if (/^\d+$/.test(term) && term.length < 2) continue
    terms.add(term)
  }
  return [...terms]
}

function normalise(text: string): string {
  return text.toLowerCase().replace(/(\d),(?=\d{3})/g, '$1').replace(/\s+/g, '')
}

/** Share of a requirement's key terms found in the answer (1 when it has none). */
export function coverage(requirement: string, answer: string, normalised = false): number {
  const terms = keyTerms(requirement)
  if (terms.length === 0) return 1
  const hay = normalised ? answer : normalise(answer)
  const hits = terms.filter((t) => hay.includes(normalise(t))).length
  return hits / terms.length
}

/** Copied runs this long (spaces ignored) do not count as the candidate's own words. */
const COPY_WINDOW = 18

/**
 * The answer with every run copied word for word from the task's own text blanked out, and
 * how much of it is left. Pasting the constraints back must not tick them off.
 */
export function ownWords(answer: string, sources: string[]): { text: string; share: number } {
  const hay = normalise(answer)
  if (!hay) return { text: '', share: 1 }
  const mask = new Array<boolean>(hay.length).fill(false)
  for (const source of sources) {
    const src = normalise(source)
    for (let i = 0; i + COPY_WINDOW <= src.length; i += 1) {
      const window = src.slice(i, i + COPY_WINDOW)
      let at = hay.indexOf(window)
      while (at !== -1) {
        for (let k = at; k < at + COPY_WINDOW; k += 1) mask[k] = true
        at = hay.indexOf(window, at + 1)
      }
    }
  }
  const kept = [...hay].map((ch, i) => (mask[i] ? ' ' : ch)).join('')
  const share = mask.filter((m) => !m).length / hay.length
  return { text: kept, share }
}

/** A constraint counts as addressed at a third of its key terms. */
const CONSTRAINT_HIT = 0.34
/** A level mission counts as addressed at three in ten of its key terms. */
const CHALLENGE_HIT = 0.3

/* How many constraints, how long a rationale and how accurate a screening must be to pass come
 * from getPassRules (levels.ts), by level and difficulty, so the page shows the same lines. */

/* ---------- Sales figures, from the raw inputs ---------- */

/** quote-margin: the list price a quote is cut from when the task names none (8,000만 원). */
export const DEFAULT_LIST_PRICE = 80_000_000

/**
 * Where a quote may lie: above the cost (below it the deal loses money and the margin formula
 * stops meaning anything) and at most the list price (a quote is a discount from it).
 */
export function quoteRange(task: Pick<TaskScenario, 'salesConfig'>): { min: number; max: number } {
  const cfg = task.salesConfig
  return { min: cfg?.defaultCost ?? 52_000_000, max: cfg?.listPrice ?? DEFAULT_LIST_PRICE }
}

export function computeSalesEval(
  task: TaskScenario,
  level: CompetencyLevel,
  input: SalesInput = {},
  mode: DifficultyMode = 'normal',
): SalesQuantitativeEval | undefined {
  const cfg = task.salesConfig
  if (!cfg) return undefined
  const levelProfile = getLevelProfile(level)
  const rules = getPassRules(level, mode)

  const truth = TARGET_KEYS[task.id]
  if (cfg.inputMode === 'select-targets' && truth) {
    const selectedIds = (input.selectedTargetIds ?? []).filter((id) => typeof id === 'string').slice(0, 50)
    const graded = gradeTargetSelection(selectedIds, truth)
    return {
      targetAccuracyPct: graded.accuracyPct,
      selectedTargetIds: selectedIds,
      targetHitCount: graded.hits.length,
      targetMissedCount: graded.missed.length,
      targetFalsePositiveCount: graded.falsePositives.length,
      groundTruthTargetIds: truth,
      targetHits: graded.hits,
      targetMissed: graded.missed,
      targetFalsePositives: graded.falsePositives,
      targetDenominator: graded.denominator,
      formulaNote: `맞힌 수(${graded.hits.length}) ÷ max(선택 ${selectedIds.length}개, 찾아야 할 ${truth.length}개) × 100 = ${graded.accuracyPct}%`,
      summaryLine: `선별 정확도 ${graded.accuracyPct}% (적중 ${graded.hits.length}/${graded.denominator} · 누락 ${graded.missed.length}건 · 오답 선택 ${graded.falsePositives.length}건)`,
    }
  }

  if (cfg.inputMode === 'quote-margin') {
    const cost = cfg.defaultCost ?? 52_000_000
    const list = cfg.listPrice ?? DEFAULT_LIST_PRICE
    const targetMargin = Math.max(cfg.targetMarginPct ?? 25, rules.b2bTargetMarginPct)
    // The server's readAnswer has already refused a price outside the cost..list range
    const rawPrice = Math.round(Number(input.proposedPrice))
    const price = Number.isFinite(rawPrice) && rawPrice > 0 ? rawPrice : (cfg.defaultQuotePrice ?? 76_000_000)
    // The discount follows from the price: a figure typed beside it is not taken
    const discount = Number((((list - price) / list) * 100).toFixed(1))
    const marginPct = Number(calculateMarginPct(price, cost).toFixed(1))
    const marginPassed = marginPct >= targetMargin
    return {
      calculatedMarginPct: marginPct,
      marginPassed,
      proposedPrice: price,
      discountRate: discount,
      formulaNote: `(제안가 ${(price / 10_000).toLocaleString()}만 - 원가 ${(cost / 10_000).toLocaleString()}만) ÷ 제안가 × 100 = ${marginPct.toFixed(1)}% (${levelProfile.code} 기준 ≥ ${targetMargin}%)`,
      summaryLine: `제안가 ${(price / 10_000).toLocaleString()}만 원 (할인 ${discount}%) · 마진율 ${marginPct.toFixed(1)}% [${marginPassed ? `${targetMargin}% 기준 PASS` : `${targetMargin}% 미달 FAIL`}]`,
    }
  }

  const expectedRoi = ROI_KEYS[task.id]
  if (cfg.inputMode === 'promo-roi' && expectedRoi !== undefined) {
    // Easy mode widens the window past the brief's own; the other modes stay inside it
    const tol =
      rules.mode === 'easy' ? rules.retailRoiTolerancePct : Math.min(cfg.roiTolerancePct ?? 2.0, rules.retailRoiTolerancePct)
    const raw = Number(input.submittedRoiPct)
    const submittedRoi = Number((Number.isFinite(raw) ? raw : 0).toFixed(1))
    const roiPassed = Math.abs(submittedRoi - expectedRoi) <= tol
    const shown = submittedRoi >= 0 ? `+${submittedRoi.toFixed(1)}` : submittedRoi.toFixed(1)
    return {
      submittedRoiPct: submittedRoi,
      expectedRoiPct: expectedRoi,
      roiPassed,
      // The right figure is named only once it is matched
      formulaNote: `(총 행사 매출 - 총 행사비) ÷ 총 행사비 × 100${roiPassed ? ` = +${expectedRoi.toFixed(1)}%` : ''} (${levelProfile.code} ±${tol}%p 이내 PASS)`,
      summaryLine: `제출 순 판촉 ROI ${shown}% (±${tol}%p 허용) [${roiPassed ? '정답 범위 PASS' : '정답 범위 밖 FAIL · 대상 거래처와 계산을 다시 확인하세요'}]`,
    }
  }

  const expected = NUMERIC_KEYS[task.id]
  if (cfg.inputMode === 'numeric' && cfg.numericInput && expected !== undefined) {
    // The figure is a business fact (가산세, 일할계산, 1원 대사): the same line in every mode
    const { tolerance, unit, formula } = cfg.numericInput
    const raw = Number(input.numericValue)
    const value = Number.isFinite(raw) ? raw : null
    const passed = value !== null && Math.abs(value - expected) <= tolerance + 1e-9
    const show = (n: number) => `${n.toLocaleString('ko-KR')}${unit}`
    return {
      ...(value !== null ? { numericValue: value } : {}),
      expectedValue: expected,
      numericUnit: unit,
      numericPassed: passed,
      // The right figure is shown only once it is matched: a resubmission has to be worked out again
      formulaNote: `${formula}${passed ? ` = ${show(expected)}` : ''}${tolerance ? ` (±${tolerance.toLocaleString('ko-KR')}${unit} 허용)` : ' (1원·소수점까지 오차 없이)'}`,
      summaryLine:
        value === null
          ? `${cfg.numericInput.label}: 입력 없음 [FAIL]`
          : `${cfg.numericInput.label} ${show(value)} [${passed ? '정답 일치 PASS' : '정답과 다름 FAIL · 계산을 다시 확인하세요'}]`,
    }
  }

  return undefined
}

/**
 * What a candidate may see of the figures before the task is closed: the counts and pass
 * marks, never the rows to pick or the figure to reach. Every grading the server stores or
 * returns for a REVISE goes through this (owners can read their own rows).
 */
export function redactSalesEval(e: SalesQuantitativeEval): SalesQuantitativeEval {
  const {
    groundTruthTargetIds: _truth,
    targetHits: _hits,
    targetMissed: _missed,
    targetFalsePositives: _wrong,
    expectedRoiPct: _roi,
    expectedValue: _value,
    ...rest
  } = e
  return rest
}

/* ---------- The grader ---------- */

/** Specs and handoff vocabulary a deliverable note is expected to carry. */
const SPEC_PATTERN =
  /\d+\s?(px|mm|pt|dp|%|만\s?원|원)|cmyk|rgb|webp|jpe?g|png|svg|pdf|v\d+(\.\d+)+|\d{8}_|도련|윤곽선|안전\s?(여백|영역)|네이밍|archive|ready for dev|dev mode|토큰|kpt|eod|roi|마진/gi

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

function scoreOf(n: number): number {
  return Math.round(clamp(n, 40, 98))
}

function structureScore(text: string): number {
  let s = 0
  if (/\d/.test(text)) s += 0.4
  const sentences = text.split(/[.!?。\n]+/).filter((x) => x.trim().length >= 6)
  if (sentences.length >= 2) s += 0.3
  if (/(^|\n)\s*([-•*]|\d+[.)]|[①②③④⑤])|\[[^\]]+\]/.test(text)) s += 0.3
  return s
}

export interface GradeContext {
  task: TaskScenario
  category: TrackCategory
  level: CompetencyLevel
  attempt: number
  /** Questions the candidate asked the lead about this task (from the server's log). */
  questionsOnTask: number
  /** The improvements the previous review asked for, when this is a resubmission. */
  previousImprovements?: string[]
  /** The LV.1/2 tip the page showed for this task (copying it does not count either). */
  hint?: string | null
  /** Where the pass line sits; the scores do not depend on it. Default 'normal'. */
  mode?: DifficultyMode
}

export function gradeSubmission(answer: SubmissionAnswer, ctx: GradeContext): GradingResult {
  const { task, category, level, attempt, questionsOnTask, previousImprovements } = ctx
  const rules = getPassRules(level, ctx.mode)
  // Scores always measure against the level's own line, whatever the difficulty
  const scoreLength = getLevelDifficultyConfig(level).minRationaleLength
  const rationale = (answer.rationale ?? '').trim()
  const notes = (answer.deliverableNotes ?? '').trim()
  const challenge = getTaskLevelChallenge(task.id, level)
  // Only the candidate's own words count: text pasted from the brief is blanked out
  const taskText = [
    ...task.constraints,
    task.summary,
    ...task.briefParagraphs,
    task.rationalePrompt,
    task.rationalePlaceholder,
    task.deliverablePrompt,
    task.deliverablePlaceholder,
    ...(task.quickQuestions ?? []),
    ...task.options.flatMap((o) => [o.title, o.detail, o.tradeoff]),
    ...(challenge ? [challenge] : []),
    ...(ctx.hint ? [ctx.hint] : []),
  ]
  const own = ownWords(`${rationale}\n${notes}`, taskText)
  const text = own.text
  const ownRationale = ownWords(rationale, taskText)
  const checks: GradingCheck[] = []

  // 1. Length the level asks for, in the candidate's own words
  const minLen = rules.minRationaleLength
  const ownLength = Math.round(rationale.length * ownRationale.share)
  const longEnough = ownLength >= minLen
  checks.push({
    code: 'rationale-length',
    passed: longEnough,
    message: longEnough
      ? `판단 근거 ${rationale.length}자 (기준 ${minLen}자 이상)`
      : ownLength < rationale.length - 5
        ? `브리프 문장을 그대로 옮긴 부분을 빼면 판단 근거가 ${ownLength}자예요. 자기 말로 ${minLen}자 이상 써 주세요.`
        : `판단 근거가 ${rationale.length}자예요. ${getLevelProfile(level).code} 기준은 ${minLen}자 이상이에요.`,
  })

  // 2. Decision options
  const validIds = new Set(task.options.map((o) => o.id))
  const selected = [...new Set(answer.selectedOptionIds.filter((id) => validIds.has(id)))]
  const qualities = selected.map(optionQuality)
  const bestTotal = task.options.filter((o) => optionQuality(o.id) === 'best').length || 1
  const pickedAvoid = selected.filter((id) => optionQuality(id) === 'avoid')
  let optionScore = 0
  if (pickedAvoid.length === 0 && selected.length > 0) {
    const best = qualities.filter((q) => q === 'best').length
    const ok = qualities.filter((q) => q === 'ok').length
    optionScore = task.decisionMultiSelect ? Math.min(1, (best + ok * 0.5) / bestTotal) : best ? 1 : ok ? 0.6 : 0
  }
  const decisionOk =
    selected.length > 0 &&
    pickedAvoid.length === 0 &&
    (qualities.includes('best') || (qualities.includes('ok') && rules.acceptOkOption))
  const avoidTitles = task.options.filter((o) => pickedAvoid.includes(o.id)).map((o) => `[${o.code}]`)
  checks.push({
    code: 'decision',
    passed: decisionOk,
    message: decisionOk
      ? '실무 의사결정 선택이 적절해요.'
      : selected.length === 0
        ? '실무 의사결정을 하나 이상 골라야 해요.'
        : pickedAvoid.length
          ? `${avoidTitles.join(', ')} 선택은 현업에서 반려되는 방식이에요. 다른 접근을 골라 주세요.`
          : '고른 방향이 이 단계에서는 충분하지 않아요. 추천안의 근거를 다시 살펴보세요.',
  })

  // 3. Constraints addressed in the writing
  const covered: string[] = []
  const missed: string[] = []
  for (const c of task.constraints) (coverage(c, text, true) >= CONSTRAINT_HIT ? covered : missed).push(c)
  const constraintCov = task.constraints.length ? covered.length / task.constraints.length : 1
  const needed = Math.ceil(task.constraints.length * rules.constraintShare - 1e-9)
  const constraintsOk = covered.length >= needed
  checks.push({
    code: 'constraints',
    passed: constraintsOk,
    message: constraintsOk
      ? `제약 조건 ${task.constraints.length}개 중 ${covered.length}개를 근거에 반영했어요.`
      : `제약 조건 ${task.constraints.length}개 중 ${covered.length}개만 근거에 보여요. 최소 ${needed}개는 다뤄 주세요.`,
  })

  // 4. The LV.3/4 mission
  const challengeCov = challenge ? coverage(challenge, text, true) : 1
  if (challenge) {
    const ok = challengeCov >= CHALLENGE_HIT
    checks.push({
      code: 'level-mission',
      passed: ok,
      message: ok
        ? '레벨 추가 미션을 반영했어요.'
        : rules.missionRequired
          ? `레벨 추가 미션이 빠졌어요: ${challenge}`
          : `(선택) 레벨 추가 미션까지 다루면 점수가 올라가요: ${challenge}`,
      ...(rules.missionRequired ? {} : { optional: true }),
    })
  }

  // 5. Sales figures
  // Data tracks (영업, 경영·사무) carry figures the rules check; design tracks do not
  const salesEval = category !== 'design' ? computeSalesEval(task, level, answer.sales, rules.mode) : undefined
  if (salesEval?.targetAccuracyPct !== undefined) {
    const need = rules.targetAccuracyPct
    const ok = salesEval.targetAccuracyPct >= need
    checks.push({
      code: 'target-accuracy',
      passed: ok,
      message: ok
        ? `선별 정확도 ${salesEval.targetAccuracyPct}% (기준 ${need}%)`
        : `선별 정확도 ${salesEval.targetAccuracyPct}%로 기준 ${need}%에 못 미쳐요.`,
    })
  }
  if (salesEval?.marginPassed !== undefined) {
    checks.push({ code: 'margin', passed: salesEval.marginPassed, message: salesEval.summaryLine })
  }
  if (salesEval?.roiPassed !== undefined) {
    checks.push({ code: 'roi', passed: salesEval.roiPassed, message: salesEval.summaryLine })
  }
  if (salesEval?.numericPassed !== undefined) {
    checks.push({ code: 'numeric', passed: salesEval.numericPassed, message: salesEval.summaryLine })
  }

  // Scores (0-100, kept to 40-98)
  const lengthScore = clamp((ownLength - scoreLength) / (scoreLength * 2), 0, 1)
  const structure = structureScore(rationale)
  const notesScore = clamp(notes.length / 120, 0, 1)
  const specScore = clamp((text.match(SPEC_PATTERN)?.length ?? 0) / 3, 0, 1)
  const asked = questionsOnTask > 0 ? 1 : 0
  const revisionAddressed =
    attempt > 1 && previousImprovements?.length
      ? previousImprovements.some((imp) => coverage(imp, text, true) >= 0.25)
        ? 1
        : 0
      : structure
  const reasoningFit = challenge ? challengeCov : constraintCov

  let problemDefinition = 52 + 26 * optionScore + 18 * constraintCov
  let visualCraft = 55 + 15 * (answer.hasImage ? 1 : 0) + 16 * specScore + 10 * notesScore
  if (category !== 'design') {
    const acc = salesEval?.targetAccuracyPct
    const figurePassed = salesEval?.marginPassed ?? salesEval?.roiPassed ?? salesEval?.numericPassed
    if (acc !== undefined) {
      problemDefinition = 50 + 46 * (acc / 100)
      visualCraft = 55 + 30 * (acc / 100) + 11 * optionScore
    } else if (figurePassed !== undefined) {
      visualCraft = figurePassed ? 88 + 8 * optionScore : 58
    } else {
      visualCraft = 55 + 25 * optionScore + 16 * constraintCov
    }
  }
  const scores: CompetencyScores = {
    problemDefinition: scoreOf(problemDefinition),
    visualCraft: scoreOf(visualCraft),
    designRationale: scoreOf(50 + 20 * lengthScore + 12 * structure + 14 * reasoningFit),
    communication: scoreOf(55 + 14 * notesScore + 12 * asked + 15 * revisionAddressed),
  }

  const verdict = checks.every((c) => c.passed || c.optional) ? 'PASS' : 'REVISE'
  return {
    verdict,
    scores,
    checks,
    // A REVISE keeps only counts and marks: the answer is not handed over for the next attempt
    salesEval: salesEval && verdict === 'REVISE' ? redactSalesEval(salesEval) : salesEval,
    coveredConstraints: covered,
    missedConstraints: missed,
    level,
    difficulty: rules.mode,
  }
}

/* ---------- Certificate grade ---------- */

export function averageScores(list: CompetencyScores[]): CompetencyScores {
  if (list.length === 0) return { problemDefinition: 0, visualCraft: 0, designRationale: 0, communication: 0 }
  const sum = list.reduce(
    (acc, s) => ({
      problemDefinition: acc.problemDefinition + s.problemDefinition,
      visualCraft: acc.visualCraft + s.visualCraft,
      designRationale: acc.designRationale + s.designRationale,
      communication: acc.communication + s.communication,
    }),
    { problemDefinition: 0, visualCraft: 0, designRationale: 0, communication: 0 },
  )
  const n = list.length
  return {
    problemDefinition: Math.round(sum.problemDefinition / n),
    visualCraft: Math.round(sum.visualCraft / n),
    designRationale: Math.round(sum.designRationale / n),
    communication: Math.round(sum.communication / n),
  }
}

export function overallGradeFor(avg: CompetencyScores): IgniumReport['overallGrade'] {
  const mean = (avg.problemDefinition + avg.visualCraft + avg.designRationale + avg.communication) / 4
  if (mean >= 90) return 'S'
  if (mean >= 84) return 'A+'
  if (mean >= 76) return 'A'
  return 'B+'
}

/* ---------- XP, level and badges ----------
 * Replayed from the server's records in time order, so the level a task is graded at is the
 * one the candidate actually reached, whatever the page claims.
 */

export type ProgressStep =
  | { kind: 'question'; at: string }
  | { kind: 'pass'; at: string; taskId: string; attempt: number; isTwist: boolean; salesEval?: SalesQuantitativeEval }

export interface Progress {
  xp: number
  level: CompetencyLevel
  lastGain?: { amount: number; reason: string; leveledUp: boolean; at: string }
}

const XP_PER_QUESTION = 15
const XP_QUESTIONS_COUNTED = 3

export function computeProgress(startingLevel: CompetencyLevel, startingXp: number, steps: ProgressStep[]): Progress {
  let xp = startingXp
  let level = computeLevelFromXp(xp, startingLevel)
  let questions = 0
  const passed = new Set<string>()
  let lastGain: Progress['lastGain']

  for (const step of steps) {
    if (step.kind === 'question') {
      questions += 1
      if (questions > XP_QUESTIONS_COUNTED) continue
      xp += XP_PER_QUESTION
      const next = computeLevelFromXp(xp, startingLevel)
      lastGain = { amount: XP_PER_QUESTION, reason: 'AI 팀장 실무 질문 +15 XP', leveledUp: next > level, at: step.at }
      level = next
      continue
    }
    if (passed.has(step.taskId)) continue
    passed.add(step.taskId)
    let raw = 100
    const reasons = ['과제 승인 +100']
    if (step.attempt === 1) {
      raw += 30
      reasons.push('1차 원샷 통과 +30')
    }
    if (step.isTwist) {
      raw += 50
      reasons.push('돌발 위기 돌파 +50')
    }
    if (step.salesEval?.targetAccuracyPct === 100) {
      raw += 40
      reasons.push('정답 100% +40')
    }
    if (step.salesEval?.marginPassed || step.salesEval?.roiPassed) {
      raw += 30
      reasons.push('수익성 PASS +30')
    }
    if (step.salesEval?.numericPassed) {
      raw += 30
      reasons.push('수치 정합성 PASS +30')
    }
    const gained = Math.round(raw * (1 + getLevelProfile(level).xpBonusRate))
    xp += gained
    const next = computeLevelFromXp(xp, startingLevel)
    lastGain = { amount: gained, reason: reasons.join(' · '), leveledUp: next > level, at: step.at }
    level = next
  }
  return { xp, level, ...(lastGain ? { lastGain } : {}) }
}

/** XP, level and badges as the page shows them, all from the records. */
export function buildGamification(
  exam: EntranceExamResult,
  steps: ProgressStep[],
  allTaskIds: string[],
): GamificationState {
  const start = createInitialGamification(exam)
  const progress = computeProgress(start.startingLevel, start.xp, steps)
  const badges: GamificationBadge[] = [...start.badges]
  const add = (id: string, label: string, detail: string, at: string | undefined) => {
    if (at && !badges.some((b) => b.id === id)) badges.push({ id, label, detail, unlockedAt: at })
  }
  const passes = steps.filter((s): s is Extract<ProgressStep, { kind: 'pass' }> => s.kind === 'pass')
  add('curious-asker', '적극 질문가', 'AI 팀장에게 1:1 질문으로 업무 맥락 확인', steps.find((s) => s.kind === 'question')?.at)
  add('one-shot', '원샷 통과', '수정 요청 없이 1차 제출 즉시 승인', passes.find((p) => p.attempt === 1)?.at)
  add('crisis-solver', '돌발 위기 해결사', '예고 없는 긴급 돌발 상황 대응', passes.find((p) => p.isTwist)?.at)
  add('data-sniper', '데이터 저격수', '오류 데이터에서 골라낼 대상을 100% 정확히 선별', passes.find((p) => p.salesEval?.targetAccuracyPct === 100)?.at)
  add(
    'profit-guardian',
    '수익성 수호자',
    '목표 마진율/순 판촉 ROI 정량 기준 통과',
    passes.find((p) => p.salesEval?.marginPassed || p.salesEval?.roiPassed)?.at,
  )
  add('one-won', '1원 정합성', '가산세·일할계산·대사 금액을 오차 없이 계산', passes.find((p) => p.salesEval?.numericPassed)?.at)
  const passedIds = new Set(passes.map((p) => p.taskId))
  if (allTaskIds.length && allTaskIds.every((id) => passedIds.has(id))) {
    const lastPass = passes.filter((p) => allTaskIds.includes(p.taskId)).at(-1)
    add('first-day-complete', '완벽한 첫 출근', '하루 4단계 실무 과제 전체 승인 완료', lastPass?.at)
  }
  return {
    startingLevel: start.startingLevel,
    currentLevel: progress.level,
    xp: progress.xp,
    badges,
    lastXpGain: progress.lastGain
      ? {
          amount: progress.lastGain.amount,
          reason: progress.lastGain.reason,
          leveledUp: progress.lastGain.leveledUp,
          timestamp: progress.lastGain.at,
        }
      : start.lastXpGain,
  }
}

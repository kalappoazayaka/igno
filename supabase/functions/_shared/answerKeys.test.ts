import { EXAM_KEYS, NUMERIC_KEYS, ROI_KEYS, TARGET_KEYS } from './answerKeys.server.ts'
import { ENTRANCE_EXAMS } from './entranceExam.ts'
import { evaluateEntranceExam, examFeedback } from './exam.server.ts'
import { computeSalesEval, gradeSubmission, quoteRange, redactSalesEval } from './grading.ts'
import { TASK_DIFFICULTY_CONTENT } from './taskDifficulty.ts'
import { DESIGNER_TRACKS, TRACK_LIST } from './scenarios.ts'
import type { TaskScenario, TrackId } from './types.ts'

function assert(cond: unknown, msg = 'assertion failed'): asserts cond {
  if (!cond) throw new Error(msg)
}

const ALL_TASKS: TaskScenario[] = TRACK_LIST.flatMap((t) => t.tasks)
const task = (id: string) => ALL_TASKS.find((t) => t.id === id)!
const categoryOf = (id: string) => TRACK_LIST.find((t) => t.tasks.some((x) => x.id === id))?.category ?? 'design'

/* ---------- Keys cover every task and question ---------- */

Deno.test('every exam question has an answer key in range, and nothing else does', () => {
  const ids = new Set<string>()
  for (const qs of Object.values(ENTRANCE_EXAMS)) {
    for (const q of qs) {
      ids.add(q.id)
      const k = EXAM_KEYS[q.id]
      assert(k && Number.isInteger(k.correctIndex) && k.correctIndex >= 0 && k.correctIndex < q.choices.length, q.id)
      assert(!('correctIndex' in q) && !('explanation' in q), `${q.id}: the answer is in the public question`)
    }
  }
  for (const id of Object.keys(EXAM_KEYS)) assert(ids.has(id), `${id}: key without a question`)
})

Deno.test('the right exam answer is not always in the same place', () => {
  const places = new Map<number, number>()
  for (const k of Object.values(EXAM_KEYS)) places.set(k.correctIndex, (places.get(k.correctIndex) ?? 0) + 1)
  const total = Object.keys(EXAM_KEYS).length
  for (const [place, n] of places) assert(n / total < 0.4, `choice ${place + 1} is right ${n} times out of ${total}`)
})

Deno.test('every figure task and pick task has its key, and no public config carries one', () => {
  for (const t of ALL_TASKS) {
    const cfg = t.salesConfig
    if (!cfg) continue
    const raw = cfg as unknown as Record<string, unknown>
    assert(!('groundTruthTargetIds' in raw) && !('expectedNetRoiPct' in raw), `${t.id}: answer in the public config`)
    if (cfg.numericInput) assert(!('expected' in (cfg.numericInput as object)), `${t.id}: expected figure is public`)
    if (cfg.inputMode === 'numeric') assert(NUMERIC_KEYS[t.id] !== undefined, `${t.id}: no figure key`)
    if (cfg.inputMode === 'promo-roi') assert(ROI_KEYS[t.id] !== undefined, `${t.id}: no ROI key`)
    if (cfg.inputMode === 'select-targets') {
      assert(TARGET_KEYS[t.id]?.length, `${t.id}: no target key`)
      assert(cfg.targetCount === TARGET_KEYS[t.id].length, `${t.id}: targetCount`)
    }
  }
})

Deno.test('the texts a candidate reads do not print a figure answer', () => {
  const figures = [...Object.entries(NUMERIC_KEYS), ...Object.entries(ROI_KEYS)].filter(([, v]) => Math.abs(v) >= 1000 || !Number.isInteger(v))
  for (const t of ALL_TASKS) {
    const own = TASK_DIFFICULTY_CONTENT[t.id]
    const text = [
      t.summary,
      t.rationalePlaceholder,
      t.deliverablePlaceholder,
      ...(t.constraints ?? []),
      ...(t.quickQuestions ?? []),
      ...(t.metrics ?? []).map((m) => `${m.value} ${m.note ?? ''}`),
      ...t.options.map((o) => `${o.title} ${o.tradeoff} ${o.detail}`),
      ...(own ? [...own.easySteps, own.hardConstraint] : []),
    ].join('\n')
    for (const [id, v] of figures) {
      const shown = Number.isInteger(v) ? v.toLocaleString('en-US') : `${v.toFixed(1)}%`
      assert(!text.includes(shown), `${t.id} prints ${id}'s answer ${shown}`)
    }
  }
})

/* ---------- The exam is scored on the server ---------- */

Deno.test('exam feedback names the right choice only for the question answered', () => {
  const trackId: TrackId = 'admin-hr'
  const q = ENTRANCE_EXAMS[trackId][0]
  const key = EXAM_KEYS[q.id]
  const right = examFeedback(trackId, 0, key.correctIndex)
  assert(right.isCorrect && right.correctIndex === key.correctIndex && right.explanation === key.explanation)
  const wrong = examFeedback(trackId, 0, (key.correctIndex + 1) % q.choices.length)
  assert(!wrong.isCorrect && wrong.correctIndex === key.correctIndex)
})

Deno.test('a perfect exam scores 100 and a blank one 0', () => {
  const trackId: TrackId = 'mkt-crm'
  const picks = ENTRANCE_EXAMS[trackId].map((q) => EXAM_KEYS[q.id].correctIndex)
  assert(evaluateEntranceExam(trackId, picks).score === 100)
  assert(evaluateEntranceExam(trackId, []).score === 0)
})

/* ---------- A sent-back attempt does not hand over the answer ---------- */

Deno.test('a REVISE keeps counts only: no rows to pick, no figure to reach', () => {
  const pick = task('sales-b2b-01')
  const g = gradeSubmission(
    { selectedOptionIds: [], rationale: '짧음', deliverableNotes: '', hasImage: false, sales: { selectedTargetIds: ['LD-101'] } },
    { task: pick, category: 'sales', level: 1, attempt: 1, questionsOnTask: 0 },
  )
  assert(g.verdict === 'REVISE')
  const e = g.salesEval!
  assert(e.groundTruthTargetIds === undefined && e.targetMissed === undefined && e.targetHits === undefined)
  assert(e.targetMissedCount === TARGET_KEYS['sales-b2b-01'].length, `missed count ${e.targetMissedCount}`)
  for (const id of TARGET_KEYS['sales-b2b-01']) {
    assert(!JSON.stringify(g).includes(id), `${id} is in the REVISE grading`)
  }

  const roi = task('sales-retail-02')
  const r = computeSalesEval(roi, 1, { submittedRoiPct: 10 })!
  assert(r.roiPassed === false)
  const shown = redactSalesEval(r)
  assert(!JSON.stringify(shown).includes(ROI_KEYS['sales-retail-02'].toFixed(1)), 'the ROI answer is in the REVISE line')

  for (const [id, expected] of Object.entries(NUMERIC_KEYS)) {
    const t = task(id)
    const g2 = gradeSubmission(
      { selectedOptionIds: [], rationale: '', deliverableNotes: '', hasImage: false, sales: { numericValue: expected + 12_345 } },
      { task: t, category: categoryOf(id), level: 1, attempt: 1, questionsOnTask: 0 },
    )
    assert(g2.verdict === 'REVISE' && g2.salesEval?.numericPassed === false, id)
    assert(g2.salesEval?.expectedValue === undefined, `${id}: expected figure in a REVISE`)
    if (Math.abs(expected) >= 1000) {
      assert(!JSON.stringify(g2).includes(expected.toLocaleString('ko-KR')), `${id}: ${expected} in the REVISE grading`)
    }
  }
})

Deno.test('a PASS still shows the answer it matched', () => {
  const t = task('sales-b2b-01')
  const e = computeSalesEval(t, 1, { selectedTargetIds: TARGET_KEYS['sales-b2b-01'] })!
  assert(e.targetAccuracyPct === 100 && e.groundTruthTargetIds?.length === TARGET_KEYS['sales-b2b-01'].length)
})

/* ---------- Quotes ---------- */

Deno.test('a quote lies between the cost and the list price, and the discount follows the price', () => {
  for (const t of ALL_TASKS.filter((x) => x.salesConfig?.inputMode === 'quote-margin')) {
    const { min, max } = quoteRange(t)
    assert(min === 52_000_000 && max === 80_000_000, `${t.id}: ${min}..${max}`)
    const e = computeSalesEval(t, 1, { proposedPrice: 72_000_000, discountRate: 99 })!
    assert(e.discountRate === 10, `${t.id}: discount ${e.discountRate} should come from the price`)
  }
  assert(DESIGNER_TRACKS['sales-b2b'].tasks.some((x) => x.salesConfig?.inputMode === 'quote-margin'))
})

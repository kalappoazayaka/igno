import { TASK_DIFFICULTY_CONTENT, taskForDifficulty } from './taskDifficulty.ts'
import { gradeSubmission, keyTerms, optionQuality } from './grading.ts'
import { easyRemovedOptionId } from './answerKeys.server.ts'
import { DESIGNER_TRACKS } from './scenarios.ts'
import type { TaskScenario, TrackCategory } from './types.ts'

function assert(cond: unknown, msg = 'assertion failed'): asserts cond {
  if (!cond) throw new Error(msg)
}

const ALL: { task: TaskScenario; category: TrackCategory }[] = Object.values(DESIGNER_TRACKS).flatMap((t) =>
  t.tasks.map((task) => ({ task, category: t.category ?? 'design' })),
)

Deno.test('every task has easy steps and a hard condition, and nothing else does', () => {
  const ids = new Set(ALL.map((x) => x.task.id))
  for (const { task } of ALL) {
    const c = TASK_DIFFICULTY_CONTENT[task.id]
    assert(c, `no difficulty content for ${task.id}`)
    assert(c.easySteps.length === 3, `${task.id}: 3 steps`)
    assert(c.easySteps.every((s) => s.trim().length > 10), `${task.id}: empty step`)
    // The hard condition is graded by its key terms, so it needs enough of them
    assert(keyTerms(c.hardConstraint).length >= 4, `${task.id}: hard condition too thin to grade`)
    assert(!task.constraints.includes(c.hardConstraint), `${task.id}: hard condition repeats one`)
  }
  for (const id of Object.keys(TASK_DIFFICULTY_CONTENT)) assert(ids.has(id), `content for unknown task ${id}`)
})

Deno.test('normal leaves the task as it is', () => {
  for (const { task } of ALL) {
    assert(taskForDifficulty(task, 'normal') === task, task.id)
    assert(taskForDifficulty(task, undefined) === task, task.id)
  }
})

Deno.test('easy adds steps and takes out one trap only where another trap remains', () => {
  for (const { task } of ALL) {
    const easy = taskForDifficulty(task, 'easy', easyRemovedOptionId(task))
    assert(easy.difficultyGuide?.mode === 'easy' && easy.difficultyGuide.steps?.length === 3, task.id)
    assert(easy.constraints.length === task.constraints.length, `${task.id}: easy keeps the conditions`)
    const avoidBefore = task.options.filter((o) => optionQuality(o.id) === 'avoid').length
    const avoidAfter = easy.options.filter((o) => optionQuality(o.id) === 'avoid').length
    if (avoidBefore >= 2) {
      assert(easy.options.length === task.options.length - 1, `${task.id}: one option out`)
      assert(avoidAfter === avoidBefore - 1, `${task.id}: a trap went out`)
      assert(!easy.options.some((o) => o.id === easy.difficultyGuide?.removedOptionId), task.id)
    } else {
      assert(easy.options.length === task.options.length, `${task.id}: keeps its only trap`)
    }
    assert(easy.options.some((o) => optionQuality(o.id) === 'best'), `${task.id}: best option kept`)
    assert(avoidAfter >= 1 || avoidBefore === 0, `${task.id}: a wrong choice must stay possible`)
  }
})

Deno.test('hard adds one graded condition and takes the calculator away', () => {
  for (const { task } of ALL) {
    const hard = taskForDifficulty(task, 'hard')
    const extra = TASK_DIFFICULTY_CONTENT[task.id].hardConstraint
    assert(hard.constraints.length === task.constraints.length + 1, task.id)
    assert(hard.constraints.at(-1) === extra && hard.difficultyGuide?.extraConstraint === extra, task.id)
    assert(hard.options.length === task.options.length, `${task.id}: hard keeps every option`)
    if (task.salesConfig) assert(hard.salesConfig?.calculatorType === undefined, `${task.id}: no calculator`)
    // The source task is never changed
    assert(!task.constraints.includes(extra) && !task.difficultyGuide, `${task.id}: source mutated`)
  }
})

Deno.test('the hard condition counts in grading', () => {
  const task = DESIGNER_TRACKS['admin-ga'].tasks.find((t) => t.id === 'admin-ga-03')!
  const hard = taskForDifficulty(task, 'hard')
  const extra = hard.difficultyGuide!.extraConstraint!
  const base = '380만 원은 팀장 전결 한도 100만 원 미만을 넘으므로 본부장 전결 결재선으로 고칩니다. 계약 검토는 법무팀, 예산 집행은 재무팀 합의선을 추가해 재상신하도록 안내했습니다.'
  const answer = { selectedOptionIds: [hard.options[0].id], rationale: base, deliverableNotes: '', hasImage: false }
  const ctx = { task: hard, category: 'admin' as const, level: 1 as const, attempt: 1, questionsOnTask: 0, mode: 'hard' as const }
  const without = gradeSubmission(answer, ctx)
  assert(without.missedConstraints.includes(extra), 'extra condition missed when not addressed')
  const withExtra = gradeSubmission(
    { ...answer, rationale: `${base} 금액을 100만 원 미만으로 나눠 올리는 분할 결재는 위임전결 규정상 금지된 쪼개기라 안 됩니다. 규정 근거로 설명했습니다.` },
    ctx,
  )
  assert(withExtra.coveredConstraints.includes(extra), 'extra condition covered when addressed')
})

Deno.test('a choice easy took out cannot be sent back in', () => {
  const task = DESIGNER_TRACKS['admin-finance'].tasks.find((t) => t.id === 'admin-finance-02')!
  const easy = taskForDifficulty(task, 'easy', easyRemovedOptionId(task))
  const removed = easy.difficultyGuide?.removedOptionId
  assert(removed, 'admin-finance-02 has two traps, so one goes')
  const g = gradeSubmission(
    { selectedOptionIds: [removed], rationale: '청구명세서 합계와 전표 합계 차이를 1원 단위로 계산했습니다. 승인번호마다 원인과 조치를 적었습니다.', deliverableNotes: '', hasImage: false, sales: { numericValue: 69618 } },
    { task: easy, category: 'admin', level: 1, attempt: 1, questionsOnTask: 0, mode: 'easy' },
  )
  const decision = g.checks.find((c) => c.code === 'decision')!
  assert(!decision.passed, 'the removed option is not a valid pick')
})

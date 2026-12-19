import { DESIGNER_TRACKS } from './scenarios.ts'
import { formatVirtualTime, getScheduledMinute, orderedTasks, stampMinute, taskWindow } from './workday.ts'

function assert(cond: unknown, msg = 'assertion failed'): asserts cond {
  if (!cond) throw new Error(msg)
}

/**
 * The day as igno-workday stamps it, for someone whose clock already reads `clock` at every
 * step: each task is sent back once, then passes; the twist is opened and done in its turn.
 */
function stampDay(twistAfterStep: number, twistMinute: number, clock: number): number[] {
  const tasks = orderedTasks(DESIGNER_TRACKS['uiux'], twistAfterStep)
  const stamps: number[] = [0, 2] // 09:00 clock-in, 09:02 first brief
  let last = 0
  tasks.forEach((task, i) => {
    const window = taskWindow(tasks, i, twistMinute)
    const start = getScheduledMinute(task, twistMinute)
    if (task.isTwist) {
      stamps.push(Math.max(twistMinute, last)) // arrival
      last = stampMinute(Math.max(clock, twistMinute + 2), last, window) // opened
      stamps.push(last)
    }
    for (const verdict of ['REVISE', 'PASS']) {
      const submit = stampMinute(Math.max(clock, start + 18), last, window)
      const review = stampMinute(verdict === 'PASS' ? submit + 8 : Math.max(submit + 12, start + 30), Math.max(last, submit), window)
      stamps.push(submit, review)
      last = review
    }
    const next = tasks[i + 1]
    last = next ? Math.max(last, getScheduledMinute(next, twistMinute)) : 540
  })
  stamps.push(540) // 18:00 certificate
  return stamps
}

const inOrder = (stamps: number[]) => stamps.every((m, i) => i === 0 || m >= stamps[i - 1])

Deno.test('a task window runs from its slot to the minute before the next one', () => {
  const tasks = orderedTasks(DESIGNER_TRACKS['uiux'], 1)
  assert(JSON.stringify(taskWindow(tasks, 0, 100)) === JSON.stringify({ start: 0, end: 99 }), 'first task up to the twist')
  assert(JSON.stringify(taskWindow(tasks, 1, 100)) === JSON.stringify({ start: 100, end: 119 }), 'twist up to 11:00')
  assert(JSON.stringify(taskWindow(tasks, 3, 100)) === JSON.stringify({ start: 420, end: 535 }), 'last task up to 17:55')
})

Deno.test('a day worked at an ordinary pace keeps its ordinary times', () => {
  // Ten real minutes into the 09:00 task: sent in at 09:18, as before
  assert(formatVirtualTime(stampMinute(Math.max(13, 18), 0, { start: 0, end: 99 })) === '09:18')
})

Deno.test('coming back the next day never stamps an entry earlier than the one before it', () => {
  // The clock has run to 18:00 before the first submission: every twist position and minute
  for (const [step, minutes] of [[1, [70, 100, 112]], [2, [252, 300, 348]], [3, [445, 480, 508]]] as const) {
    for (const minute of minutes) {
      for (const clock of [0, 13, 250, 540, 5000]) {
        const stamps = stampDay(step, minute, clock)
        assert(inOrder(stamps), `twist after ${step} at ${minute}, clock ${clock}: ${stamps.map(formatVirtualTime).join(' ')}`)
      }
    }
  }
})

Deno.test('the 09:00 task of someone who was away is not stamped at 18:00', () => {
  const stamps = stampDay(1, 100, 540)
  // clock-in, brief, then the first submission: before the 10:40 twist, not at the end of the day
  assert(stamps[2] <= 99, `first submission at ${formatVirtualTime(stamps[2])}`)
})

Deno.test('a day already past a task window keeps moving forward', () => {
  // The twist was opened ahead of its turn at 13:02; the 09:00 task then carries later minutes
  assert(stampMinute(250, 242, { start: 0, end: 99 }) === 250)
  assert(stampMinute(100, 242, { start: 0, end: 99 }) === 242, 'never behind the last entry')
  assert(stampMinute(5000, 242, { start: 0, end: 99 }) === 535, 'and never past 17:55')
})

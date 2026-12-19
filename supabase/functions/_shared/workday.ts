import type { DesignerTrack, TaskScenario } from './types.ts'

/*
 * The shape of a mock workday, shared by the page and the Edge Function: the clock, when
 * each task is scheduled, and where the unannounced twist task lands in the day.
 */

/** Minutes after 09:00 as "HH:MM", within the 09:00-18:00 day. */
export function formatVirtualTime(minutesFromNine: number): string {
  const clamped = Math.max(0, Math.min(540, Math.floor(minutesFromNine)))
  const totalMinutes = 9 * 60 + clamped
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0')
  const mm = String(totalMinutes % 60).padStart(2, '0')
  return `${hh}:${mm}`
}

export type TwistStep = 1 | 2 | 3

/** Picks after which task the twist lands and at what time (the server rolls this for a session). */
export function rollTwist(random: () => number = Math.random): { twistTriggerAfterStep: TwistStep; twistTimeMinutes: number } {
  const steps: TwistStep[] = [1, 2, 3]
  const twistTriggerAfterStep = steps[Math.floor(random() * steps.length)] ?? 2
  const [min, max] =
    twistTriggerAfterStep === 1
      ? [70, 112] // 10:10 ~ 10:52
      : twistTriggerAfterStep === 2
        ? [252, 348] // 13:12 ~ 14:48
        : [445, 508] // 16:25 ~ 17:28
  const twistTimeMinutes = Math.floor(random() * (max - min + 1)) + min
  return { twistTriggerAfterStep, twistTimeMinutes }
}

export function getScheduledMinute(task: { timeSlot: string; isTwist?: boolean }, twistTimeMinutes: number): number {
  if (task.isTwist) return twistTimeMinutes
  if (task.timeSlot === '09:00') return 0
  if (task.timeSlot === '11:00') return 120
  if (task.timeSlot === '16:00') return 420
  return 0
}

/** The last minute a task's entries may carry: 17:55, which leaves 18:00 to the certificate. */
export const LAST_WORK_MINUTE = 535

/**
 * The stretch of the day a task's own log entries belong to: from its slot to the minute before
 * the next task's slot (17:55 for the day's last task).
 */
export function taskWindow(
  tasks: { timeSlot: string; isTwist?: boolean }[],
  index: number,
  twistTimeMinutes: number,
): { start: number; end: number } {
  const task = tasks[index]
  if (!task) return { start: 0, end: LAST_WORK_MINUTE }
  const start = Math.min(LAST_WORK_MINUTE, getScheduledMinute(task, twistTimeMinutes))
  const next = tasks[index + 1]
  const end = next ? Math.min(LAST_WORK_MINUTE, getScheduledMinute(next, twistTimeMinutes) - 1) : LAST_WORK_MINUTE
  return { start, end: Math.max(start, end) }
}

/**
 * The minute a log entry carries. The clock runs on real time, so someone who leaves the page
 * open or comes back the next day would otherwise stamp a 09:00 task at 18:00 and the entries
 * after it earlier than that. An entry stays inside its task's window and is never earlier than
 * the entry before it (`notBefore`). When the day is already past the window (a twist worked
 * ahead of its turn), the clock just keeps moving forward.
 */
export function stampMinute(wanted: number, notBefore: number, window: { start: number; end: number }): number {
  const floor = Math.max(0, Math.min(LAST_WORK_MINUTE, Math.floor(notBefore)))
  const want = Math.floor(wanted)
  if (floor > window.end) return Math.min(LAST_WORK_MINUTE, Math.max(want, floor))
  return Math.max(floor, Math.min(Math.max(want, window.start), window.end))
}

/** The day's tasks in order, the twist inserted after the rolled step. */
export function orderedTasks(track: DesignerTrack, twistTriggerAfterStep: number): TaskScenario[] {
  const regular = track.tasks.filter((t) => !t.isTwist)
  const twist = track.tasks.find((t) => t.isTwist)
  if (!twist) return regular.map((t, idx) => ({ ...t, order: idx + 1 }))
  const insertIdx = Math.min(Math.max(1, twistTriggerAfterStep), regular.length)
  return [...regular.slice(0, insertIdx), twist, ...regular.slice(insertIdx)].map((t, idx) => ({ ...t, order: idx + 1 }))
}

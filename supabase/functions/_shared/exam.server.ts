/**
 * SERVER ONLY: scores the entrance exam against its answer key. The page never imports this
 * (vite.config.ts refuses *.server.ts): it sends one answer at a time to POST exam/answer and
 * shows the feedback that comes back.
 */
import { EXAM_KEYS } from './answerKeys.server.ts'
import { ENTRANCE_EXAMS } from './entranceExam.ts'
import { LEVEL_PROFILES, assignLevelFromExamScore } from './levels.ts'
import type { EntranceExamAnswerRecord, EntranceExamFeedback, EntranceExamResult, TrackId } from './types.ts'

/** The answer key of one question; throws when a question has none (a test checks every one does). */
export function examKey(questionId: string): { correctIndex: number; explanation: string } {
  const key = EXAM_KEYS[questionId]
  if (!key) throw new Error(`no answer key for ${questionId}`)
  return key
}

/** What the candidate sees once they have answered question `questionIndex`. */
export function examFeedback(trackId: TrackId, questionIndex: number, selectedIndex: number): EntranceExamFeedback {
  const q = ENTRANCE_EXAMS[trackId][questionIndex]
  const key = examKey(q.id)
  return {
    questionIndex,
    selectedIndex,
    isCorrect: selectedIndex === key.correctIndex,
    correctIndex: key.correctIndex,
    explanation: key.explanation,
  }
}

export function evaluateEntranceExam(trackId: TrackId, selectedIndices: number[]): EntranceExamResult {
  const questions = ENTRANCE_EXAMS[trackId]
  let correctCount = 0
  let streak = 0
  let maxStreak = 0

  const answers: EntranceExamAnswerRecord[] = questions.map((q, idx) => {
    const selectedIndex = selectedIndices[idx] ?? -1
    const isCorrect = selectedIndex === examKey(q.id).correctIndex
    if (isCorrect) {
      correctCount += 1
      streak += 1
      if (streak > maxStreak) maxStreak = streak
    } else {
      streak = 0
    }
    return { questionId: q.id, selectedIndex, isCorrect }
  })

  const score = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0
  const assignedLevel = assignLevelFromExamScore(score)
  const levelBaseXp = LEVEL_PROFILES[assignedLevel].minXp
  const comboBonus = maxStreak >= 3 ? (maxStreak - 2) * 15 : 0
  const earnedXp = Math.max(levelBaseXp, Math.round(score * 1.5) + comboBonus)

  return {
    trackId,
    score,
    correctCount,
    totalCount: questions.length,
    maxStreak,
    assignedLevel,
    earnedXp,
    skipped: false,
    completedAt: new Date().toISOString(),
    answers,
  }
}

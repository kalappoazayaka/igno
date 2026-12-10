import { TRACK_LIST } from '@/workstation/data/scenarios'
import type { DesignerTrack, TaskScenario, TrackId } from '@/workstation/types/simulation'

/**
 * What a candidate should know before clocking in: how hard each track is and how long its
 * workday takes. Difficulty is an editorial judgement written here; the minutes are worked
 * out from the track's own tasks (how much there is to read, whether there is a calculation),
 * so they follow the scenarios when those change.
 */

export type TrackTier = 1 | 2 | 3

export const TIER_LABELS: Record<TrackTier, string> = { 1: '입문', 2: '중급', 3: '심화' }

/** What the workday asks for, 1 (light) to 5 (heavy). */
export interface TrackDemands {
  terms: number
  numbers: number
  writing: number
}

export const DEMAND_LABELS: Record<keyof TrackDemands, string> = {
  terms: '실무 용어',
  numbers: '숫자 계산',
  writing: '글쓰기',
}

interface TrackProfile {
  tier: TrackTier
  /** One line on why it sits at that tier. */
  why: string
  demands: TrackDemands
}

const PROFILES: Record<TrackId, TrackProfile> = {
  content: {
    tier: 1,
    why: '익숙한 쇼핑몰 배너가 소재라 처음 해 보기 좋아요.',
    demands: { terms: 3, numbers: 1, writing: 3 },
  },
  uiux: {
    tier: 2,
    why: '서로 다른 요구를 근거를 들어 조율하는 글이 중심이에요.',
    demands: { terms: 4, numbers: 1, writing: 4 },
  },
  'sales-b2b': {
    tier: 2,
    why: '견적 이익률 계산이 있지만 계산기가 함께 나와요.',
    demands: { terms: 3, numbers: 4, writing: 2 },
  },
  brand: {
    tier: 3,
    why: 'CMYK·도련·PDF/X-4 같은 인쇄 용어를 알아야 풀려요.',
    demands: { terms: 5, numbers: 1, writing: 3 },
  },
  'sales-retail': {
    tier: 3,
    why: '실적표 정리와 행사 ROI 계산이 이어져요.',
    demands: { terms: 3, numbers: 5, writing: 2 },
  },
  'admin-ga': {
    tier: 1,
    why: '규정표를 옆에 두고 한 줄씩 맞춰 보면 풀려요.',
    demands: { terms: 3, numbers: 2, writing: 3 },
  },
  'admin-finance': {
    tier: 2,
    why: '증빙을 줄마다 대조하고 금액을 1원까지 맞춰야 해요.',
    demands: { terms: 4, numbers: 4, writing: 2 },
  },
  'admin-hr': {
    tier: 2,
    why: '노동법 기한을 챙기면서 일할계산과 연차수당을 계산해요.',
    demands: { terms: 4, numbers: 3, writing: 3 },
  },
  'admin-fpa': {
    tier: 3,
    why: '손익표에서 원인을 나누고 경영진 보고서까지 써야 해요.',
    demands: { terms: 4, numbers: 4, writing: 4 },
  },
}

/** Entrance exam: 5 questions. */
export const EXAM_MINUTES = 2

/** Korean read at a comfortable pace, a little under a page a minute. */
const READ_CHARS_PER_MINUTE = 400
/** Choosing an option and writing the rationale and the deliverable note, by the track's writing load. */
const writeMinutes = (demands: TrackDemands) => demands.writing + 1
/** Unfamiliar terms slow reading down: a term-heavy brief takes up to a third longer. */
const readPace = (demands: TrackDemands) => 1 + Math.max(0, demands.terms - 3) * 0.15
const WORK_MINUTES: Record<string, number> = {
  'select-targets': 4,
  'quote-margin': 3,
  'promo-roi': 3,
  'negotiation-report': 1,
  numeric: 3,
}

const readingChars = (task: TaskScenario) =>
  [
    task.summary,
    ...task.briefParagraphs,
    ...task.constraints,
    task.decisionPrompt,
    ...task.options.map((o) => o.title + o.detail + o.tradeoff),
    ...task.metrics.map((m) => m.label + m.value + (m.note ?? '')),
    ...(task.salesConfig?.inboxEmails ?? []).flatMap((e) => e.bodyParagraphs),
    task.rationalePrompt,
    task.deliverablePrompt,
  ].join('').length

/** A first attempt at one task, in minutes (no resubmissions). */
export function taskMinutes(task: TaskScenario, demands: TrackDemands): number {
  const mode = task.salesConfig?.inputMode
  const minutes =
    (readingChars(task) / READ_CHARS_PER_MINUTE) * readPace(demands) +
    writeMinutes(demands) +
    (mode ? (WORK_MINUTES[mode] ?? 0) : 0) +
    (task.isTwist ? 1 : 0)
  return Math.max(3, Math.round(minutes))
}

const roundTo5 = (n: number) => Math.max(5, Math.round(n / 5) * 5)

export interface TrackGuide {
  tier: TrackTier
  tierLabel: string
  why: string
  demands: TrackDemands
  /** Each task's first attempt, in workday order. */
  tasks: Array<{ id: string; label: string; timeSlot: string; minutes: number; isTwist: boolean }>
  /** The tasks after the exam: a quick run to one with a resubmission or two. */
  minMinutes: number
  maxMinutes: number
}

export function getTrackGuide(track: DesignerTrack): TrackGuide {
  const profile: TrackProfile = PROFILES[track.id] ?? { tier: 2, why: '', demands: { terms: 3, numbers: 2, writing: 3 } }
  const tasks = [...track.tasks]
    .sort((a, b) => a.order - b.order)
    .map((t) => ({
      id: t.id,
      label: t.shortLabel,
      timeSlot: t.timeSlot,
      minutes: taskMinutes(t, profile.demands),
      isTwist: Boolean(t.isTwist),
    }))
  const total = tasks.reduce((sum, t) => sum + t.minutes, 0)
  return {
    tier: profile.tier,
    tierLabel: TIER_LABELS[profile.tier],
    why: profile.why,
    demands: profile.demands,
    tasks,
    minMinutes: roundTo5(total * 0.85),
    maxMinutes: Math.max(roundTo5(total * 0.85) + 5, roundTo5(total * 1.3)),
  }
}

export const formatMinutes = (guide: Pick<TrackGuide, 'minMinutes' | 'maxMinutes'>) =>
  `${guide.minMinutes}–${guide.maxMinutes}분`

/** A job family's spread: the shortest and longest of its tracks, and its tiers. */
export function getFamilyGuide(tracks: DesignerTrack[]) {
  const guides = tracks.map(getTrackGuide)
  return {
    minMinutes: Math.min(...guides.map((g) => g.minMinutes)),
    maxMinutes: Math.max(...guides.map((g) => g.maxMinutes)),
  }
}

export const TRACK_GUIDES: Record<string, TrackGuide> = Object.fromEntries(
  TRACK_LIST.map((t) => [t.id, getTrackGuide(t)]),
)

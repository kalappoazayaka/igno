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
  /** What the job is, in plain words, for someone who has never done it (1–2 sentences). */
  about: string
  /** One concrete thing from this track's workday, in the same plain words. */
  example: string
  tier: TrackTier
  /** One line on why it sits at that tier. */
  why: string
  demands: TrackDemands
}

const PROFILES: Record<TrackId, TrackProfile> = {
  content: {
    about: '쇼핑몰 앱과 SNS에 올라가는 배너를 만드는 디자이너예요. 예쁜 것보다 사람들이 실제로 눌러 보게 만드는 게 목표예요.',
    example: '쿠폰 행사 배너를 맡으면 빠진 조건부터 묻고, 법무팀 고지 문구와 마케터 요구가 부딪히면 조율한 뒤 매체 5곳 크기에 맞춰 넘겨요.',
    tier: 1,
    why: '익숙한 쇼핑몰 배너가 소재라 처음 해 보기 좋아요.',
    demands: { terms: 3, numbers: 1, writing: 3 },
  },
  uiux: {
    about: '앱 화면을 쓰기 쉽게 설계하는 디자이너예요. 기획자·개발자와 의견을 맞추고, 개발자가 그대로 만들 수 있게 파일을 정리해 넘기는 일까지 해요.',
    example: '결제 앱 가입 화면에서 38%가 빠져나간다는 요청을 받으면, 비어 있는 조건부터 되물은 뒤 두 가지 시안을 만들어 하나를 추천해요.',
    tier: 2,
    why: '서로 다른 요구를 근거를 들어 조율하는 글이 중심이에요.',
    demands: { terms: 4, numbers: 1, writing: 4 },
  },
  'sales-b2b': {
    about: '기업에 클라우드 서비스를 파는 영업 담당자예요. 살 가능성이 큰 고객을 고르고, 회사에 이익이 남는 가격으로 계약을 따내요.',
    example: '오류가 섞인 고객 명단 14건을 정리해 핵심 고객 3곳을 고르고, 고객이 15% 할인을 요구하면 이익률 25%를 지키는 다른 조건을 제안해요.',
    tier: 2,
    why: '견적 이익률 계산이 있지만 계산기가 함께 나와요.',
    demands: { terms: 3, numbers: 4, writing: 2 },
  },
  brand: {
    about: '브랜드가 매장·포장·포스터 어디서든 같은 느낌으로 보이게 만드는 디자이너예요. 시안에서 끝나지 않고 인쇄소에 넘길 파일까지 직접 챙겨요.',
    example: '성수 팝업스토어 리뉴얼에서 참고 이미지로 방향을 잡고, "임팩트 살려 주세요" 같은 막연한 피드백을 구체적인 수정안으로 바꾼 뒤 인쇄용 파일을 넘겨요.',
    tier: 3,
    why: 'CMYK·도련·PDF/X-4 같은 인쇄 용어를 알아야 풀려요.',
    demands: { terms: 5, numbers: 1, writing: 3 },
  },
  'sales-retail': {
    about: '백화점·온라인몰 같은 거래처에 상품을 공급하고 실적을 관리하는 일이에요. 숫자를 보고 어느 거래처가 위험한지, 행사가 남는 장사였는지 판단해요.',
    example: '거래처 10곳의 실적표에서 오류를 걸러 이탈 위험처와 적자처를 찾고, 행사 수익률을 계산한 뒤 배송이 늦어진 거래처를 달랠 방안을 써요.',
    tier: 3,
    why: '실적표 정리와 행사 ROI 계산이 이어져요.',
    demands: { terms: 3, numbers: 5, writing: 2 },
  },
  'admin-ga': {
    about: '회사 살림과 사내 규정을 챙기는 일이에요. 비용을 쓰거나 계약할 때 규정에 맞는지 보고, 누구에게 결재를 받아야 하는지 정해요.',
    example: '법인카드 사용 12건에서 규정에 어긋난 건을 찾아 돌려보내고, 복합기 임대 견적 3개를 비교해 품의서를 올려요.',
    tier: 1,
    why: '규정표를 옆에 두고 한 줄씩 맞춰 보면 풀려요.',
    demands: { terms: 3, numbers: 2, writing: 3 },
  },
  'admin-finance': {
    about: '회사 돈이 맞게 나가고 맞게 기록됐는지 확인하는 일이에요. 거래처에 돈을 보내기 전에 서류를 맞춰 보고, 장부와 실제 금액을 1원까지 맞춰요.',
    example: '주문서·입고 확인서·세금계산서 세 장을 대조해 지급하면 안 되는 건을 골라내고, 법인카드 청구액이 장부와 다른 이유를 찾아요.',
    tier: 2,
    why: '증빙을 줄마다 대조하고 금액을 1원까지 맞춰야 해요.',
    demands: { terms: 4, numbers: 4, writing: 2 },
  },
  'admin-hr': {
    about: '직원이 들어오고 나갈 때 필요한 서류와 급여를 챙기는 일이에요. 법으로 정해진 기한을 놓치지 않는 게 가장 중요해요.',
    example: '월 중간에 입사한 직원의 급여를 일한 날만큼 다시 계산하고, 퇴사한 직원의 퇴직금과 남은 연차수당을 퇴사 후 14일 안에 주도록 준비해요.',
    tier: 2,
    why: '노동법 기한을 챙기면서 일할계산과 연차수당을 계산해요.',
    demands: { terms: 4, numbers: 3, writing: 3 },
  },
  'admin-fpa': {
    about: '회사가 계획대로 벌고 쓰고 있는지 숫자로 따져 경영진에게 보고하는 일이에요. 차이가 왜 났는지 설명하고 다음 예산을 조정해요.',
    example: '11월 매출이 계획보다 4,200만 원 적은 이유를 일시적인 것과 계속될 것으로 나누고, 마케팅팀의 예산 40% 증액 요청에 절충안을 내요.',
    tier: 3,
    why: '손익표에서 원인을 나누고 경영진 보고서까지 써야 해요.',
    demands: { terms: 4, numbers: 4, writing: 4 },
  },
  'mkt-brand': {
    about: '브랜드를 알리는 광고 문구와 SNS 콘텐츠, 인플루언서 협찬을 맡는 일이에요. 반응을 끌어내되 광고법에 걸리지 않게 문구를 하나하나 확인해요.',
    example: '"업계 1위"처럼 근거 없는 문구를 걸러 내고, 원고료를 받은 블로그 글이 협찬 사실을 맨 아래 작은 글씨로 숨기지 않았는지 검수해요.',
    tier: 1,
    why: '검수 기준이 브리프에 적혀 있어 하나씩 대조하면 풀려요.',
    demands: { terms: 3, numbers: 1, writing: 3 },
  },
  'mkt-crm': {
    about: '이미 가입한 고객에게 앱 푸시·문자·이메일을 보내 다시 사게 만드는 일이에요. 누구에게 언제 보낼 수 있는지 법으로 정해져 있어 그 선을 지키는 게 먼저예요.',
    example: '장바구니에 담고 결제하지 않은 고객 중 광고 수신에 동의한 사람만 골라내고, 밤 10시에 전체 회원에게 보내자는 요청을 법 근거로 막아요.',
    tier: 2,
    why: '동의 규칙을 지키면서 대조군 효과를 계산해요.',
    demands: { terms: 3, numbers: 3, writing: 2 },
  },
  'mkt-agency': {
    about: '광고주 회사의 광고를 대신 기획하고 집행하는 광고대행사 담당자예요. 광고주 요청서를 읽고, 예산을 매체별로 나누고, 끝나면 쓴 돈을 1원까지 정산해요.',
    example: '광고주가 보낸 요청서에서 애매한 조건을 골라 질문하고, 매체비 2,700만 원으로 예상 클릭과 구매 건수를 계산해 제안서에 넣어요.',
    tier: 2,
    why: '요청서 해석과 미디어 플랜·정산 계산이 이어져요.',
    demands: { terms: 4, numbers: 4, writing: 3 },
  },
  'mkt-performance': {
    about: '광고비를 쓴 만큼 매출이 나오는지 숫자로 관리하는 마케터예요. 광고 링크와 전환 설정이 맞는지 확인하고, 성과가 나쁜 광고는 끄고 좋은 곳에 예산을 옮겨요.',
    example: '광고 대시보드의 수익률이 하루 만에 두 배로 뛰면 실제 매출과 비교해 중복으로 세어진 숫자를 찾아내고, 광고 링크 12개의 표기 오류를 잡아요.',
    tier: 3,
    why: 'UTM·ROAS·학습 단계·기여 분석 같은 용어와 계산이 함께 나와요.',
    demands: { terms: 5, numbers: 4, writing: 3 },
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
  about: string
  example: string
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
  const profile: TrackProfile = PROFILES[track.id] ?? { about: track.summary, example: '', tier: 2, why: '', demands: { terms: 3, numbers: 2, writing: 3 } }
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
    about: profile.about,
    example: profile.example,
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

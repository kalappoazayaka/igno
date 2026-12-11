import { ADMIN_LEVEL_HINTS, ADMIN_LV3_CHALLENGES, ADMIN_LV4_CHALLENGES } from './adminTracks.ts'
import { MARKETING_LEVEL_HINTS, MARKETING_LV3_CHALLENGES, MARKETING_LV4_CHALLENGES } from './marketingTracks.ts'
import type { CompetencyLevel, DifficultyMode } from './types.ts'

/*
 * Competency levels: who counts as LV.1-4, how strictly each level is graded and the extra
 * mission LV.3/4 must cover. Shared by the page (what it shows) and the Edge Function (how
 * it grades), so the two can never disagree.
 */

export interface LevelProfile {
  level: CompetencyLevel
  code: string
  title: string
  englishTitle: string
  minExamScore: number
  minXp: number
  nextLevelXp: number | null
  xpBonusRate: number
  tagline: string
  perks: string[]
}

export const LEVEL_PROFILES: Record<CompetencyLevel, LevelProfile> = {
  1: {
    level: 1,
    code: 'LV.1',
    title: '인턴',
    englishTitle: 'Intern · 입문',
    minExamScore: 0,
    minXp: 0,
    nextLevelXp: 180,
    xpBonusRate: 0,
    tagline: '실무 기본 흐름과 핵심 용어를 익히는 단계',
    perks: ['입문 난이도 · 실무 팁 제공', '최소 25자 · 마진 25% · 멘토 코칭'],
  },
  2: {
    level: 2,
    code: 'LV.2',
    title: '주니어 사원',
    englishTitle: 'Junior · 기초',
    minExamScore: 40,
    minXp: 180,
    nextLevelXp: 360,
    xpBonusRate: 0.05,
    tagline: '조건과 데이터를 정리해 초안을 만드는 단계',
    perks: ['표준 난이도 · 핵심 팁 제공', '최소 50자 · ROI ±1.5%p · XP +5%'],
  },
  3: {
    level: 3,
    code: 'LV.3',
    title: '실무 사원',
    englishTitle: 'Associate · 중급',
    minExamScore: 65,
    minXp: 360,
    nextLevelXp: 580,
    xpBonusRate: 0.1,
    tagline: '현업 수치 기준과 대안을 직접 계산해 설득하는 단계',
    perks: ['심화 난이도 · LV.3 추가 미션(힌트 없음)', '최소 80자 · B2B 마진 27% · XP +10%'],
  },
  4: {
    level: 4,
    code: 'LV.4',
    title: '핵심 인재',
    englishTitle: 'Ace · 고급',
    minExamScore: 85,
    minXp: 580,
    nextLevelXp: null,
    xpBonusRate: 0.2,
    tagline: '실전에 바로 투입 가능한 최상위 예비 실무자',
    perks: ['최상위 챌린지 · 임원급 엄격 채점', '최소 120자 · B2B 마진 28% · XP +20%'],
  },
}

export const LEVEL_LIST: LevelProfile[] = [
  LEVEL_PROFILES[1],
  LEVEL_PROFILES[2],
  LEVEL_PROFILES[3],
  LEVEL_PROFILES[4],
]

export function getLevelProfile(level: CompetencyLevel): LevelProfile {
  return LEVEL_PROFILES[level] ?? LEVEL_PROFILES[1]
}

export function assignLevelFromExamScore(score: number): CompetencyLevel {
  if (score >= 85) return 4
  if (score >= 65) return 3
  if (score >= 40) return 2
  return 1
}

export function computeLevelFromXp(xp: number, floorLevel: CompetencyLevel = 1): CompetencyLevel {
  let derived: CompetencyLevel = 1
  if (xp >= LEVEL_PROFILES[4].minXp) derived = 4
  else if (xp >= LEVEL_PROFILES[3].minXp) derived = 3
  else if (xp >= LEVEL_PROFILES[2].minXp) derived = 2
  return Math.max(floorLevel, derived) as CompetencyLevel
}

export function getXpProgressToNextLevel(
  xp: number,
  currentLevel: CompetencyLevel,
): { pct: number; remainingXp: number; nextLabel: string | null } {
  const profile = getLevelProfile(currentLevel)
  if (profile.nextLevelXp === null) {
    return { pct: 100, remainingXp: 0, nextLabel: null }
  }
  const span = Math.max(1, profile.nextLevelXp - profile.minXp)
  const gained = Math.max(0, xp - profile.minXp)
  const pct = Math.min(100, Math.round((gained / span) * 100))
  const nextProfile = getLevelProfile((currentLevel + 1) as CompetencyLevel)
  return {
    pct,
    remainingXp: Math.max(0, profile.nextLevelXp - xp),
    nextLabel: `${nextProfile.code} ${nextProfile.title}`,
  }
}

/**
 * Provides level-adapted practical hints for Lv.1 (Intern) and Lv.2 (Junior) candidates inside WorkspaceView
 */
export function getTaskLevelHint(taskId: string, level: CompetencyLevel): string | null {
  if (level >= 3) return null
  const hints: Record<string, string> = {
    'uiux-01': '누락 3건(기기 폭·법적 문구·백엔드 범위)을 BLUF 질문으로 먼저 확인하고 [차용/배제] 근거를 적으세요.',
    'uiux-02': 'Lo-Fi 구조 합의(Gate 2), A/B 추천 3줄 근거, 시스템 토큰, 2줄 한글 테스트를 함께 적으세요.',
    'uiux-03': '팝업·필터 vs 로딩·공수·예외 4종을 수용/절충/설득으로 나누고 경량 인라인 바 대안을 적으세요.',
    'uiux-04': 'Figma 5단계 분리, 사내 네이밍(`YYYYMMDD_PAYUX_..._v2.0`), 예외 4종 QA, EOD·KPT를 담으세요.',
    'brand-01': '누락 3건(판형·조명·필수 문구) BLUF 역질문과 무드보드 [차용/배제] 1줄 근거를 적으세요.',
    'brand-02': '지면 러프(Gate 2) 기반 70-20-10 색·여백(2X)·한글 이탤릭 금지·2줄 문구 검증을 적으세요.',
    'brand-03': '"임팩트" 피드백을 객관식으로 좁히고 차콜 0.4mm 아이보리 인쇄 + 28자 띠지 중재안을 적으세요.',
    'brand-04': 'CMYK·도련 3mm·윤곽선·임베드·K100 PDF/X-4와 표준 파일명·감리표·EOD·KPT를 적으세요.',
    'content-01': 'WIN26 누락 3건(5종 규격·고지·로티)을 BLUF 질문으로 적고 [차용/배제] 근거를 남기세요.',
    'content-02': 'Gate 2 합의 후 A안 추천 3줄 근거, 마감(16:00), 확인 2건, 2줄 고지 검증을 적으세요.',
    'content-03': '수용(숫자 Bold)·절충(CSS→WebP)·설득(Sticky 1개 + 고지 3줄)과 v1.1→v1.2 변경점을 적으세요.',
    'content-04': '5종 매체 안전여백·WebP/JPG·CTR QA, 표준 파일명, Archive 분리와 EOD·KPT를 적으세요.',
    'sales-b2b-01': '상단 "정리된 표 보기"에서 빈칸(NaN)·중복(LD-110)을 뺀 뒤 조건을 넘는 3곳을 찾으세요.',
    'sales-b2b-02': '원가 5,200만 원 기준 마진 25% 마지노선은 6,934만 원입니다. 5~8% 할인(7,360~7,600만)으로 여유를 두세요.',
    'sales-b2b-03': '15% 할인(6,800만)은 마진 23.5%로 탈락합니다. 10% 선(7,200만) + 2년 계약·분할 결제 대안을 내세요.',
    'sales-b2b-04': '한빛테크 결과 + LD-106·LD-109 다음 주 일정 + 명단 오류 방지안을 모두 담으세요.',
    'sales-retail-01': '"오류·빈칸만 보기"로 결품률 15% 이상 2곳(이탈 위험)과 ROI 마이너스 2곳(적자)을 찾으세요.',
    'sales-retail-02': '계산기의 "정제 10개처 합계"로 순 ROI(+52.0%)를 확인해 폼에 바로 입력하세요.',
    'sales-retail-03': '저회전처 여유 재고로 48시간 내 40% 우선 배송 + 대체 인기 상품 + 아낀 행사비 지원을 묶으세요.',
    'sales-retail-04': '순 ROI(+52%→+72%+), 결품 12% 자동 알림, 성과연동 계약, 전산 차단을 묶어 보고하세요.',
    ...ADMIN_LEVEL_HINTS,
    ...MARKETING_LEVEL_HINTS,
  }
  return hints[taskId] ?? null
}

export interface LevelDifficultyConfig {
  level: CompetencyLevel
  difficultyLabel: string
  minRationaleLength: number
  b2bTargetMarginPct: number
  retailRoiTolerancePct: number
  aiRubricSummary: string
}

export const LEVEL_DIFFICULTY_CONFIGS: Record<CompetencyLevel, LevelDifficultyConfig> = {
  1: {
    level: 1,
    difficultyLabel: '입문 난이도',
    minRationaleLength: 25,
    b2bTargetMarginPct: 25,
    retailRoiTolerancePct: 2.0,
    aiRubricSummary: '멘토 코칭 · 팁 제공 · 최소 25자 · 마진 25%↑ / ROI ±2.0%p',
  },
  2: {
    level: 2,
    difficultyLabel: '표준 난이도',
    minRationaleLength: 50,
    b2bTargetMarginPct: 25,
    retailRoiTolerancePct: 1.5,
    aiRubricSummary: '신입 표준 · 팁 제공 · 최소 50자 · 마진 25%↑ / ROI ±1.5%p',
  },
  3: {
    level: 3,
    difficultyLabel: '심화 난이도',
    minRationaleLength: 80,
    b2bTargetMarginPct: 27,
    retailRoiTolerancePct: 1.0,
    aiRubricSummary: '엄격 채점 · 심화 미션 · 최소 80자 · 마진 27%↑ / ROI ±1.0%p',
  },
  4: {
    level: 4,
    difficultyLabel: '최상위 챌린지',
    minRationaleLength: 120,
    b2bTargetMarginPct: 28,
    retailRoiTolerancePct: 0.5,
    aiRubricSummary: '임원급 기준 · 에이스 챌린지 · 최소 120자 · 마진 28%↑ / ROI ±0.5%p',
  },
}

export function getLevelDifficultyConfig(level: CompetencyLevel): LevelDifficultyConfig {
  return LEVEL_DIFFICULTY_CONFIGS[level] ?? LEVEL_DIFFICULTY_CONFIGS[1]
}

export function getTaskLevelChallenge(taskId: string, level: CompetencyLevel): string | null {
  if (level <= 2) return null

  const lv3Challenges: Record<string, string> = {
    'uiux-01': '[LV.3] Q&A 역질문에 "확인 마감(10:15)"과 경쟁사 [차용/배제] 1줄 근거를 모두 적으세요.',
    'uiux-02': '[LV.3] Template 03 형식("마감 14:30"·확인 2건·Figma `02. WIP`·2줄 한글 테스트)을 갖추세요.',
    'uiux-03': '[LV.3] Decision Log에 3자 요청을 수용/절충/설득으로 나누고 예외 화면 UX 라이팅 1건 이상을 적으세요.',
    'uiux-04': '[LV.3] `YYYYMMDD_PAYUX_결제플로우_ALL_v2.0`·`04. Archive` 원칙과 Trade-off KPT 회고를 작성하세요.',
    'brand-01': '[LV.3] 누락 3건(판형·조명·필수문구) 역질문과 무드보드 [차용/배제] 1줄 근거를 적으세요.',
    'brand-02': '[LV.3] 포스터·상자·리플렛의 로고 보호 여백(2X)과 2줄 한글 문구 행간(1.7) 기준을 적으세요.',
    'brand-03': '[LV.3] "임팩트" 피드백을 객관식 변수(타이포 vs 대비)로 좁히고 차콜 원단·띠지 조율안을 적으세요.',
    'brand-04': '[LV.3] `YYYYMMDD_POPUP_리플렛_A4_CMYK_v1.3`·도련 3mm·PDF/X-4 체크와 감리 불합격 기준 2가지를 적으세요.',
    'content-01': '[LV.3] WIN26 누락 3건(규격·고지·로티)을 BLUF 질문으로 적고 레퍼런스 [차용/배제] 근거를 남기세요.',
    'content-02': '[LV.3] A안 추천 3줄 근거와 "발급 7일 이내·3만원 이상" 2줄 고지 여백 방어 기준을 적으세요.',
    'content-03': '[LV.3] 고지 3줄·CSS 블러·CTA 3곳을 수용/절충/설득으로 분류하고 Sticky CTA 설득 근거를 적으세요.',
    'content-04': '[LV.3] 스토리(9:16) 안전여백, `20261207_WIN26_..._v1.2` 네이밍·Trade-off KPT를 작성하세요.',
    'sales-b2b-01': '[LV.3] 목표 마진 27% 이상 기준으로, 탈락 리드 중 추후 재접촉할 1곳과 이유를 구분해 적으세요.',
    'sales-b2b-02': '[LV.3] 마진율 27% 이상(제안가 7,125만 원+)을 지키는 1차 견적에 구축비·구독료를 분리 기재하세요.',
    'sales-b2b-03': '[LV.3] 마진 27% 이상을 지키며 경쟁사 대비 선택할 ROI 근거 1가지를 회신 메일에 넣으세요.',
    'sales-b2b-04': '[LV.3] LD-106·LD-109의 다음 주 미팅 목표와 예상 계약 일정을 구분해 보고하세요.',
    'sales-retail-01': '[LV.3] 빈칸(NaN) 2곳(ACC-06, ACC-10)을 적자처와 분리 검증하는 절차를 적으세요.',
    'sales-retail-02': '[LV.3] 순 ROI를 ±1.0%p 이내로 맞추고 절감액 1,200만 원의 채널별 배분 금액을 제시하세요.',
    'sales-retail-03': '[LV.3] 48시간 내 40% 선적 시 타 매장 재고 부족 확산을 막는 안전선 기준을 제시하세요.',
    'sales-retail-04': '[LV.3] 차월 순 ROI(+72%+) 달성을 위해 주간 점검할 핵심 KPI 2가지를 제시하세요.',
    ...ADMIN_LV3_CHALLENGES,
    ...MARKETING_LV3_CHALLENGES,
  }

  const lv4Challenges: Record<string, string> = {
    'uiux-01': '[LV.4] Gate 1 BLUF(기기폭·문구·제약·마감) + 이탈률 38.4%→18% 지표 + [차용/배제] 논리를 완결하세요.',
    'uiux-02': '[LV.4] Gate 2 Lo-Fi 합의, A/B 비교+추천 3줄 근거, 3일 공수·토큰 논리, 2줄 한글 유동 높이 규칙을 적으세요.',
    'uiux-03': '[LV.4] 3대 페르소나 Decision Log와 제3의 대안(인라인 바)+필터 1개(Phase 2)+예외 4종을 설계하세요.',
    'uiux-04': '[LV.4] Figma 5페이지 위생, 사내 네이밍, Dev Mode 토큰·SVG/WebP·예외 4종 QA, EOD+KPT를 완결하세요.',
    'brand-01': '[LV.4] Gate 1 BLUF(판형·조명·문구·마감)와 1도 별색·70-20-10 색 규율·[차용/배제] 설득 논리를 작성하세요.',
    'brand-02': '[LV.4] 러프 합의(Gate 2), A/B 목업 비교+3줄 근거, 한글 이탤릭 금지·2줄 테스트, 보호 여백(2X)을 적으세요.',
    'brand-03': '[LV.4] 추상 피드백 객관식 합의문 + Decision Log + 0.4mm 아이보리·28자 띠지·플랜 B(인서트)를 설계하세요.',
    'brand-04': '[LV.4] CMYK·별색·도련 3mm·윤곽선·임베드·K100 PDF/X-4와 표준 파일명, 3자 감리표, EOD·KPT를 완결하세요.',
    'content-01': '[LV.4] WIN26 8%→15%·모바일 80% 타깃 기준 누락 3건 BLUF Q&A와 경쟁사 [차용/배제] 논리를 완결하세요.',
    'content-02': '[LV.4] 5종 규격 Gate 2 합의, Template 03(3줄 근거·16:00 마감·확인 2건·WIP), 2줄 고지 검증을 작성하세요.',
    'content-03': '[LV.4] 고지 3줄·헤드 2줄, "임팩트" 역질문, CSS→WebP 절충, CTA→Sticky 1개를 v1.1→v1.2 이력으로 완결하세요.',
    'content-04': '[LV.4] 5종 매체 안전여백·WebP/JPG·CTR QA, 표준 네이밍·Archive 관리, EOD·Trade-off KPT를 완성하세요.',
    'sales-b2b-01': '[LV.4] 목표 마진 28% 기준 A급 3곳 제안가 상한과 탈락·보류 리드의 마케팅 피드백 루프를 제시하세요.',
    'sales-b2b-02': '[LV.4] 목표 마진 28.0%+(7,223만 원+) 1차 견적과 향후 15% 할인 압박 시 양보 한계선(Walk-away)을 적으세요.',
    'sales-b2b-03': '[LV.4] 마진 28.0%+ 유지하며 6,800만 원 요구를 설득하는 TCO 비교, 플랜 B, 회신 메일을 작성하세요.',
    'sales-b2b-04': '[LV.4] 분할 결제 회수·해지 리스크 조항과 2.65억 목표 달성을 위한 주간 리뷰·CRM 차단 규칙을 작성하세요.',
    'sales-retail-01': '[LV.4] 이상 4곳(ACC-02·04·05·08) 매출 영향과 순손실(-690만), NaN 2곳 기회손실 추정 계획을 적으세요.',
    'sales-retail-02': '[LV.4] 순 ROI ±0.5%p 이내, 적자 2곳 P4P 전환 유예 조건(플랜 B)과 1,200만 원 재배치 예상 ROI를 제시하세요.',
    'sales-retail-03': '[LV.4] 40% 선적+대체 SKU 실행 시 E리테일(22.4%) 잠식 차단, 물류비 상쇄, MD·본부장 설득 회신문을 작성하세요.',
    'sales-retail-04': '[LV.4] ROI(+52%→+72%+) 로드맵, 결품 12% 경보 근거, 성과연동 계약, ERP 검증 일정을 3개 부서별로 적으세요.',
    ...ADMIN_LV4_CHALLENGES,
    ...MARKETING_LV4_CHALLENGES,
  }

  return level === 4 ? (lv4Challenges[taskId] ?? null) : (lv3Challenges[taskId] ?? null)
}

/* ---------- Difficulty: the pass line, and the task itself ----------
 * The candidate picks the difficulty and can change it at any time. Here it moves what counts
 * as a pass; taskDifficulty.ts changes the task (쉬움: steps and one trap option fewer,
 * 어려움: one more condition and no helpers). The competency scores are worked out the same
 * way in every mode, so an easy-mode certificate does not show inflated numbers.
 */

export interface DifficultyModeProfile {
  id: DifficultyMode
  label: string
  /** One line on what changes, for the picker. */
  summary: string
}

export const DIFFICULTY_MODES: Record<DifficultyMode, DifficultyModeProfile> = {
  easy: {
    id: 'easy',
    label: '쉬움',
    summary: '과제마다 풀이 순서를 보여 주고 함정 선택지 하나를 빼요. 글자 수·조건 기준도 낮추고 레벨 추가 미션은 선택이에요.',
  },
  normal: {
    id: 'normal',
    label: '보통',
    summary: '직급에 맞춘 기본 채점 기준이에요.',
  },
  hard: {
    id: 'hard',
    label: '어려움',
    summary: '과제마다 조건이 하나 늘고 팁·계산식·계산기·표 표시를 숨겨요. 글자 수 기준을 올리고 최선의 선택지만 인정해요.',
  },
}

export const DIFFICULTY_MODE_LIST: DifficultyModeProfile[] = [
  DIFFICULTY_MODES.easy,
  DIFFICULTY_MODES.normal,
  DIFFICULTY_MODES.hard,
]

export function isDifficultyMode(value: unknown): value is DifficultyMode {
  return value === 'easy' || value === 'normal' || value === 'hard'
}

export function getDifficultyMode(mode: DifficultyMode | undefined | null): DifficultyModeProfile {
  return DIFFICULTY_MODES[mode ?? 'normal'] ?? DIFFICULTY_MODES.normal
}

/** What a submission must reach to pass, at this level and difficulty. */
export interface PassRules {
  level: CompetencyLevel
  mode: DifficultyMode
  /** Own-word characters the rationale needs. */
  minRationaleLength: number
  /** Share of the task's constraints the answer must address. */
  constraintShare: number
  /** Target-selection accuracy (%) a sales screening needs. */
  targetAccuracyPct: number
  /** The B2B margin floor (%): a business rule from the brief, the same in every mode. */
  b2bTargetMarginPct: number
  /** How far (%p) a retail ROI may be from the right figure. */
  retailRoiTolerancePct: number
  /** Whether the LV.3/4 mission must be covered to pass (always counts toward scores). */
  missionRequired: boolean
  /** Whether a defensible but weaker option ('ok') passes the decision check. */
  acceptOkOption: boolean
}

const BASE_CONSTRAINT_SHARE: Record<CompetencyLevel, number> = { 1: 1 / 3, 2: 1 / 2, 3: 2 / 3, 4: 1 }
const BASE_TARGET_ACCURACY: Record<CompetencyLevel, number> = { 1: 60, 2: 67, 3: 85, 4: 100 }

export function getPassRules(level: CompetencyLevel, mode: DifficultyMode | undefined | null = 'normal'): PassRules {
  const base = getLevelDifficultyConfig(level)
  const m: DifficultyMode = isDifficultyMode(mode) ? mode : 'normal'
  const share = BASE_CONSTRAINT_SHARE[level] ?? BASE_CONSTRAINT_SHARE[1]
  const accuracy = BASE_TARGET_ACCURACY[level] ?? BASE_TARGET_ACCURACY[1]
  if (m === 'easy') {
    return {
      level,
      mode: m,
      minRationaleLength: Math.round(base.minRationaleLength * 0.6),
      constraintShare: Math.max(1 / 4, share / 2),
      targetAccuracyPct: Math.max(50, accuracy - 15),
      b2bTargetMarginPct: base.b2bTargetMarginPct,
      retailRoiTolerancePct: Number((base.retailRoiTolerancePct * 2).toFixed(2)),
      missionRequired: false,
      acceptOkOption: true,
    }
  }
  if (m === 'hard') {
    return {
      level,
      mode: m,
      minRationaleLength: Math.round(base.minRationaleLength * 1.4),
      constraintShare: Math.min(1, share + 1 / 4),
      targetAccuracyPct: Math.min(100, accuracy + 10),
      b2bTargetMarginPct: base.b2bTargetMarginPct,
      retailRoiTolerancePct: Number(Math.max(0.3, base.retailRoiTolerancePct * 0.5).toFixed(2)),
      missionRequired: true,
      acceptOkOption: false,
    }
  }
  return {
    level,
    mode: m,
    minRationaleLength: base.minRationaleLength,
    constraintShare: share,
    targetAccuracyPct: accuracy,
    b2bTargetMarginPct: base.b2bTargetMarginPct,
    retailRoiTolerancePct: base.retailRoiTolerancePct,
    missionRequired: true,
    acceptOkOption: level <= 2,
  }
}

import type { TaskSubmission, TrackId } from './types.ts'

/*
 * The sales tracks' dirty CSVs as the candidate receives them: raw cells only. What is wrong
 * with each row (its diagnosis, the cleaned figures) and which rows are the answer live on the
 * server (salesHelpers.server.ts, answerKeys.server.ts). The server sends the diagnosis with the
 * workday below 어려움 only, so the page shows it as a helper and the bundle never holds it.
 */
export interface CrmLeadRow {
  rowKey: string
  lead_id: string
  company_name: string
  budget_krw: string
  decision_maker: string
  need_score: number
  timeline: string
  estimated_cost: number
  status: string
}

export interface RetailAccountRow {
  rowKey: string
  account_id: string
  raw_account_id: string
  account_name: string
  monthly_sales: number
  return_qty: number
  stockout_rate: string
  promo_cost: number
  promo_revenue: number
  /** An empty repeat of another row's log: left out of the list to pick from. */
  isDuplicate?: boolean
}

/** A CRM row's diagnosis (server-sent helper). */
export interface CrmLeadHelper {
  normalized_budget: number | null
  anomalyType?: 'missing' | 'unit' | 'duplicate' | 'low-bant'
  anomalyNote?: string
}

/** A retail row's diagnosis (server-sent helper). */
export interface RetailAccountHelper {
  clean_return_qty: number
  numeric_stockout: number | null
  anomalyTypes: Array<'typo' | 'negative-return' | 'missing-stockout' | 'churn-risk' | 'negative-roi' | 'duplicate'>
  anomalyNote?: string
}

/** The marked-up views of the two sales tables (each row's diagnosis), keyed by rowKey. The server sends a track's own
 *  table only, and only below 어려움 (WorkdayState.salesHelpers). */
export interface SalesTableHelpers {
  crm?: Record<string, CrmLeadHelper>
  retail?: Record<string, RetailAccountHelper>
}

export const CRM_LEADS_DIRTY: CrmLeadRow[] = [
  {
    rowKey: 'crm-101',
    lead_id: 'LD-101',
    company_name: '다온로지스틱스',
    budget_krw: '50000000',
    decision_maker: '김민수 대리(실무검토)',
    need_score: 64,
    timeline: '내년 상반기 검토',
    estimated_cost: 42_000_000,
    status: 'INFO_ONLY',
  },
  {
    rowKey: 'crm-102',
    lead_id: 'LD-102',
    company_name: '한빛테크',
    budget_krw: '8,000만원',
    decision_maker: '박준서 과장(구매결정권)',
    need_score: 92,
    timeline: '1개월 내 도입',
    estimated_cost: 52_000_000,
    status: 'HOT_LEAD',
  },
  {
    rowKey: 'crm-103',
    lead_id: 'LD-103',
    company_name: '케이원바이오',
    budget_krw: 'NaN',
    decision_maker: '이서진 팀장(예산협의)',
    need_score: 79,
    timeline: '이번 분기',
    estimated_cost: 45_000_000,
    status: 'PENDING_INFO',
  },
  {
    rowKey: 'crm-104',
    lead_id: 'LD-104',
    company_name: '넥스트리테일',
    budget_krw: '5,000만원',
    decision_maker: '박지훈 매니저(권한없음)',
    need_score: 55,
    timeline: '미정(TBD)',
    estimated_cost: 46_000_000,
    status: 'QUALIFYING',
  },
  {
    rowKey: 'crm-105',
    lead_id: 'LD-105',
    company_name: '우주전자부품',
    budget_krw: '5000',
    decision_maker: '정우성 주임(자료수집)',
    need_score: 48,
    timeline: '미정(TBD)',
    estimated_cost: 44_000_000,
    status: 'COLD',
  },
  {
    rowKey: 'crm-106',
    lead_id: 'LD-106',
    company_name: '에이펙스정밀',
    budget_krw: '6500',
    decision_maker: '최은지 이사(최종승인)',
    need_score: 88,
    timeline: '2개월 내 도입',
    estimated_cost: 44_000_000,
    status: 'HOT_LEAD',
  },
  {
    rowKey: 'crm-107',
    lead_id: 'LD-107',
    company_name: '그린패키징',
    budget_krw: '72000000',
    decision_maker: '',
    need_score: 74,
    timeline: '이번 분기',
    estimated_cost: 49_000_000,
    status: 'INCOMPLETE',
  },
  {
    rowKey: 'crm-108',
    lead_id: 'LD-108',
    company_name: '세진푸드테크',
    budget_krw: '38000000',
    decision_maker: '오현주 팀장(결정권)',
    need_score: 81,
    timeline: '1개월 내 도입',
    estimated_cost: 36_000_000,
    status: 'LOW_MARGIN',
  },
  {
    rowKey: 'crm-109',
    lead_id: 'LD-109',
    company_name: '솔리드모빌리티',
    budget_krw: '120000000',
    decision_maker: '강태호 본부장(예산권)',
    need_score: 95,
    timeline: '이번 분기 확정',
    estimated_cost: 81_000_000,
    status: 'HOT_LEAD',
  },
  {
    rowKey: 'crm-110',
    lead_id: 'LD-110',
    company_name: '한빛테크',
    budget_krw: '80000000',
    decision_maker: '박준서 과장(구매결정권)',
    need_score: 92,
    timeline: '1개월 내 도입',
    estimated_cost: 52_000_000,
    status: 'DUPLICATE',
  },
  {
    rowKey: 'crm-111',
    lead_id: 'LD-111',
    company_name: '블루웨이브커머스',
    budget_krw: '25000000',
    decision_maker: '조민지 사원(리서치)',
    need_score: 35,
    timeline: '내년 하반기',
    estimated_cost: 29_000_000,
    status: 'DISQUALIFIED',
  },
  {
    rowKey: 'crm-112',
    lead_id: 'LD-112',
    company_name: '마루건축시스템',
    budget_krw: '',
    decision_maker: '서지훈 실장(결정권)',
    need_score: 68,
    timeline: '다음 분기',
    estimated_cost: 41_000_000,
    status: 'INCOMPLETE',
  },
  {
    rowKey: 'crm-113',
    lead_id: 'LD-113',
    company_name: '코어메디컬',
    budget_krw: '46000000',
    decision_maker: '유재현 과장(검토)',
    need_score: 52,
    timeline: '미정(TBD)',
    estimated_cost: 39_000_000,
    status: 'NURTURE',
  },
  {
    rowKey: 'crm-114',
    lead_id: 'LD-114',
    company_name: '비전이엔씨',
    budget_krw: '58000000',
    decision_maker: '배수민 팀장(실무)',
    need_score: 61,
    timeline: '6개월 이후',
    estimated_cost: 48_000_000,
    status: 'NURTURE',
  },
]

export const RETAIL_ACCOUNTS_DIRTY: RetailAccountRow[] = [
  {
    rowKey: 'ret-01',
    account_id: 'ACC-01',
    raw_account_id: 'ACC-01',
    account_name: 'A마트',
    monthly_sales: 48_000_000,
    return_qty: 14,
    stockout_rate: '2.1%',
    promo_cost: 5_000_000,
    promo_revenue: 9_000_000,
  },
  {
    rowKey: 'ret-02',
    account_id: 'ACC-02',
    raw_account_id: ' acc-02 ',
    account_name: 'B유통',
    monthly_sales: 86_000_000,
    return_qty: 19,
    stockout_rate: '19.8%',
    promo_cost: 6_000_000,
    promo_revenue: 15_600_000,
  },
  {
    rowKey: 'ret-03',
    account_id: 'ACC-03',
    raw_account_id: 'ACC-03',
    account_name: 'C몰',
    monthly_sales: 39_000_000,
    return_qty: 8,
    stockout_rate: '3.4%',
    promo_cost: 4_000_000,
    promo_revenue: 7_200_000,
  },
  {
    rowKey: 'ret-04',
    account_id: 'ACC-04',
    raw_account_id: 'ACC-04',
    account_name: 'D리빙',
    monthly_sales: 42_000_000,
    return_qty: -12,
    stockout_rate: '4.0%',
    promo_cost: 12_000_000,
    promo_revenue: 7_800_000,
  },
  {
    rowKey: 'ret-05',
    account_id: 'ACC-05',
    raw_account_id: 'ACC-05',
    account_name: 'E리테일',
    monthly_sales: 54_000_000,
    return_qty: 11,
    stockout_rate: '22.4%',
    promo_cost: 4_000_000,
    promo_revenue: 9_200_000,
  },
  {
    rowKey: 'ret-06',
    account_id: 'ACC-06',
    raw_account_id: 'ACC-06',
    account_name: 'F리테일',
    monthly_sales: 31_000_000,
    return_qty: 6,
    stockout_rate: 'NaN',
    promo_cost: 3_000_000,
    promo_revenue: 5_100_000,
  },
  {
    rowKey: 'ret-07',
    account_id: 'ACC-07',
    raw_account_id: 'Acc-07',
    account_name: 'G홈마트',
    monthly_sales: 29_000_000,
    return_qty: 9,
    stockout_rate: '2.8%',
    promo_cost: 3_000_000,
    promo_revenue: 5_400_000,
  },
  {
    rowKey: 'ret-08',
    account_id: 'ACC-08',
    raw_account_id: 'ACC-08',
    account_name: 'H백화점몰',
    monthly_sales: 35_000_000,
    return_qty: 15,
    stockout_rate: '3.9%',
    promo_cost: 9_000_000,
    promo_revenue: 6_300_000,
  },
  {
    rowKey: 'ret-09',
    account_id: 'ACC-09',
    raw_account_id: 'ACC-09',
    account_name: 'I스토어',
    monthly_sales: 27_000_000,
    return_qty: -5,
    stockout_rate: '1.9%',
    promo_cost: 2_000_000,
    promo_revenue: 4_400_000,
  },
  {
    rowKey: 'ret-10',
    account_id: 'ACC-10',
    raw_account_id: 'ACC-10',
    account_name: 'J마켓',
    monthly_sales: 33_000_000,
    return_qty: 7,
    stockout_rate: 'NaN',
    promo_cost: 2_000_000,
    promo_revenue: 6_000_000,
  },
  {
    rowKey: 'ret-11-dup',
    account_id: 'ACC-02',
    raw_account_id: 'acc-02 ',
    account_name: 'B유통 (미수집 중복로그)',
    monthly_sales: 0,
    return_qty: 0,
    stockout_rate: 'NaN',
    promo_cost: 0,
    promo_revenue: 0,
    isDuplicate: true,
  },
  {
    rowKey: 'ret-12-dup',
    account_id: 'ACC-04',
    raw_account_id: 'acc-04 ',
    account_name: 'D리빙 (구버전 중복로그)',
    monthly_sales: 0,
    return_qty: -2,
    stockout_rate: 'NaN',
    promo_cost: 0,
    promo_revenue: 0,
    isDuplicate: true,
  },
]

export function calculateMarginPct(proposedPrice: number, cost: number): number {
  if (!Number.isFinite(proposedPrice) || proposedPrice <= 0) return 0
  return ((proposedPrice - cost) / proposedPrice) * 100
}

export function calculatePromoRoiPct(promoRevenue: number, promoCost: number): number {
  if (!Number.isFinite(promoCost) || promoCost <= 0) return 0
  return ((promoRevenue - promoCost) / promoCost) * 100
}

export function gradeTargetSelection(
  selectedIds: string[],
  groundTruthIds: string[],
): {
  accuracyPct: number
  hits: string[]
  missed: string[]
  falsePositives: string[]
  denominator: number
} {
  const uniqueSelected = Array.from(new Set(selectedIds))
  const truthSet = new Set(groundTruthIds)
  const hits = uniqueSelected.filter((id) => truthSet.has(id))
  const falsePositives = uniqueSelected.filter((id) => !truthSet.has(id))
  const missed = groundTruthIds.filter((id) => !uniqueSelected.includes(id))

  if (groundTruthIds.length === 0) {
    return { accuracyPct: 100, hits, missed, falsePositives, denominator: 0 }
  }
  // Intuitive accuracy: hits / max(selected count, ground-truth count).
  // E.g. 2 right + 1 wrong out of 3 => 2/3 = 67%; selecting extra items increases the denominator to prevent spam-selecting.
  const denominator = Math.max(uniqueSelected.length, groundTruthIds.length)
  const accuracyPct = denominator > 0 ? Math.round((hits.length / denominator) * 100) : 0
  return { accuracyPct, hits, missed, falsePositives, denominator }
}

export function formatKrwShort(amount: number): string {
  if (Math.abs(amount) >= 100_000_000) {
    return `${(amount / 100_000_000).toFixed(2).replace(/\.00$/, '')}억 원`
  }
  if (Math.abs(amount) >= 10_000) {
    return `${Math.round(amount / 10_000).toLocaleString()}만 원`
  }
  return `${amount.toLocaleString()}원`
}

export function computeSalesCertificateMetrics(
  trackId: TrackId,
  submissions: Record<string, TaskSubmission[]>,
): {
  targetSelectionRate: string
  targetSubText: string
  profitabilityLabel: 'PASS' | 'FAIL'
  profitabilityDetail: string
  crisisLogicScore: number
} {
  const allSubs = Object.values(submissions).flat()
  const latestByTask = Object.fromEntries(
    Object.entries(submissions)
      .filter(([, list]) => list.length > 0)
      .map(([taskId, list]) => [taskId, list[list.length - 1]]),
  )

  const targetSub = Object.values(latestByTask).find(
    (s) => typeof s.salesEval?.targetAccuracyPct === 'number',
  )
  const targetRate = targetSub?.salesEval?.targetAccuracyPct
  const targetSelectionRate = typeof targetRate === 'number' ? `${targetRate}%` : '100%'
  // A skipped task keeps its redacted grading, which carries counts but no ids
  const truthCount =
    targetSub?.salesEval?.groundTruthTargetIds?.length ??
    (targetSub?.salesEval?.targetHitCount !== undefined
      ? targetSub.salesEval.targetHitCount + (targetSub.salesEval.targetMissedCount ?? 0)
      : undefined)
  const targetSubText = truthCount ? `정답 ${truthCount}곳 기준 일치` : '데이터 정리·선별 완료'

  if (trackId === 'sales-b2b') {
    const twistSub = latestByTask['sales-b2b-03'] ?? latestByTask['sales-b2b-02']
    const marginVal = twistSub?.salesEval?.calculatedMarginPct
    const marginOk = twistSub?.salesEval?.marginPassed ?? true
    const crisisScore =
      latestByTask['sales-b2b-03']?.review.scores.designRationale ??
      allSubs[allSubs.length - 1]?.review.scores.designRationale ??
      85

    return {
      targetSelectionRate,
      targetSubText,
      profitabilityLabel: marginOk ? 'PASS' : 'FAIL',
      profitabilityDetail:
        typeof marginVal === 'number'
          ? `최종 마진율 ${marginVal.toFixed(1)}% (기준 ≥ 25%)`
          : '목표 마진율 25% 이상 준수',
      crisisLogicScore: crisisScore,
    }
  }

  const roiSub = latestByTask['sales-retail-02']
  const roiVal = roiSub?.salesEval?.submittedRoiPct
  const roiOk = roiSub?.salesEval?.roiPassed ?? true
  const crisisScore =
    latestByTask['sales-retail-03']?.review.scores.designRationale ??
    allSubs[allSubs.length - 1]?.review.scores.designRationale ??
    85

  return {
    targetSelectionRate,
    targetSubText,
    profitabilityLabel: roiOk ? 'PASS' : 'FAIL',
    profitabilityDetail:
      typeof roiVal === 'number'
        ? `정제 순 판촉 ROI ${roiVal >= 0 ? '+' : ''}${roiVal.toFixed(1)}% (${roiOk ? '허용 범위 안' : '허용 범위 밖'})`
        : '순 판촉 ROI 검증 완료',
    crisisLogicScore: crisisScore,
  }
}

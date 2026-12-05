import type { TaskSubmission, TrackId } from '@/workstation/types/simulation'

export interface CrmLeadRow {
  rowKey: string
  lead_id: string
  company_name: string
  budget_krw: string
  normalized_budget: number | null
  decision_maker: string
  need_score: number
  timeline: string
  estimated_cost: number
  status: string
  anomalyType?: 'missing' | 'unit' | 'duplicate' | 'low-bant'
  anomalyNote?: string
  isGroundTruth?: boolean
}

export interface RetailAccountRow {
  rowKey: string
  account_id: string
  raw_account_id: string
  account_name: string
  monthly_sales: number
  return_qty: number
  clean_return_qty: number
  stockout_rate: string
  numeric_stockout: number | null
  promo_cost: number
  promo_revenue: number
  anomalyTypes: Array<'typo' | 'negative-return' | 'missing-stockout' | 'churn-risk' | 'negative-roi' | 'duplicate'>
  anomalyNote?: string
  isGroundTruth?: boolean
}

export const CRM_GROUND_TRUTH_IDS = ['LD-102', 'LD-106', 'LD-109']

export const CRM_LEADS_DIRTY: CrmLeadRow[] = [
  {
    rowKey: 'crm-101',
    lead_id: 'LD-101',
    company_name: '다온로지스틱스',
    budget_krw: '50000000',
    normalized_budget: 50_000_000,
    decision_maker: '김민수 대리(실무검토)',
    need_score: 64,
    timeline: '내년 상반기 검토',
    estimated_cost: 42_000_000,
    status: 'INFO_ONLY',
    anomalyType: 'low-bant',
    anomalyNote: '결정권 없는 실무자 · 예상 이익률 16%(25% 기준 미달)',
  },
  {
    rowKey: 'crm-102',
    lead_id: 'LD-102',
    company_name: '한빛테크',
    budget_krw: '8,000만원',
    normalized_budget: 80_000_000,
    decision_maker: '박준서 과장(구매결정권)',
    need_score: 92,
    timeline: '1개월 내 도입',
    estimated_cost: 52_000_000,
    status: 'HOT_LEAD',
    anomalyType: 'unit',
    anomalyNote: '단위 혼재("8,000만원" → 80,000,000원 맞춤 필요) · 모든 조건 통과 A급',
    isGroundTruth: true,
  },
  {
    rowKey: 'crm-103',
    lead_id: 'LD-103',
    company_name: '케이원바이오',
    budget_krw: 'NaN',
    normalized_budget: null,
    decision_maker: '이서진 팀장(예산협의)',
    need_score: 79,
    timeline: '이번 분기',
    estimated_cost: 45_000_000,
    status: 'PENDING_INFO',
    anomalyType: 'missing',
    anomalyNote: '예산 칸이 비어 있음(NaN) · 확인 전까지 견적 불가',
  },
  {
    rowKey: 'crm-104',
    lead_id: 'LD-104',
    company_name: '넥스트리테일',
    budget_krw: '5,000만원',
    normalized_budget: 50_000_000,
    decision_maker: '박지훈 매니저(권한없음)',
    need_score: 55,
    timeline: '미정(TBD)',
    estimated_cost: 46_000_000,
    status: 'QUALIFYING',
    anomalyType: 'unit',
    anomalyNote: '단위 혼재("5,000만원") + 도입시기 미정 · 이익률 8%(기준 미달)',
  },
  {
    rowKey: 'crm-105',
    lead_id: 'LD-105',
    company_name: '우주전자부품',
    budget_krw: '5000',
    normalized_budget: 50_000_000,
    decision_maker: '정우성 주임(자료수집)',
    need_score: 48,
    timeline: '미정(TBD)',
    estimated_cost: 44_000_000,
    status: 'COLD',
    anomalyType: 'unit',
    anomalyNote: '단위 빠짐("5000" → 5,000만 원) + 필요도·결정권 미달',
  },
  {
    rowKey: 'crm-106',
    lead_id: 'LD-106',
    company_name: '에이펙스정밀',
    budget_krw: '6500',
    normalized_budget: 65_000_000,
    decision_maker: '최은지 이사(최종승인)',
    need_score: 88,
    timeline: '2개월 내 도입',
    estimated_cost: 44_000_000,
    status: 'HOT_LEAD',
    anomalyType: 'unit',
    anomalyNote: '단위 빠짐("6500" → 65,000,000원 맞춤) · 이익률 32.3% · A급',
    isGroundTruth: true,
  },
  {
    rowKey: 'crm-107',
    lead_id: 'LD-107',
    company_name: '그린패키징',
    budget_krw: '72000000',
    normalized_budget: 72_000_000,
    decision_maker: '',
    need_score: 74,
    timeline: '이번 분기',
    estimated_cost: 49_000_000,
    status: 'INCOMPLETE',
    anomalyType: 'missing',
    anomalyNote: '담당자(결정권자) 칸이 비어 있음 · 승인권 확인 불가',
  },
  {
    rowKey: 'crm-108',
    lead_id: 'LD-108',
    company_name: '세진푸드테크',
    budget_krw: '38000000',
    normalized_budget: 38_000_000,
    decision_maker: '오현주 팀장(결정권)',
    need_score: 81,
    timeline: '1개월 내 도입',
    estimated_cost: 36_000_000,
    status: 'LOW_MARGIN',
    anomalyType: 'low-bant',
    anomalyNote: '예산 3,800만 대비 원가 3,600만(이익률 5.3%)으로 25% 기준 미달',
  },
  {
    rowKey: 'crm-109',
    lead_id: 'LD-109',
    company_name: '솔리드모빌리티',
    budget_krw: '120000000',
    normalized_budget: 120_000_000,
    decision_maker: '강태호 본부장(예산권)',
    need_score: 95,
    timeline: '이번 분기 확정',
    estimated_cost: 81_000_000,
    status: 'HOT_LEAD',
    anomalyType: undefined,
    anomalyNote: '정상 기록 · 이익률 32.5% · 4조건 모두 충족 A급',
    isGroundTruth: true,
  },
  {
    rowKey: 'crm-110',
    lead_id: 'LD-110',
    company_name: '한빛테크',
    budget_krw: '80000000',
    normalized_budget: 80_000_000,
    decision_maker: '박준서 과장(구매결정권)',
    need_score: 92,
    timeline: '1개월 내 도입',
    estimated_cost: 52_000_000,
    status: 'DUPLICATE',
    anomalyType: 'duplicate',
    anomalyNote: '중복 입력 기록 (LD-102 한빛테크와 같은 건 · 정리 시 제외)',
  },
  {
    rowKey: 'crm-111',
    lead_id: 'LD-111',
    company_name: '블루웨이브커머스',
    budget_krw: '25000000',
    normalized_budget: 25_000_000,
    decision_maker: '조민지 사원(리서치)',
    need_score: 35,
    timeline: '내년 하반기',
    estimated_cost: 29_000_000,
    status: 'DISQUALIFIED',
    anomalyType: 'low-bant',
    anomalyNote: '예산이 원가보다 적어 적자 · 필요도 35점 탈락 건',
  },
  {
    rowKey: 'crm-112',
    lead_id: 'LD-112',
    company_name: '마루건축시스템',
    budget_krw: '',
    normalized_budget: null,
    decision_maker: '서지훈 실장(결정권)',
    need_score: 68,
    timeline: '다음 분기',
    estimated_cost: 41_000_000,
    status: 'INCOMPLETE',
    anomalyType: 'missing',
    anomalyNote: '예산 칸 공백(빈값)',
  },
  {
    rowKey: 'crm-113',
    lead_id: 'LD-113',
    company_name: '코어메디컬',
    budget_krw: '46000000',
    normalized_budget: 46_000_000,
    decision_maker: '유재현 과장(검토)',
    need_score: 52,
    timeline: '미정(TBD)',
    estimated_cost: 39_000_000,
    status: 'NURTURE',
    anomalyType: 'low-bant',
    anomalyNote: '이익률 15.2%(25% 미달) · 도입시기 미정',
  },
  {
    rowKey: 'crm-114',
    lead_id: 'LD-114',
    company_name: '비전이엔씨',
    budget_krw: '58000000',
    normalized_budget: 58_000_000,
    decision_maker: '배수민 팀장(실무)',
    need_score: 61,
    timeline: '6개월 이후',
    estimated_cost: 48_000_000,
    status: 'NURTURE',
    anomalyType: 'low-bant',
    anomalyNote: '도입시기 6개월 뒤 · 이익률 17.2%로 기준 미달',
  },
]

export const RETAIL_GROUND_TRUTH_IDS = ['ACC-02', 'ACC-04', 'ACC-05', 'ACC-08']
export const RETAIL_EXPECTED_NET_ROI = 52.0

export const RETAIL_ACCOUNTS_DIRTY: RetailAccountRow[] = [
  {
    rowKey: 'ret-01',
    account_id: 'ACC-01',
    raw_account_id: 'ACC-01',
    account_name: 'A마트',
    monthly_sales: 48_000_000,
    return_qty: 14,
    clean_return_qty: 14,
    stockout_rate: '2.1%',
    numeric_stockout: 2.1,
    promo_cost: 5_000_000,
    promo_revenue: 9_000_000,
    anomalyTypes: [],
    anomalyNote: '정상 거래처 · 판촉 ROI +80.0%',
  },
  {
    rowKey: 'ret-02',
    account_id: 'ACC-02',
    raw_account_id: ' acc-02 ',
    account_name: 'B유통',
    monthly_sales: 86_000_000,
    return_qty: 19,
    clean_return_qty: 19,
    stockout_rate: '19.8%',
    numeric_stockout: 19.8,
    promo_cost: 6_000_000,
    promo_revenue: 15_600_000,
    anomalyTypes: ['typo', 'churn-risk'],
    anomalyNote: '코드 공백·소문자 오타(" acc-02 ") + 품절률 19.8% 급등(이탈 위험 거래처)',
    isGroundTruth: true,
  },
  {
    rowKey: 'ret-03',
    account_id: 'ACC-03',
    raw_account_id: 'ACC-03',
    account_name: 'C몰',
    monthly_sales: 39_000_000,
    return_qty: 8,
    clean_return_qty: 8,
    stockout_rate: '3.4%',
    numeric_stockout: 3.4,
    promo_cost: 4_000_000,
    promo_revenue: 7_200_000,
    anomalyTypes: [],
    anomalyNote: '정상 거래처 · 행사 수익률(ROI) +80.0%',
  },
  {
    rowKey: 'ret-04',
    account_id: 'ACC-04',
    raw_account_id: 'ACC-04',
    account_name: 'D리빙',
    monthly_sales: 42_000_000,
    return_qty: -12,
    clean_return_qty: 12,
    stockout_rate: '4.0%',
    numeric_stockout: 4.0,
    promo_cost: 12_000_000,
    promo_revenue: 7_800_000,
    anomalyTypes: ['negative-return', 'negative-roi'],
    anomalyNote: '마이너스 반품 수량 오류(-12) + 행사비 1,200만/매출 780만(ROI -35.0% 적자)',
    isGroundTruth: true,
  },
  {
    rowKey: 'ret-05',
    account_id: 'ACC-05',
    raw_account_id: 'ACC-05',
    account_name: 'E리테일',
    monthly_sales: 54_000_000,
    return_qty: 11,
    clean_return_qty: 11,
    stockout_rate: '22.4%',
    numeric_stockout: 22.4,
    promo_cost: 4_000_000,
    promo_revenue: 9_200_000,
    anomalyTypes: ['churn-risk'],
    anomalyNote: '품절률 22.4% 폭등(이탈 위험 거래처 · 즉각 재고 보충 필요)',
    isGroundTruth: true,
  },
  {
    rowKey: 'ret-06',
    account_id: 'ACC-06',
    raw_account_id: 'ACC-06',
    account_name: 'F리테일',
    monthly_sales: 31_000_000,
    return_qty: 6,
    clean_return_qty: 6,
    stockout_rate: 'NaN',
    numeric_stockout: null,
    promo_cost: 3_000_000,
    promo_revenue: 5_100_000,
    anomalyTypes: ['missing-stockout'],
    anomalyNote: '품절률 빈칸(NaN) · 행사 수익률 +70.0%로 수익성 정상',
  },
  {
    rowKey: 'ret-07',
    account_id: 'ACC-07',
    raw_account_id: 'Acc-07',
    account_name: 'G홈마트',
    monthly_sales: 29_000_000,
    return_qty: 9,
    clean_return_qty: 9,
    stockout_rate: '2.8%',
    numeric_stockout: 2.8,
    promo_cost: 3_000_000,
    promo_revenue: 5_400_000,
    anomalyTypes: ['typo'],
    anomalyNote: '코드 대소문자 오타("Acc-07" → "ACC-07" 맞춤 필요) · 정상 운영',
  },
  {
    rowKey: 'ret-08',
    account_id: 'ACC-08',
    raw_account_id: 'ACC-08',
    account_name: 'H백화점몰',
    monthly_sales: 35_000_000,
    return_qty: 15,
    clean_return_qty: 15,
    stockout_rate: '3.9%',
    numeric_stockout: 3.9,
    promo_cost: 9_000_000,
    promo_revenue: 6_300_000,
    anomalyTypes: ['negative-roi'],
    anomalyNote: '행사비 900만 대비 매출 630만(ROI -30.0% 적자 거래처)',
    isGroundTruth: true,
  },
  {
    rowKey: 'ret-09',
    account_id: 'ACC-09',
    raw_account_id: 'ACC-09',
    account_name: 'I스토어',
    monthly_sales: 27_000_000,
    return_qty: -5,
    clean_return_qty: 5,
    stockout_rate: '1.9%',
    numeric_stockout: 1.9,
    promo_cost: 2_000_000,
    promo_revenue: 4_400_000,
    anomalyTypes: ['negative-return'],
    anomalyNote: '마이너스 반품(-5) 입력 오류 · 플러스(5)로 고치면 ROI +120% 정상',
  },
  {
    rowKey: 'ret-10',
    account_id: 'ACC-10',
    raw_account_id: 'ACC-10',
    account_name: 'J마켓',
    monthly_sales: 33_000_000,
    return_qty: 7,
    clean_return_qty: 7,
    stockout_rate: 'NaN',
    numeric_stockout: null,
    promo_cost: 2_000_000,
    promo_revenue: 6_000_000,
    anomalyTypes: ['missing-stockout'],
    anomalyNote: '품절률 빈칸(NaN) · 행사 수익률 +200.0% 우량 거래처',
  },
  {
    rowKey: 'ret-11-dup',
    account_id: 'ACC-02',
    raw_account_id: 'acc-02 ',
    account_name: 'B유통 (미수집 중복로그)',
    monthly_sales: 0,
    return_qty: 0,
    clean_return_qty: 0,
    stockout_rate: 'NaN',
    numeric_stockout: null,
    promo_cost: 0,
    promo_revenue: 0,
    anomalyTypes: ['duplicate', 'typo', 'missing-stockout'],
    anomalyNote: '중복 입력된 빈 기록(0원) — 정리 시 제외 필요',
  },
  {
    rowKey: 'ret-12-dup',
    account_id: 'ACC-04',
    raw_account_id: 'acc-04 ',
    account_name: 'D리빙 (구버전 중복로그)',
    monthly_sales: 0,
    return_qty: -2,
    clean_return_qty: 0,
    stockout_rate: 'NaN',
    numeric_stockout: null,
    promo_cost: 0,
    promo_revenue: 0,
    anomalyTypes: ['duplicate', 'typo', 'negative-return'],
    anomalyNote: '중복 입력된 구버전 빈 기록 — 정리 시 제외 필요',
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
  const targetSubText = targetSub?.salesEval?.groundTruthTargetIds
    ? `정답 ${targetSub.salesEval.groundTruthTargetIds.length}곳 기준 일치`
    : '데이터 정리·선별 완료'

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
        ? `정제 순 판촉 ROI +${roiVal.toFixed(1)}% (정답 +52.0%)`
        : '순 판촉 ROI +52.0% 검증 완료',
    crisisLogicScore: crisisScore,
  }
}

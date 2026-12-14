/**
 * SERVER ONLY. The diagnosis of every row of the sales tracks' dirty CSVs (salesData.ts holds
 * the raw cells). igno-workday sends it with the workday below 어려움, where the page shows it
 * as a helper; vite.config.ts refuses to bundle any *.server.ts file into the page.
 */
import type { SalesTableHelpers } from './salesData.ts'

export const SALES_TABLE_HELPERS: SalesTableHelpers = {
  crm: {
    'crm-101': { normalized_budget: 50_000_000, anomalyType: 'low-bant', anomalyNote: '결정권 없는 실무자 · 예상 이익률 16%(25% 기준 미달)' },
    'crm-102': { normalized_budget: 80_000_000, anomalyType: 'unit', anomalyNote: '단위 혼재("8,000만원" → 80,000,000원 맞춤 필요) · 모든 조건 통과 A급' },
    'crm-103': { normalized_budget: null, anomalyType: 'missing', anomalyNote: '예산 칸이 비어 있음(NaN) · 확인 전까지 견적 불가' },
    'crm-104': { normalized_budget: 50_000_000, anomalyType: 'unit', anomalyNote: '단위 혼재("5,000만원") + 도입시기 미정 · 이익률 8%(기준 미달)' },
    'crm-105': { normalized_budget: 50_000_000, anomalyType: 'unit', anomalyNote: '단위 빠짐("5000" → 5,000만 원) + 필요도·결정권 미달' },
    'crm-106': { normalized_budget: 65_000_000, anomalyType: 'unit', anomalyNote: '단위 빠짐("6500" → 65,000,000원 맞춤) · 이익률 32.3% · A급' },
    'crm-107': { normalized_budget: 72_000_000, anomalyType: 'missing', anomalyNote: '담당자(결정권자) 칸이 비어 있음 · 승인권 확인 불가' },
    'crm-108': { normalized_budget: 38_000_000, anomalyType: 'low-bant', anomalyNote: '예산 3,800만 대비 원가 3,600만(이익률 5.3%)으로 25% 기준 미달' },
    'crm-109': { normalized_budget: 120_000_000, anomalyType: undefined, anomalyNote: '정상 기록 · 이익률 32.5% · 4조건 모두 충족 A급' },
    'crm-110': { normalized_budget: 80_000_000, anomalyType: 'duplicate', anomalyNote: '중복 입력 기록 (LD-102 한빛테크와 같은 건 · 정리 시 제외)' },
    'crm-111': { normalized_budget: 25_000_000, anomalyType: 'low-bant', anomalyNote: '예산이 원가보다 적어 적자 · 필요도 35점 탈락 건' },
    'crm-112': { normalized_budget: null, anomalyType: 'missing', anomalyNote: '예산 칸 공백(빈값)' },
    'crm-113': { normalized_budget: 46_000_000, anomalyType: 'low-bant', anomalyNote: '이익률 15.2%(25% 미달) · 도입시기 미정' },
    'crm-114': { normalized_budget: 58_000_000, anomalyType: 'low-bant', anomalyNote: '도입시기 6개월 뒤 · 이익률 17.2%로 기준 미달' },
  },
  retail: {
    'ret-01': { clean_return_qty: 14, numeric_stockout: 2.1, anomalyTypes: [], anomalyNote: '정상 거래처 · 판촉 ROI +80.0%' },
    'ret-02': { clean_return_qty: 19, numeric_stockout: 19.8, anomalyTypes: ['typo', 'churn-risk'], anomalyNote: '코드 공백·소문자 오타(" acc-02 ") + 품절률 19.8% 급등(이탈 위험 거래처)' },
    'ret-03': { clean_return_qty: 8, numeric_stockout: 3.4, anomalyTypes: [], anomalyNote: '정상 거래처 · 행사 수익률(ROI) +80.0%' },
    'ret-04': { clean_return_qty: 12, numeric_stockout: 4.0, anomalyTypes: ['negative-return', 'negative-roi'], anomalyNote: '마이너스 반품 수량 오류(-12) + 행사비 1,200만/매출 780만(ROI -35.0% 적자)' },
    'ret-05': { clean_return_qty: 11, numeric_stockout: 22.4, anomalyTypes: ['churn-risk'], anomalyNote: '품절률 22.4% 폭등(이탈 위험 거래처 · 즉각 재고 보충 필요)' },
    'ret-06': { clean_return_qty: 6, numeric_stockout: null, anomalyTypes: ['missing-stockout'], anomalyNote: '품절률 빈칸(NaN) · 행사 수익률 +70.0%로 수익성 정상' },
    'ret-07': { clean_return_qty: 9, numeric_stockout: 2.8, anomalyTypes: ['typo'], anomalyNote: '코드 대소문자 오타("Acc-07" → "ACC-07" 맞춤 필요) · 정상 운영' },
    'ret-08': { clean_return_qty: 15, numeric_stockout: 3.9, anomalyTypes: ['negative-roi'], anomalyNote: '행사비 900만 대비 매출 630만(ROI -30.0% 적자 거래처)' },
    'ret-09': { clean_return_qty: 5, numeric_stockout: 1.9, anomalyTypes: ['negative-return'], anomalyNote: '마이너스 반품(-5) 입력 오류 · 플러스(5)로 고치면 ROI +120% 정상' },
    'ret-10': { clean_return_qty: 7, numeric_stockout: null, anomalyTypes: ['missing-stockout'], anomalyNote: '품절률 빈칸(NaN) · 행사 수익률 +200.0% 우량 거래처' },
    'ret-11-dup': { clean_return_qty: 0, numeric_stockout: null, anomalyTypes: ['duplicate', 'typo', 'missing-stockout'], anomalyNote: '중복 입력된 빈 기록(0원), 정리 시 제외 필요' },
    'ret-12-dup': { clean_return_qty: 0, numeric_stockout: null, anomalyTypes: ['duplicate', 'typo', 'negative-return'], anomalyNote: '중복 입력된 구버전 빈 기록, 정리 시 제외 필요' },
  },
}

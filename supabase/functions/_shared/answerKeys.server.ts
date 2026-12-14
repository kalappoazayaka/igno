/**
 * SERVER ONLY: the answer keys.
 *
 * Which decision option is right, which rows are the answer, the figure a task works out to
 * and the entrance exam's answers live here and nowhere else. igno-workday and the Deno tests
 * import this file; the page never does (vite.config.ts refuses to bundle any *.server.ts
 * file), so the answers are not in the site's JavaScript. The page learns an answer only from
 * the server, once it may: after an exam question is answered, or once a task is closed.
 */
import type { TaskScenario } from './types.ts'

/* ---------- Decision options ----------
 * Each option is the recommended move (best), a defensible but weaker one (ok) or a known
 * anti-pattern (avoid: guessing instead of asking, passing the decision on, breaking specs).
 */
export type OptionQuality = 'best' | 'ok' | 'avoid'

const ADMIN_OPTION_QUALITY: Record<string, OptionQuality> = {
  'fa1-a': 'best', 'fa1-b': 'avoid', 'fa1-c': 'best',
  'fa2-a': 'best', 'fa2-b': 'avoid', 'fa2-c': 'avoid',
  'fa3-a': 'best', 'fa3-b': 'avoid', 'fa3-c': 'avoid',
  'fa4-a': 'best', 'fa4-b': 'avoid',
  'fp1-a': 'best', 'fp1-b': 'avoid', 'fp1-c': 'best',
  'fp2-a': 'best', 'fp2-b': 'avoid', 'fp2-c': 'avoid',
  'fp3-a': 'best', 'fp3-b': 'avoid', 'fp3-c': 'avoid',
  'fp4-a': 'best', 'fp4-b': 'avoid',
  'hr1-a': 'best', 'hr1-b': 'avoid', 'hr1-c': 'best',
  'hr2-a': 'best', 'hr2-b': 'avoid', 'hr2-c': 'avoid',
  'hr3-a': 'best', 'hr3-b': 'avoid', 'hr3-c': 'avoid',
  'hr4-a': 'best', 'hr4-b': 'avoid',
  'ga1-a': 'best', 'ga1-b': 'avoid', 'ga1-c': 'best',
  'ga2-a': 'best', 'ga2-b': 'avoid', 'ga2-c': 'avoid',
  'ga3-a': 'best', 'ga3-b': 'avoid', 'ga3-c': 'avoid',
  'ga4-a': 'best', 'ga4-b': 'avoid',
}

const MARKETING_OPTION_QUALITY: Record<string, OptionQuality> = {
  'mp1-a': 'best', 'mp1-b': 'avoid', 'mp1-c': 'avoid',
  'mp2-a': 'best', 'mp2-b': 'avoid', 'mp2-c': 'best',
  'mp3-a': 'best', 'mp3-b': 'avoid', 'mp3-c': 'avoid',
  'mp4-a': 'best', 'mp4-b': 'avoid', 'mp4-c': 'avoid',
  'mb1-a': 'best', 'mb1-b': 'avoid', 'mb1-c': 'best',
  'mb2-a': 'best', 'mb2-b': 'avoid', 'mb2-c': 'best',
  'mb3-a': 'best', 'mb3-b': 'avoid', 'mb3-c': 'avoid',
  'mb4-a': 'best', 'mb4-b': 'avoid', 'mb4-c': 'avoid',
  'mc1-a': 'best', 'mc1-b': 'avoid', 'mc1-c': 'best',
  'mc2-a': 'best', 'mc2-b': 'avoid', 'mc2-c': 'avoid',
  'mc3-a': 'best', 'mc3-b': 'avoid', 'mc3-c': 'avoid',
  'mc4-a': 'best', 'mc4-b': 'avoid',
  'ma1-a': 'best', 'ma1-b': 'avoid', 'ma1-c': 'best',
  'ma2-a': 'best', 'ma2-b': 'avoid', 'ma2-c': 'avoid',
  'ma3-a': 'best', 'ma3-b': 'avoid', 'ma3-c': 'avoid',
  'ma4-a': 'best', 'ma4-b': 'avoid',
}

export const OPTION_QUALITY: Record<string, OptionQuality> = {
  // UI/UX
  'ux1-a': 'best', 'ux1-b': 'best', 'ux1-c': 'avoid',
  'ux2-a': 'best', 'ux2-b': 'ok', 'ux2-c': 'avoid',
  'ux3-a': 'best', 'ux3-b': 'avoid', 'ux3-c': 'avoid',
  'ux4-a': 'best', 'ux4-b': 'avoid',
  // Brand
  'br1-a': 'best', 'br1-b': 'best', 'br1-c': 'avoid',
  'br2-a': 'best', 'br2-b': 'ok', 'br2-c': 'avoid',
  'br3-a': 'best', 'br3-b': 'avoid', 'br3-c': 'avoid',
  'br4-a': 'best', 'br4-b': 'avoid',
  // Content
  'ct1-a': 'best', 'ct1-b': 'best', 'ct1-c': 'avoid',
  'ct2-a': 'best', 'ct2-b': 'ok', 'ct2-c': 'avoid',
  'ct3-a': 'best', 'ct3-b': 'avoid', 'ct3-c': 'avoid',
  'ct4-a': 'best', 'ct4-b': 'avoid',
  // Sales B2B
  'sb1-a': 'best', 'sb1-b': 'avoid', 'sb1-c': 'best',
  'sb2-a': 'best', 'sb2-b': 'avoid', 'sb2-c': 'avoid',
  'sb3-a': 'best', 'sb3-b': 'avoid', 'sb3-c': 'avoid',
  'sb4-a': 'best', 'sb4-b': 'avoid',
  // Sales retail
  'sr1-a': 'best', 'sr1-b': 'avoid', 'sr1-c': 'best',
  'sr2-a': 'best', 'sr2-b': 'avoid', 'sr2-c': 'avoid',
  'sr3-a': 'best', 'sr3-b': 'avoid', 'sr3-c': 'avoid',
  'sr4-a': 'best', 'sr4-b': 'avoid',
  // 경영·사무
  ...ADMIN_OPTION_QUALITY,
  // 마케팅·광고
  ...MARKETING_OPTION_QUALITY,
}


export function optionQuality(optionId: string): OptionQuality {
  return OPTION_QUALITY[optionId] ?? 'ok'
}

/** 쉬움 takes one trap option out, only where another remains (so a wrong choice is still possible). */
export function easyRemovedOptionId(task: Pick<TaskScenario, 'options'>): string | null {
  const avoid = task.options.filter((o) => optionQuality(o.id) === 'avoid')
  return avoid.length >= 2 ? avoid[avoid.length - 1].id : null
}

/* ---------- Rows to pick (inputMode 'select-targets') ---------- */

/** P2P 12건 중 그대로 지급·공제하면 안 되는 건: 단가·수량·사업자번호 불일치, 지연발급, 불공제, 중복 청구. */
export const FINANCE_P2P_FLAGGED_IDS = ['P2P-02', 'P2P-03', 'P2P-04', 'P2P-05', 'P2P-06', 'P2P-11']

/** 차이 ≥ 10백만 원이면서 차이율 ≥ 5%인 계정. */
export const FPA_VARIANCE_IDS = ['PL-01', 'PL-02', 'PL-03']

/** 11월 입·퇴사자 중 오늘 조치가 필요한 사람. */
export const HR_ACTION_IDS = ['HR-02', 'HR-03', 'HR-04', 'HR-05', 'HR-07']

/** 11월 법인카드 12건 중 반려·소명·환수 대상. */
export const GA_CARD_FLAGGED_IDS = ['CD-03', 'CD-04', 'CD-05', 'CD-09', 'CD-11', 'CD-12']

/** 보존연한이 지나 폐기 절차에 올릴 수 있는 문서 박스. */
export const GA_DISPOSABLE_BOX_IDS = ['BX-01', 'BX-04', 'BX-05', 'BX-07']

/** 2주차 UTM 12개 중 사내 표준(소문자·언더바·필수 3종)이나 랜딩 상태를 어긴 링크. */
export const PERFORMANCE_UTM_FLAGGED_IDS = ['UTM-03', 'UTM-04', 'UTM-07', 'UTM-09', 'UTM-10', 'UTM-12']

/** 카피 10줄 중 실증 근거 없는 최상급·단정 표현이나 의약품 오인 표현. */
export const BRAND_COPY_FLAGGED_IDS = ['CP-02', 'CP-03', 'CP-04', 'CP-07', 'CP-10']

/** 인플루언서 시안 8건 중 경제적 이해관계 표시가 지침에 어긋난 건. */
export const BRAND_INFLUENCER_FLAGGED_IDS = ['IF-02', 'IF-04', 'IF-06', 'IF-07']

/** 장바구니 이탈 후보 12명 중 발송 모수에서 빼야 할 고객. */
export const CRM_EXCLUDED_IDS = ['CU-02', 'CU-03', 'CU-04', 'CU-05', 'CU-06', 'CU-10']

/** 발송 전 검수표 9개 항목 중 통과하지 못한 항목. */
export const CRM_QA_FAILED_IDS = ['QA-03', 'QA-05', 'QA-06', 'QA-09']

/** RFP 10개 항목 중 질의서로 확인해야 할 항목. */
export const AGENCY_RFP_QUERY_IDS = ['RFP-03', 'RFP-04', 'RFP-07', 'RFP-08']

export const CRM_GROUND_TRUTH_IDS = ['LD-102', 'LD-106', 'LD-109']

export const RETAIL_GROUND_TRUTH_IDS = ['ACC-02', 'ACC-04', 'ACC-05', 'ACC-08']

/** The rows each select-targets task is graded against, by task id. */
export const TARGET_KEYS: Record<string, string[]> = {
  'admin-finance-01': FINANCE_P2P_FLAGGED_IDS,
  'admin-fpa-01': FPA_VARIANCE_IDS,
  'admin-hr-01': HR_ACTION_IDS,
  'admin-ga-01': GA_CARD_FLAGGED_IDS,
  'admin-ga-04': GA_DISPOSABLE_BOX_IDS,
  'mkt-performance-02': PERFORMANCE_UTM_FLAGGED_IDS,
  'mkt-brand-01': BRAND_COPY_FLAGGED_IDS,
  'mkt-brand-02': BRAND_INFLUENCER_FLAGGED_IDS,
  'mkt-crm-01': CRM_EXCLUDED_IDS,
  'mkt-crm-04': CRM_QA_FAILED_IDS,
  'mkt-agency-01': AGENCY_RFP_QUERY_IDS,
  'sales-b2b-01': CRM_GROUND_TRUTH_IDS,
  'sales-retail-01': RETAIL_GROUND_TRUTH_IDS,
}

/* ---------- Figures (inputMode 'numeric' and 'promo-roi') ---------- */

/** The figure each numeric task works out to, by task id (its tolerance is public). */
export const NUMERIC_KEYS: Record<string, number> = {
  'admin-finance-02': 69_618,
  'admin-finance-03': 20_000,
  'admin-fpa-02': -7,
  'admin-hr-02': 1_300_000,
  'admin-hr-03': 600_000,
  'admin-ga-02': 2_640_000,
  'mkt-performance-01': 350,
  'mkt-performance-03': 31_250,
  'mkt-performance-04': 380,
  'mkt-brand-04': 40,
  'mkt-crm-02': 144,
  'mkt-crm-03': 15_600,
  'mkt-agency-02': 20_000,
  'mkt-agency-03': 2_800_000,
  'mkt-agency-04': 25_040_790,
}

export const RETAIL_EXPECTED_NET_ROI = 52.0

/** The net promotion ROI (%) each promo-roi task works out to, by task id. */
export const ROI_KEYS: Record<string, number> = {
  'sales-retail-02': RETAIL_EXPECTED_NET_ROI,
}

/* ---------- Entrance exam ---------- */

/** Each question's right choice and the explanation shown once it is answered, by question id. */
export const EXAM_KEYS: Record<string, { correctIndex: number; explanation: string }> = {
  'exam-ux-1': { correctIndex: 1, explanation: '착수 전 누락 조건을 BLUF Q&A로 확정(Gate 1)해야 후반 전면 재작업을 막습니다.' },
  'exam-ux-2': { correctIndex: 0, explanation: '무드보드에는 [차용/배제] 근거가 필수이며 본문 명도 대비는 WCAG AA 4.5:1 이상이어야 합니다.' },
  'exam-ux-3': { correctIndex: 0, explanation: '추천안과 3줄 근거, 피드백 마감, 2줄 이상 실제 한글 테스트가 함께 있어야 결정이 빠릅니다.' },
  'exam-ux-4': { correctIndex: 2, explanation: 'Decision Log(수용·절충·설득)로 전환·속도·공수를 동시에 지키는 제3의 대안을 제시해야 합니다.' },
  'exam-ux-5': { correctIndex: 3, explanation: 'Figma 5페이지 분리, Archive 보존, `FINAL`·`최종` 금지 표준 네이밍, 예외 4종, KPT 보고가 필수입니다.' },
  'exam-br-1': { correctIndex: 0, explanation: '판형·현장 조명·필수 표기를 Gate 1 Q&A로 확정하고 [차용/배제] 근거로 설득해야 합니다.' },
  'exam-br-2': { correctIndex: 3, explanation: '한글 기울임 금지, 보호 여백(2X), 실제 2줄 한글 테스트가 담긴 실사 목업·추천 근거가 핵심입니다.' },
  'exam-br-3': { correctIndex: 1, explanation: '추상 피드백은 구체적인 디자인 변수로 번역해 객관식 질문으로 합의해야 합니다.' },
  'exam-br-4': { correctIndex: 1, explanation: '원단 제약과 카피 추가를 0.4mm 반전 인쇄 + 별도 띠지 분리로 풀어내는 Decision Log 중재가 모범입니다.' },
  'exam-br-5': { correctIndex: 2, explanation: 'CMYK·도련 3mm·윤곽선·임베드·K100 분리 PDF/X-4와 표준 파일명이 빠져 있으면 반려됩니다.' },
  'exam-ct-1': { correctIndex: 2, explanation: '규격·법적 고지·모션 제약을 먼저 확정해야 5종 배리에이션 재작업을 막을 수 있습니다.' },
  'exam-ct-2': { correctIndex: 2, explanation: '추천 3줄 근거, 피드백 마감, 실제 긴 한글 고지를 함께 공유해야 합의가 빠릅니다.' },
  'exam-ct-3': { correctIndex: 1, explanation: '수용(숫자 강조)·절충(WebP 배경)·설득(Sticky CTA 1개)으로 균형을 잡아야 합니다.' },
  'exam-ct-4': { correctIndex: 3, explanation: '스토리 상하단 UI에 카피가 가려지지 않도록 안전여백과 WebP/JPG 최적화를 챙겨야 합니다.' },
  'exam-ct-5': { correctIndex: 2, explanation: '`최종`, `FINAL`, 특수문자는 즉시 반려되며 표준 네이밍·Archive 보존·Trade-off KPT가 필수입니다.' },
  'exam-sb-1': { correctIndex: 3, explanation: '단위 통일("6500"→6,500만 원), 중복 제거, 빈칸 분리를 먼저 해야 영업 우선순위가 정확해집니다.' },
  'exam-sb-2': { correctIndex: 2, explanation: 'BANT 4요소가 확인된 고객에 집중해야 수주율(Win Rate)이 높아집니다.' },
  'exam-sb-3': { correctIndex: 2, explanation: '(8,000 - 5,200) ÷ 8,000 × 100 = 35.0%입니다.' },
  'exam-sb-4': { correctIndex: 0, explanation: '2년 약정·분할 결제 등 대안(Trade-off)으로 마진 25% 기준과 계약을 함께 지킵니다.' },
  'exam-sb-5': { correctIndex: 3, explanation: '구독·설치비 분리와 협상 버퍼가 재계약 수익성과 마진 방어를 돕습니다.' },
  'exam-sr-1': { correctIndex: 3, explanation: '중복 제거·코드 통일·반품 부호 보정을 마쳐야 유효 10개 처 실적이 정확해집니다.' },
  'exam-sr-2': { correctIndex: 3, explanation: '품절률 15% 이상은 매대 이탈 위험 신호이므로 물량 확보가 최우선입니다.' },
  'exam-sr-3': { correctIndex: 0, explanation: '(5,800 - 4,000) ÷ 4,000 × 100 = +45.0%입니다.' },
  'exam-sr-4': { correctIndex: 1, explanation: '계약 해지 대신 성과 연동형 전환으로 적자를 줄이고 우량 채널에 재배치합니다.' },
  'exam-sr-5': { correctIndex: 3, explanation: '40% 분할 선적과 대체 SKU 제안을 결합하며, 타 위험 거래처 재고는 건드리지 않습니다.' },
  'exam-fa-1': { correctIndex: 1, explanation: 'PO·GR·IV의 공급가액·수량·사업자번호·작성일자를 맞춰 보는 단계가 과다·중복 지급을 막습니다.' },
  'exam-fa-2': { correctIndex: 0, explanation: '공급일이 속한 달의 다음 달 10일까지 발급합니다. 넘기면 지연발급 가산세(공급가액 1%)가 붙습니다.' },
  'exam-fa-3': { correctIndex: 1, explanation: '3-Way Match가 맞지 않으면 지급을 멈추고 단가 변동 근거부터 확인합니다.' },
  'exam-fa-4': { correctIndex: 3, explanation: '접대비 성격의 매입이나 비영업용 소형승용차 관련 매입세액은 공제받지 못합니다.' },
  'exam-fa-5': { correctIndex: 0, explanation: '법인계좌 잔액과 카드 청구액은 장부와 1원 단위까지 맞춘 뒤 결산을 닫습니다.' },
  'exam-fp-1': { correctIndex: 1, explanation: '(638 - 680) ÷ 680 × 100 = -6.2%입니다. 분모는 실적이 아니라 계획입니다.' },
  'exam-fp-2': { correctIndex: 1, explanation: '숫자의 이유를 나눠 보여 줘야 경영진이 대응을 고를 수 있습니다.' },
  'exam-fp-3': { correctIndex: 2, explanation: '데이터로 쪼개 절충하면 Top-Down 지침과 Bottom-Up 요구를 함께 지킬 수 있습니다.' },
  'exam-fp-4': { correctIndex: 3, explanation: '실적이 쌓일 때마다 남은 분기·연간 전망을 다시 세우고, Best/Base/Worst 시나리오로 대비합니다.' },
  'exam-fp-5': { correctIndex: 2, explanation: '결론을 먼저 쓰는 BLUF 구조여야 경영진이 첫 줄에서 판단을 시작할 수 있습니다.' },
  'exam-hr-1': { correctIndex: 0, explanation: '14일을 넘기면 지연이자(제37조)와 형사처벌 리스크가 생깁니다.' },
  'exam-hr-2': { correctIndex: 3, explanation: '자격취득·상실신고는 사유가 생긴 달의 다음 달 15일까지입니다.' },
  'exam-hr-3': { correctIndex: 3, explanation: '근로조건은 서면으로 명시하고 계약서 1부를 교부해야 합니다.' },
  'exam-hr-4': { correctIndex: 2, explanation: '11/21~11/30은 10일이므로 3,600,000 × 10 ÷ 30 = 1,200,000원입니다.' },
  'exam-hr-5': { correctIndex: 0, explanation: '원천세는 지급한 달의 다음 달 10일까지 홈택스로 신고·납부합니다.' },
  'exam-ga-1': { correctIndex: 3, explanation: '기안서는 착수 전 방향 승인, 품의서는 집행·계약 직전, 지출결의서는 결제 후 증빙과 함께 올립니다.' },
  'exam-ga-2': { correctIndex: 1, explanation: '380만 원은 본부장 전결 대상이고, 계약이므로 법무, 예산이므로 재무 합의가 필요합니다.' },
  'exam-ga-3': { correctIndex: 0, explanation: '휴일·심야·주류 결제는 사적 사용 추정 위험이 커서 업무 관련성 증빙이나 환수가 필요합니다.' },
  'exam-ga-4': { correctIndex: 1, explanation: '전표·세무 증빙은 5년(역외거래 7년), 상업장부는 10년, 근로계약서·임금대장은 3년입니다.' },
  'exam-ga-5': { correctIndex: 0, explanation: '백지 위임과 선날인은 금지이며, 결재 확인과 대장 기록 뒤에 날인합니다.' },
  'exam-mp-1': { correctIndex: 3, explanation: '대소문자가 섞이면 GA4에서 같은 매체가 둘로 갈라지고, 필수 3종이 빠지면 (not set)이 생깁니다.' },
  'exam-mp-2': { correctIndex: 1, explanation: 'ROAS = 매출 ÷ 광고비 × 100 = 10,400,000 ÷ 3,200,000 × 100 = 325%입니다. 광고비를 빼지 않습니다.' },
  'exam-mp-3': { correctIndex: 2, explanation: '장바구니 이벤트는 보조 전환(관찰용)으로 두고 실제 매출과 연동된 구매 완료만 기본 전환으로 둡니다.' },
  'exam-mp-4': { correctIndex: 3, explanation: '그 전에 예산을 크게 바꾸거나 소재를 자주 고치면 학습이 다시 시작돼 CPA가 오릅니다.' },
  'exam-mp-5': { correctIndex: 0, explanation: '상단 퍼널은 마지막 클릭에서 낮게 보이기 쉽습니다. 끄면 몇 주 뒤 브랜드 검색 모수가 줄어듭니다.' },
  'exam-mb-1': { correctIndex: 0, explanation: '표시광고법상 실증할 수 없는 최상급·단정 표현은 쓸 수 없습니다. 근거를 받거나 삭제합니다.' },
  'exam-mb-2': { correctIndex: 2, explanation: '소비자가 바로 알아볼 수 있는 위치와 크기, 명확한 문구여야 합니다.' },
  'exam-mb-3': { correctIndex: 2, explanation: '심의받은 내용과 다르게 임의로 바꿔 집행하는 것은 금지되어 있습니다.' },
  'exam-mb-4': { correctIndex: 0, explanation: '메시지를 하나로 좁혀야 소재마다 같은 이야기를 합니다. 필수 고지사항(Mandatories)도 함께 적습니다.' },
  'exam-mb-5': { correctIndex: 0, explanation: '저장·공유와 검색량은 관심이 실제 행동으로 이어졌는지를 보여 줍니다.' },
  'exam-mc-1': { correctIndex: 2, explanation: '21:00부터 다음 날 08:00까지는 일반 마케팅 동의와 별도로 야간 수신 동의를 받아야 합니다.' },
  'exam-mc-2': { correctIndex: 2, explanation: '(광고), 전송자 명칭·연락처, 무료 수신거부 방법이 빠지면 발송을 막아야 합니다.' },
  'exam-mc-3': { correctIndex: 0, explanation: '(5.5% - 4.0%) × 6,000명 = 90건이 푸시의 순수 효과입니다.' },
  'exam-mc-4': { correctIndex: 2, explanation: '필수 동의와 마케팅 선택 동의는 따로 받습니다. 단순 회원가입은 거래 관계 예외에도 해당하지 않습니다.' },
  'exam-mc-5': { correctIndex: 3, explanation: '기본값(예: "고객")을 정하고 테스트 기기로 딥링크·UTM까지 확인한 뒤 보냅니다.' },
  'exam-ma-1': { correctIndex: 1, explanation: '예산 구성이 다르면 미디어 플랜의 숫자가 전부 달라집니다. 가정하지 말고 질의서로 확인합니다.' },
  'exam-ma-2': { correctIndex: 3, explanation: '클릭 = 8,100,000 ÷ 450 = 18,000, 전환 = 18,000 × 3.0% = 540건입니다.' },
  'exam-ma-3': { correctIndex: 3, explanation: '품절이나 링크 오류에 광고비가 계속 나가지 않게 먼저 멈추고 원인을 찾습니다.' },
  'exam-ma-4': { correctIndex: 1, explanation: '18,400,000 × 1.15 = 21,160,000원입니다. 부킹 금액이 아니라 확정 실집행 기준입니다.' },
  'exam-ma-5': { correctIndex: 2, explanation: '매체 규격, A/B 변형 수량, 필수 법적 문구와 함께 최소 D-2 버퍼를 둔 컨펌 일정을 적습니다.' },
}

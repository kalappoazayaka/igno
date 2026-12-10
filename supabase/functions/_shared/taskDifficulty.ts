/**
 * Difficulty changes the problem, not only the pass line.
 *
 * 쉬움 gives every task a worked order of steps and takes one trap option out of the choices
 * (only where at least two remain, so a wrong choice is still possible). 어려움 adds one more
 * condition to the task, graded like the others, and the page hides the helpers: level hints,
 * the numeric formula, the calculator and the sales tables' marked-up views.
 *
 * Both the page and igno-workday run every task through taskForDifficulty with the session's
 * difficulty, so the candidate is graded on exactly the task they see.
 */
import { optionQuality } from './grading.ts'
import type { DifficultyMode, TaskScenario } from './types.ts'

export interface TaskDifficultyContent {
  /** 쉬움: three steps that walk the task in order. */
  easySteps: string[]
  /** 어려움: one more condition the answer must cover. */
  hardConstraint: string
}

export const TASK_DIFFICULTY_CONTENT: Record<string, TaskDifficultyContent> = {
  /* ---------- UX·UI ---------- */
  'uiux-01': {
    easySteps: [
      '요청서에서 비어 있는 3가지(최소 기기 폭·필수 법적 문구·백엔드 제약)를 먼저 찾으세요.',
      '세 가지를 묻는 질문을 첫 문단에 쓰고 언제까지 답을 받아야 하는지 마감을 붙이세요.',
      '경쟁사 사례마다 가져올 점 1줄, 버릴 점 1줄을 적으세요.',
    ],
    hardConstraint: '마감까지 답을 못 받으면 어떤 가정(기본값)으로 진행할지 누락 항목마다 1줄씩 적을 것',
  },
  'uiux-02': {
    easySteps: [
      '흑백 Lo-Fi로 화면 순서와 정보 우선순위부터 합의했다고 적으세요.',
      'A안(안전)과 B안(도전)이 어떻게 다른지 한 줄씩 정리하세요.',
      '추천안 하나와 근거 3줄, 48×48 터치 영역·한글 2줄 테스트 결과를 적으세요.',
    ],
    hardConstraint: '추천하지 않은 안을 다시 검토할 조건(지표나 일정)을 1줄로 적을 것',
  },
  'uiux-03': {
    easySteps: [
      'PM·개발·리드가 각각 원하는 것을 한 줄씩 적어 어디서 부딪히는지 보세요.',
      '진입 팝업 대신 결제 직전 경량 인라인 바처럼 양쪽이 받아들일 대안을 고르세요.',
      '필터는 1개만 이번에 넣고 2개는 Phase 2로 미룬 뒤 Decision Log를 수용·절충·설득으로 나누세요.',
    ],
    hardConstraint: '누락된 예외 상태 4종마다 화면 처리 방법을 1줄씩 적을 것',
  },
  'uiux-04': {
    easySteps: [
      'Figma를 00. Cover부터 04. Archive까지 5페이지로 나누고 탈락 시안은 Archive에 남기세요.',
      '파일명은 YYYYMMDD_PAYUX_결제플로우_ALL_v2.0_이니셜.fig 형식으로 쓰고 최종·FINAL은 빼세요.',
      '예외 4종 QA 결과, 오늘 한 일과 내일 할 일(EOD), KPT 회고를 차례로 적으세요.',
    ],
    hardConstraint: '개발자가 Dev Mode에서 찾을 토큰 이름과 에셋 형식(SVG·WebP 배율)을 표로 정리할 것',
  },

  /* ---------- BX·브랜드 ---------- */
  'brand-01': {
    easySteps: [
      '요청서에 빠진 3가지(판형 규격·매장 벽면과 조명·필수 표기 문구)를 찾으세요.',
      '세 가지를 묻는 역질문을 맨 위에 쓰고 답변 마감을 붙이세요.',
      '무드보드 레퍼런스마다 가져올 점·버릴 점을 1줄씩 적고 70-20-10 색 비율을 지키세요.',
    ],
    hardConstraint: '톤 일치도 42%를 다음 측정에서 얼마까지 올릴지 목표 수치와 측정 방법을 적을 것',
  },
  'brand-02': {
    easySteps: [
      '흑백 지면 러프로 로고·제목·안내 정보의 순서부터 합의했다고 적으세요.',
      'A안과 B안 중 하나를 추천하고 타깃·인쇄 제약 근거 3줄을 쓰세요.',
      '한글은 기울이지 말고 실제 2줄 안내 문구로 테스트한 결과를 적으세요.',
    ],
    hardConstraint: '1도 별색 인쇄에서도 추천안이 버티는지 별색 출력 테스트 결과를 적을 것',
  },
  'brand-03': {
    easySteps: [
      '"임팩트"를 컬러 대비·글자 크기·여백 중 무엇으로 볼지 고르게 하는 객관식 질문을 만드세요.',
      '차콜 상자는 그대로 두고 0.4mm 아이보리 인쇄로 얇은 선을 살리세요.',
      '늘어난 28자 카피는 띠지로 분리하고 수용·절충·설득으로 Decision Log를 쓰세요.',
    ],
    hardConstraint: '띠지 추가로 늘어나는 제작비·납기 영향과 마케터에게 확인받을 질문을 적을 것',
  },
  'brand-04': {
    easySteps: [
      'CMYK·별색, 도련 3mm, 윤곽선, 이미지 임베드, K100 판 분리를 체크리스트로 하나씩 확인하세요.',
      '파일명은 YYYYMMDD_POPUP_산출물명_규격_CMYK_v버전_이니셜.pdf로 쓰고 최종·FINAL은 빼세요.',
      '감리표, 오늘 한 일과 내일 할 일(EOD), KPT 회고를 차례로 적으세요.',
    ],
    hardConstraint: '인쇄 감리에서 불합격으로 볼 기준 2가지와 불합격 때의 재출력 일정을 적을 것',
  },

  /* ---------- 콘텐츠·커머스 ---------- */
  'content-01': {
    easySteps: [
      '요청서에 빠진 3가지(매체 규격·법적 고지 문구·로티 가능 여부)를 찾으세요.',
      '세 가지를 묻는 질문을 첫 문단에 쓰고 답변 시한을 붙이세요.',
      '경쟁사 무드보드마다 가져올 점·버릴 점을 1줄씩 적으세요.',
    ],
    hardConstraint: '전환율 8%→15% 목표를 확인할 측정 지표와 측정 기간을 적을 것',
  },
  'content-02': {
    easySteps: [
      '흑백 와이어프레임으로 모바일 첫 화면의 순서를 먼저 합의했다고 적으세요.',
      'A안과 B안 중 하나를 추천하고 타깃·유지보수 근거 3줄을 쓰세요.',
      '고지 문구 2줄을 실제로 넣고 5종 매체로 줄였을 때도 읽히는지 적으세요.',
    ],
    hardConstraint: '가장 작은 매체 규격에서 고지 문구의 최소 글자 크기 기준을 적을 것',
  },
  'content-03': {
    easySteps: [
      '요청을 수용·절충·설득 세 칸으로 나눠 적으세요.',
      '수용은 혜택 숫자 Bold, 절충은 CSS 블러를 WebP 이미지로, 설득은 CTA를 하단 고정(Sticky) 1개로 정리하세요.',
      '고지 3줄은 접기나 위계 UI로 정리하고 v1.1→v1.2 변경점을 남기세요.',
    ],
    hardConstraint: '내일 14시 마감까지 남은 작업을 시간 순서로 나누고 누구에게 언제 확인받을지 적을 것',
  },
  'content-04': {
    easySteps: [
      '5종 매체마다 상하단 안전여백을 맞추고 WebP·JPG 용량을 줄이세요.',
      '파일명은 20261207_WIN26_메인배너_MO_v1.2_이니셜.png 형식으로 쓰고 최종·FINAL은 빼세요.',
      'QA 결과, 오늘 한 일과 내일 할 일(EOD), KPT 회고를 적으세요.',
    ],
    hardConstraint: '매체별 파일 용량 상한과 실제 용량을 비교한 QA 결과를 적을 것',
  },

  /* ---------- 영업 · B2B ---------- */
  'sales-b2b-01': {
    easySteps: [
      '"8,000만원", "6500", "5000"처럼 섞인 예산을 원 단위로 맞추세요.',
      '중복(LD-110)과 예산 빈칸(NaN) 줄을 후보에서 지우세요.',
      '남은 고객 가운데 이익률 25% 이상을 지킬 수 있는 3곳을 고르세요.',
    ],
    hardConstraint: '제외한 리드마다 제외 사유를 중복·빈칸·저마진으로 분류해 적을 것',
  },
  'sales-b2b-02': {
    easySteps: [
      '원가 5,200만 원을 0.75로 나누면 이익률 25% 마지노선(6,934만 원)이 나옵니다.',
      '예산 8,000만 원에서 5~8% 할인한 금액이 마지노선보다 높은지 확인하세요.',
      '제안가를 입력하고 설치비와 연간 구독료를 나눠 적으세요.',
    ],
    hardConstraint: '고객이 추가 할인을 요구할 때 내줄 수 있는 최저가와 그때의 이익률을 적을 것',
  },
  'sales-b2b-03': {
    easySteps: [
      '6,800만 원이면 이익률이 23.5%라 기준 25%에 못 미칩니다.',
      '10% 할인(7,200만 원)처럼 이익률 25%를 지키는 가격을 입력하세요.',
      '2년 계약·분할 결제·작업 범위 조정 가운데 2가지를 대안으로 회신 메일에 넣으세요.',
    ],
    hardConstraint: '고객이 대안을 모두 거절할 때 협상을 접을 철수 기준(Walk-away)을 적을 것',
  },
  'sales-b2b-04': {
    easySteps: [
      '한빛테크 최종 금액과 이익률(25% 이상)을 먼저 적으세요.',
      '합의한 대안 조건과 분할 결제를 회수할 방법을 적으세요.',
      'LD-106·LD-109 다음 주 계획과 명단 입력 오류를 막을 방법을 덧붙이세요.',
    ],
    hardConstraint: '분할 결제가 늦어질 때 회사가 취할 조치(지연 이자·서비스 중지 등)를 계약 조항으로 적을 것',
  },

  /* ---------- 영업관리 · 유통 ---------- */
  'sales-retail-01': {
    easySteps: [
      '코드 오타를 대문자로 통일하고 중복 2줄을 지우세요.',
      '음수 반품(-12, -5)은 양수로 고치세요.',
      '품절률 15% 이상 2곳과 ROI가 마이너스인 2곳, 모두 4곳을 고르세요.',
    ],
    hardConstraint: '빈칸(NaN) 줄을 판단에서 어떻게 다뤘는지 처리 방법을 적을 것',
  },
  'sales-retail-02': {
    easySteps: [
      '정리한 10개 처의 행사비 합계(5,000만)와 행사 매출 합계(7,600만)를 확인하세요.',
      '순 ROI = (행사 매출 - 행사비) ÷ 행사비 × 100으로 계산해 입력하세요.',
      '적자 2곳 예산은 0원으로 끊지 말고 조건부로 줄여 다른 곳으로 옮기세요.',
    ],
    hardConstraint: '재배치한 예산으로 기대하는 ROI 변화를 계산식과 함께 적을 것',
  },
  'sales-retail-03': {
    easySteps: [
      '통관 지연 14일 동안 돌릴 수 있는 저회전처 여유 재고를 찾으세요.',
      '48시간 안에 40%를 먼저 보내는 분할 배송안을 쓰세요.',
      '대체 상품·행사비 지원과 날짜별 납기 약속을 MD에게 보낼 메시지로 정리하세요.',
    ],
    hardConstraint: '재고를 빼 오는 거래처에 결품이 생기지 않도록 남겨 둘 안전 재고 기준을 적을 것',
  },
  'sales-retail-04': {
    easySteps: [
      '정리한 순 ROI(+52.0%)와 다음 목표를 먼저 적으세요.',
      '음수·NaN·오타가 다시 생기지 않게 막을 규칙을 요약하세요.',
      'B유통·E리테일 재고 보충 일정과 적자 2곳 성과연동 전환안을 적으세요.',
    ],
    hardConstraint: '개편안의 효과를 매주 확인할 KPI 2가지와 목표치를 적을 것',
  },

  /* ---------- 재무·회계 ---------- */
  'admin-finance-01': {
    easySteps: [
      '건마다 PO·GR·IV의 공급가액과 수량이 같은지 보세요.',
      '사업자번호가 같은지, 발급일이 공급한 달의 다음 달 10일을 넘기지 않았는지 확인하세요.',
      '거래처 선물 같은 접대비와 똑같은 두 줄(중복 청구)도 골라 Hold·Alert·불공제로 나누세요.',
    ],
    hardConstraint: 'Hold 건의 금액 합계와 오늘 지급 리스트에서 빠지는 총액을 적을 것',
  },
  'admin-finance-02': {
    easySteps: [
      '승인번호마다 청구 금액과 전표 금액을 나란히 놓고 비교하세요.',
      '전표가 없는 줄(미기표)과 숫자를 잘못 옮긴 줄을 표시하세요.',
      '청구명세서 합계 1,102,820원에서 전표 합계를 빼 차이를 입력하세요.',
    ],
    hardConstraint: '같은 오류가 다음 달에 되풀이되지 않도록 카드 사용자에게 보낼 안내를 1줄 적을 것',
  },
  'admin-finance-03': {
    easySteps: [
      '11월에 공급한 건의 세금계산서 발급 기한은 12월 10일입니다.',
      '12월 12일에 발행하면 지연발급이라 공급가액의 1%가 가산세입니다.',
      '가산세 금액을 입력하고 거래처에 오늘 발급을 요청하는 회신을 쓰세요.',
    ],
    hardConstraint: '우리 회사가 세금계산서를 늦게 받을 때 매입세액 공제에 생길 영향도 확인해 보고할 것',
  },
  'admin-finance-04': {
    easySteps: [
      '보류 건을 이체 리스트에서 빼세요.',
      '이체 금액과 받는 계좌 명의를 하나씩 대조해 체크리스트에 표시하세요.',
      'EOD를 [처리] [보류] [내일] 세 칸으로 나누고 파일명을 YYYYMMDD_부서_문서명_v1.0으로 쓰세요.',
    ],
    hardConstraint: '이체 뒤 실제 출금액이 리스트 합계와 같은지 확인하는 사후 대사 방법을 적을 것',
  },

  /* ---------- 경영기획·FP&A ---------- */
  'admin-fpa-01': {
    easySteps: [
      '계정마다 차이 = 실적 - 계획을 구하세요.',
      '차이율 = 차이 ÷ 계획 × 100을 구하세요.',
      '금액이 10백만 원 이상이면서 비율도 5% 이상인 계정만 고르세요. 하나만 넘으면 빼세요.',
    ],
    hardConstraint: '고른 계정마다 차이가 영업이익에 유리한지 불리한지 방향을 표시할 것',
  },
  'admin-fpa-02': {
    easySteps: [
      '매출 차이는 계획 대비 -42백만 원입니다.',
      '영업팀 사유에서 다음 달로 넘어간 이연분(일시적 요인)을 찾으세요.',
      '차이에서 이연분을 떼어 낸 나머지가 구조적 차이입니다. 그 값을 입력하세요.',
    ],
    hardConstraint: '구조적 차이가 다음 분기에도 이어질 때 분기 매출 전망에 미칠 영향을 적을 것',
  },
  'admin-fpa-03': {
    easySteps: [
      '채널별 ROAS를 비교해 100%보다 낮은 채널을 찾으세요.',
      '낮은 채널 예산을 줄여 ROAS가 높은 채널로 옮기세요.',
      '합계를 165백만 원 안에 맞추고, 그 이상은 성과 조건을 걸어 제안하세요.',
    ],
    hardConstraint: '추가 배정의 성과 조건을 ROAS 기준선과 확인 시점 숫자로 적을 것',
  },
  'admin-fpa-04': {
    easySteps: [
      '첫 문장에 매출 -6.2%와 영업이익 +3.1%를 함께 쓰세요.',
      '원인을 일시적(이연·채용 지연)과 구조적(객단가·서버 약정 할인)으로 나누세요.',
      '승인 요청마다 담당 부서와 기한을 붙이세요.',
    ],
    hardConstraint: '다음 달 추적할 지표 2가지와 목표치를 적을 것',
  },

  /* ---------- 인사·급여·노무 ---------- */
  'admin-hr-01': {
    easySteps: [
      '사람마다 근로계약서 교부와 NDA·개인정보 동의서 수취를 확인하세요.',
      '입사자는 4대보험 취득신고, 퇴사자는 상실신고가 됐는지 보세요(기한 12월 15일).',
      '퇴사자는 법인카드 반납과 14일 안의 금품청산까지 확인해 오늘 조치할 사람을 고르세요.',
    ],
    hardConstraint: '고른 사람마다 기한이 가장 빠른 조치부터 처리 순서를 매길 것',
  },
  'admin-hr-02': {
    easySteps: [
      '입사일(11월 18일)부터 11월 30일까지 며칠인지 세세요.',
      '월 기본급 3,000,000원 × 근무일수 ÷ 30으로 계산하세요.',
      '강하린 님 줄로 계산법이 맞는지 확인한 뒤 금액을 입력하세요.',
    ],
    hardConstraint: '잘못 입력된 금액과 바른 금액의 차이를 급여대장 변동 사유로 적을 것',
  },
  'admin-hr-03': {
    easySteps: [
      '시간당 통상임금은 3,135,000 ÷ 209로 구하세요.',
      '거기에 미사용 연차 5일 × 8시간을 곱하세요.',
      '연차수당을 입력하고 12월 12일 전에 지급할 품의와 회신을 쓰세요.',
    ],
    hardConstraint: '14일 기한을 넘길 수밖에 없을 때 지급 기일 연장 합의를 받는 절차를 적을 것',
  },
  'admin-hr-04': {
    easySteps: [
      '급여대장에 암호를 걸어 받을 사람에게만 보내고, 암호는 다른 경로로 알려 주세요.',
      '이체 전에 계좌번호와 실지급액을 두 번 확인하세요.',
      '12월 12일·15일 마감과 내일 할 일을 EOD에 적고 파일명 규칙을 지키세요.',
    ],
    hardConstraint: '급여대장이 잘못 전달됐을 때 바로 할 조치(회수 요청·보고 순서)를 적을 것',
  },

  /* ---------- 총무·사무행정 ---------- */
  'admin-ga-01': {
    easySteps: [
      '사용 일시가 주말이나 심야인 건을 표시하세요.',
      '주점·상품권 업종과 참석자·거래처명이 빠진 증빙을 찾으세요.',
      '사유서가 있는 주말 건은 정상으로 두고, 나머지에 필요한 조치(사유서·참석자 명단·환수)를 적으세요.',
    ],
    hardConstraint: '고른 건마다 소명 회신 기한과 기한 안에 소명하지 않을 때의 환수 절차를 적을 것',
  },
  'admin-ga-02': {
    easySteps: [
      '견적 3부의 월 임대료와 조건을 나란히 비교하세요.',
      '고른 업체의 월 임대료 × 12개월로 연간 예산을 계산해 입력하세요.',
      '100만 원을 넘으니 결재선을 기안 → 팀장 검토 → 재무·법무 합의 → 본부장 전결로 쓰세요.',
    ],
    hardConstraint: '가격 말고 비교한 조건(유지보수·계약 기간 등) 2가지와 업체별 차이를 적을 것',
  },
  'admin-ga-03': {
    easySteps: [
      '380만 원은 팀장 전결 한도(100만 원 미만)를 넘습니다.',
      '결재선을 본부장 전결로 고치세요.',
      '계약은 법무팀, 예산은 재무팀 합의선을 넣어 다시 상신하도록 안내하세요.',
    ],
    hardConstraint: '금액을 100만 원 미만으로 나눠 올리는 분할 결재가 왜 안 되는지 규정 근거로 설명할 것',
  },
  'admin-ga-04': {
    easySteps: [
      '박스마다 문서 종류와 연도를 확인하세요.',
      '전표 5년, 역외 7년, 근로 서류 3년, 상업장부 10년으로 2026년 기준 기간이 지났는지 계산하세요.',
      '기간이 지난 박스만 고르고, 남은 박스는 스캔 보관이나 외부 문서고 이관을 제안하세요.',
    ],
    hardConstraint: '폐기 가능한 박스라도 세무조사나 소송이 걸려 있으면 보류하도록 확인 절차를 적을 것',
  },
}

/** The task as the candidate meets it at this difficulty. Normal returns it unchanged. */
export function taskForDifficulty(task: TaskScenario, mode: DifficultyMode | null | undefined): TaskScenario {
  const content = TASK_DIFFICULTY_CONTENT[task.id]
  if (!content || (mode !== 'easy' && mode !== 'hard')) return task
  if (mode === 'easy') {
    const avoid = task.options.filter((o) => optionQuality(o.id) === 'avoid')
    // Take one trap out only where another remains, so the choice still has a wrong answer
    const removed = avoid.length >= 2 ? avoid[avoid.length - 1] : null
    return {
      ...task,
      options: removed ? task.options.filter((o) => o.id !== removed.id) : task.options,
      difficultyGuide: { mode: 'easy', steps: content.easySteps, ...(removed ? { removedOptionId: removed.id } : {}) },
    }
  }
  return {
    ...task,
    constraints: [...task.constraints, content.hardConstraint],
    // No calculator: the figures are worked out by hand
    salesConfig: task.salesConfig ? { ...task.salesConfig, calculatorType: undefined } : undefined,
    difficultyGuide: { mode: 'hard', extraConstraint: content.hardConstraint },
  }
}

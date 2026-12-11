import { DESIGNER_TRACKS } from '@/workstation/data/scenarios'
import type { TrackCategory } from '@/workstation/types/simulation'

export type ExperienceRoleId = TrackCategory

export interface ExperienceArtifactRow {
  label: string
  value: string
  tone?: 'normal' | 'warning' | 'critical'
}

export interface ExperienceArtifact {
  type: 'email' | 'approval' | 'table'
  badge: string
  headerTitle: string
  metaLines: string[]
  excerpt?: string
  rows?: ExperienceArtifactRow[]
  footerNote?: string
}

export interface ExperienceIgniumSample {
  certificateTitle: string
  sampleTrack: string
  sampleCode: string
  summaryLine: string
  metrics: Array<{ label: string; value: string; sub: string }>
  timeline: Array<{ time: string; step: string }>
}

export interface ExperienceStyleGuide {
  tag: string
  meaning: string
  strength: string
  realTaskLink: string
}

export interface ExperienceChoice {
  id: string
  title: string
  detail: string
  styleTag: string
  reaction: string
  roleTakeaway: string
  isRecommended?: boolean
}

export interface ExperienceScene {
  id: string
  timeLabel: string
  title: string
  situation: string
  quoteAuthor: string
  quoteText: string
  image: string
  artifact: ExperienceArtifact
  question: string
  choices: ExperienceChoice[]
}

export interface ExperienceRoleScenario {
  id: ExperienceRoleId
  label: string
  shortLabel: string
  subtitle: string
  dailyGoal: string
  fitPoints: string[]
  igniumSample: ExperienceIgniumSample
  scenes: ExperienceScene[]
}

export const EXPERIENCE_STYLE_GUIDES: Record<string, ExperienceStyleGuide> = {
  // ---------------- Design (9) ----------------
  '소통 조율형': {
    tag: '소통 조율형',
    meaning: '작업을 시작하기 전에 요청서에 빠진 전제 조건과 답변 시한을 먼저 물어 재작업을 막는 판단 유형입니다.',
    strength: '추측으로 시안을 엎는 일을 줄이고, 기획·법무·개발과 같은 기준선에서 출발합니다.',
    realTaskLink: '실제 60분 과제 Gate 1(누락 조건 BLUF 역질문)에서 핵심 평가 요소로 다룹니다.',
  },
  '선시안 착수형': {
    tag: '선시안 착수형',
    meaning: '질문을 오래 끌기보다 표준 레이아웃 초안을 먼저 꺼내 보면서 대화를 앞당기려는 판단 유형입니다.',
    strength: '초기 회의 속도가 빨라지지만, 전제 조건이 바뀌면 초안 전체를 다시 그려야 할 위험이 있습니다.',
    realTaskLink: '실제 과제에서는 시안 전 Lo-Fi와 조건 확인(Gate 1)을 먼저 통과해야 합니다.',
  },
  '구조 방어형': {
    tag: '구조 방어형',
    meaning: '변수에 대비해 접기·유연한 레이아웃 같은 화면 구조적 장치로 리스크를 먼저 감싸려는 판단 유형입니다.',
    strength: '예외 상황 대응 감각이 좋으나, 법무 필수 노출 규정처럼 숨기면 안 되는 조건은 확인이 필요합니다.',
    realTaskLink: '실제 과제에서는 약관·고지 노출 여부를 Q&A로 먼저 확정한 뒤 구조를 짭니다.',
  },
  '기준 정리형': {
    tag: '기준 정리형',
    meaning: '막연한 취향 피드백을 눈으로 비교할 수 있는 두 선택지와 추천 근거로 번역해 합의를 이끄는 유형입니다.',
    strength: '비디자이너의 추상적인 주문을 구체적인 디자인 변수(타이포·대비·여백)로 좁혀 결정을 돕습니다.',
    realTaskLink: '실제 과제 Gate 2에서 A안(안전안)·B안(도전안) 비교와 추천 3줄 근거로 평가합니다.',
  },
  '트렌드 직행형': {
    tag: '트렌드 직행형',
    meaning: '아쉬움이 보이면 최신 유행 시각 스타일이나 강한 그래픽으로 분위기를 단번에 바꾸려는 판단 유형입니다.',
    strength: '초반 주목도를 높이는 감각이 뛰어나지만, 1도 인쇄 예산이나 브랜드 본래 톤과 어긋날 수 있습니다.',
    realTaskLink: '실제 과제에서는 레퍼런스마다 [차용/배제] 1줄 근거와 예산 제약 준수가 필수입니다.',
  },
  '완성도 고집형': {
    tag: '완성도 고집형',
    meaning: '기존 디자인 기준을 지키기 위해 한 가지 안의 완성도를 끝까지 다듬어 논리로 설득하려는 판단 유형입니다.',
    strength: '일관성과 조형 기준을 지키는 힘이 있지만, 상대가 왜 아쉬워했는지 대안을 함께 열어야 합의됩니다.',
    realTaskLink: '실제 과제에서는 단일 시안 제출 대신 비교 대안과 타협 여지를 함께 제시합니다.',
  },
  '사용자 배려형': {
    tag: '사용자 배려형',
    meaning: '마케팅·법무·개발의 상충하는 요구를 수용·절충·설득으로 나누어 사용자 경험과 일정을 함께 지키는 유형입니다.',
    strength: '전환율·법적 고지·로딩 속도의 균형점을 찾아 팀 모두가 받아들일 수 있는 해법을 냅니다.',
    realTaskLink: '실제 과제 Gate 3의 돌발 변수 대응표(Decision Log)에서 가장 높게 평가받는 태도입니다.',
  },
  '전부 수용형': {
    tag: '전부 수용형',
    meaning: '각 부서의 요청을 거절하지 않고 화면 크기를 줄여서라도 마감 안에 모두 담아내려는 판단 유형입니다.',
    strength: '협업 마찰을 줄이려는 배려가 크지만, 정보 과밀과 성능 저하로 결국 사용자가 이탈할 수 있습니다.',
    realTaskLink: '실제 과제에서는 우선순위가 낮은 요구를 근거를 들어 덜어내는 설득(Pushback)이 필요합니다.',
  },
  '일정 연기형': {
    tag: '일정 연기형',
    meaning: '조건이 겹칠 때 품질이 떨어지는 타협을 피하고 공식적으로 일정을 조정해 완성도를 지키려는 유형입니다.',
    strength: '산출물 완성도를 중시하지만, 프로모션 오픈처럼 바꿀 수 없는 마감에서는 범위 조절이 먼저입니다.',
    realTaskLink: '실제 과제에서는 고정된 마감 시각 안에서 대체 수단(정적 WebP 등)을 찾는 연습을 합니다.',
  },

  // ---------------- Sales (9) ----------------
  '경청·신뢰형': {
    tag: '경청·신뢰형',
    meaning: '제품 설명이나 가격 제안 전에 고객의 실제 병목과 결재 기준을 먼저 끌어내 신뢰를 쌓는 유형입니다.',
    strength: '상대가 진짜 중요하게 여기는 지점(구축 기간, 유지비, 연동성)에 맞춘 설득이 가능합니다.',
    realTaskLink: '실제 B2B·유통 과제에서 고객 메일의 핵심 요구와 BANT 조건을 짚는 데 그대로 쓰입니다.',
  },
  '성실 설명형': {
    tag: '성실 설명형',
    meaning: '짧은 시간에도 준비한 강점과 비교표를 빠짐없이 전달해 우리 제품의 가치를 증명하려는 유형입니다.',
    strength: '사전 준비도가 높지만, 고객이 지금 궁금한 지점을 묻지 않고 설명하면 핵심이 빗나갈 수 있습니다.',
    realTaskLink: '실제 과제에서는 고객사의 예산·의사결정 구조에 맞게 제안 포인트를 좁혀 적어야 합니다.',
  },
  '가격 승부형': {
    tag: '가격 승부형',
    meaning: '초반부터 예상 견적 범위를 꺼내 가격 문턱을 낮추고 빠른 의사결정을 유도하려는 판단 유형입니다.',
    strength: '가격 민감도가 큰 거래에서 빠르게 진전시키지만, 가치 입증 전의 할인은 마진 방어를 어렵게 합니다.',
    realTaskLink: '실제 B2B 과제에서는 1차 견적부터 최소 이익률 25% 이상 여유를 남기는 전략을 씁니다.',
  },
  '현장 해결형': {
    tag: '현장 해결형',
    meaning: '부진의 원인을 단순 제품 탓으로 돌리지 않고 진열 위치·POP 같은 현장 변수에서 해법을 찾는 유형입니다.',
    strength: '기간과 철수 기준을 분명히 건 1주 테스트 제안으로 점장님과 본사 모두의 부담을 줄입니다.',
    realTaskLink: '실제 유통/리테일 과제에서 품절률·ROI 표를 읽고 현장 조치를 설계하는 핵심 감각입니다.',
  },
  '관계 호소형': {
    tag: '관계 호소형',
    meaning: '기존 거래 관계와 추가 지원을 통해 점장님의 마음을 돌리고 매대 유지 시간을 확보하려는 판단 유형입니다.',
    strength: '현장 관계를 부드럽게 유지하지만, 매출 근거 없이 행사비만 늘리면 적자 구조가 굳어질 수 있습니다.',
    realTaskLink: '실제 과제에서는 추가 지원 시 순 ROI(+52.0% 목표)가 무너지지 않는지 함께 계산합니다.',
  },
  '신속 수용형': {
    tag: '신속 수용형',
    meaning: '현장 판단을 빠르게 받아들이고 갈등을 줄인 채 수익성이 더 높은 다른 매장으로 자원을 돌리는 유형입니다.',
    strength: '포트폴리오 전환 속도가 빠르지만, 진열 위치처럼 쉽게 고칠 수 있는 기회 손실은 한 번 더 짚어야 합니다.',
    realTaskLink: '실제 과제에서는 적자 2곳을 즉시 해지하기보다 성과 연동형으로 개선하는 대안을 비교합니다.',
  },
  '상생 협상형': {
    tag: '상생 협상형',
    meaning: '회사의 마진 하한선(25%)을 지키면서 계약 기간·결제 방식·초기 지원 같은 교환 조건으로 합의를 여는 유형입니다.',
    strength: '단순 할인 거절이나 무리한 수용 대신 양쪽이 손해 보지 않는 트레이드오프를 설계합니다.',
    realTaskLink: '실제 B2B 돌발 협상에서 마진 계산기와 회신 메일 작성으로 직접 검증받는 핵심 역량입니다.',
  },
  '성과 직진형': {
    tag: '성과 직진형',
    meaning: '단기 수익을 일부 양보하더라도 대형 고객 레퍼런스와 당장 눈앞의 계약 성사를 우선하는 판단 유형입니다.',
    strength: '수주 추진력이 강하지만, 기준 이익률(25%) 아래로 내려가면 회사 결재와 운영 수익이 무너집니다.',
    realTaskLink: '실제 과제에서는 재무 기준(25%) 미만 제안이 자동 반려(FAIL)되므로 대안 조건이 필수입니다.',
  },
  '원칙 고수형': {
    tag: '원칙 고수형',
    meaning: '내부 원가 구조와 승인 규정을 흐리지 않기 위해 허용할 수 없는 단가 선을 분명히 긋는 유형입니다.',
    strength: '저마진 악성 계약을 막는 힘이 크지만, 대체 조건이 없으면 고객이 경쟁사로 이탈하기 쉽습니다.',
    realTaskLink: '실제 과제에서는 가격 선을 지키되 분할 결제·범위 분리 같은 대안을 함께 제시합니다.',
  },

  // ---------------- Admin (9) ----------------
  '근거 확인형': {
    tag: '근거 확인형',
    meaning: '결재자의 서명이 있더라도 규정과 증빙 서류를 먼저 대조하고, 필요한 보완 방법을 함께 안내하는 유형입니다.',
    strength: '세무·감사 리스크를 지급 전에 걸러 내면서도 현업 담당자가 무엇을 내면 되는지 막히지 않게 돕습니다.',
    realTaskLink: '실제 경영·사무 과제(3-Way Match·법인카드 검수)에서 1순위 실무 원칙으로 다룹니다.',
  },
  '서명 신뢰형': {
    tag: '서명 신뢰형',
    meaning: '현업 팀장의 승인 서명을 우선 존중해 정산 지연을 막고 다음 달부터 기준을 정비하려는 판단 유형입니다.',
    strength: '현업과의 갈등을 줄이고 처리 속도를 높이지만, 휴일 심야 주점처럼 증빙 없는 건은 감사에서 지적됩니다.',
    realTaskLink: '실제 과제에서는 승인 서명과 무관하게 증빙·규정 위반 전표를 적출하는 훈련을 합니다.',
  },
  '원칙 통보형': {
    tag: '원칙 통보형',
    meaning: '규정에 어긋난 전표를 예외 없이 빠르게 반려해 회사 자금 통제 기준을 엄격하게 세우는 판단 유형입니다.',
    strength: '원칙 준수가 분명하지만, 어떤 증빙을 보완해야 처리되는지 안내가 빠지면 재문의가 반복됩니다.',
    realTaskLink: '실제 과제에서는 반려 사유 코드와 필요 서류(사유서·명단·환수)를 정확히 적어야 통과합니다.',
  },
  '규정 안내형': {
    tag: '규정 안내형',
    meaning: '위임전결 한도와 필수 합의선을 정확히 고쳐 지키면서도 합의부서 사전 검토로 일정까지 맞추는 유형입니다.',
    strength: '규정 위반 반려를 막는 동시에 현업의 급한 촬영·계약 일정도 지키는 실무 조율력을 보여 줍니다.',
    realTaskLink: '실제 총무·품의 과제에서 위임전결표(100만/500만)와 법무·재무 합의선 설정에 그대로 쓰입니다.',
  },
  '요청 수용형': {
    tag: '요청 수용형',
    meaning: '현업의 긴급 일정을 먼저 지켜 주기 위해 기존 결재선으로 올리고 사후 보고로 보완하려는 판단 유형입니다.',
    strength: '현업 속도 요구에 민감하게 반응하지만, 전결권과 법무 검토를 건너뛰면 사후 책임과 감사 문제가 남습니다.',
    realTaskLink: '실제 과제에서는 급할수록 합의부서에 사전 검토를 요청해 정규 결재선으로 당일 승인받습니다.',
  },
  '편법 제안형': {
    tag: '편법 제안형',
    meaning: '한 번의 결재로 묶기 어려운 계약을 금액 단위로 나누어 전결 한도 안에서 처리해 보려는 판단 유형입니다.',
    strength: '일정을 맞추려는 현실적 궁리가 담겼지만, 한도 회피용 분할 품의는 감사에서 명백한 규정 위반이 됩니다.',
    realTaskLink: '실제 과제에서는 동일 목적 계약을 쪼개지 않고 본부장 전결로 정식 상신해야 PASS 됩니다.',
  },
  '대안 제시형': {
    tag: '대안 제시형',
    meaning: '법정 보존연한을 근거로 위법 파쇄를 막으면서 스캔·외부 문서고 이관 같은 실행 대안을 함께 내는 유형입니다.',
    strength: '상급자 지시를 단순히 거절하지 않고, 법령 준수와 창고 공간 해소라는 두 목표를 모두 풀어냅니다.',
    realTaskLink: '실제 총무·인사 과제에서 법정 기한(5년/3년/14일)과 대안 보고서(EOD) 작성의 핵심입니다.',
  },
  '지시 이행형': {
    tag: '지시 이행형',
    meaning: '상급자의 공간 확보 지시를 빠르게 실행하기 위해 활용 빈도가 낮은 오래된 서류부터 비우려는 유형입니다.',
    strength: '지시 이행 속도가 빠르지만, 세법·근로기준법 보존연한을 어겨 파쇄하면 과태료·세무조사 불이익이 큽니다.',
    realTaskLink: '실제 과제에서는 상법(5년/10년)·근로기준법(3년) 연한을 표로 대조한 뒤 폐기 가능 박스만 고릅니다.',
  },
  '전부 보관형': {
    tag: '전부 보관형',
    meaning: '혹시 모를 감사나 분쟁 위험을 0으로 만들기 위해 모든 문서를 보수적으로 그대로 보존하려는 유형입니다.',
    strength: '오폐기 사고를 원천 차단하지만, 보존연한이 지난 사본까지 쌓여 창고 과밀 문제가 전혀 풀리지 않습니다.',
    realTaskLink: '실제 과제에서는 보존 대상과 폐기 가능 박스를 법령 기준으로 명확히 갈라 내는 것이 핵심입니다.',
  },

  // ---------------- Marketing (9) ----------------
  '대안 설계형': {
    tag: '대안 설계형',
    meaning: '법이 막는 요청을 그냥 거절하지 않고, 법 안에서 같은 목표를 이룰 수 있는 발송 시각과 대상을 다시 짜서 내는 유형입니다.',
    strength: '과태료 위험을 막으면서도 상대가 원하는 행사를 오늘 진행할 길을 열어 줍니다.',
    realTaskLink: '실제 CRM 과제에서 야간 동의자 수를 계산하고 20:30 이전 발송안을 함께 제시하는 핵심 판단입니다.',
  },
  '즉시 실행형': {
    tag: '즉시 실행형',
    meaning: '윗선의 요청을 빠르게 실행해 기회를 놓치지 않으려는 판단 유형입니다.',
    strength: '실행 속도는 빠르지만, 동의·표기 의무를 건너뛰면 불법 스팸 신고와 과태료가 남습니다.',
    realTaskLink: '실제 과제에서는 (광고) 표기와 야간 동의를 확인하지 않은 발송안이 자동으로 반려됩니다.',
  },
  '전면 보류형': {
    tag: '전면 보류형',
    meaning: '법적 위험이 보이면 일단 모든 실행을 멈추고 다음 기회로 미루는 판단 유형입니다.',
    strength: '위법은 피하지만, 법 안에서 가능한 대안이 있는데도 행사 자체를 놓칠 수 있습니다.',
    realTaskLink: '실제 과제에서는 멈추는 데서 끝내지 않고 가능한 인원과 시각을 숫자로 제시해야 합니다.',
  },
  '표시 원칙형': {
    tag: '표시 원칙형',
    meaning: '협찬 사실은 소비자가 바로 알아볼 수 있어야 한다는 원칙을 지키면서 인플루언서가 따를 표준 문구까지 건네는 유형입니다.',
    strength: '뒷광고 제재 위험을 막고, 인플루언서도 무엇을 고치면 되는지 바로 압니다.',
    realTaskLink: '실제 브랜드 과제에서 협찬 시안 8건을 공정위 지침으로 검수할 때 쓰는 기준입니다.',
  },
  '반응 우선형': {
    tag: '반응 우선형',
    meaning: '콘텐츠가 광고처럼 보이지 않아야 반응이 좋다는 인플루언서 의견을 먼저 받아들이는 유형입니다.',
    strength: '협업 관계는 부드럽지만, 맨 아래 작은 글씨 표시는 뒷광고로 제재받을 수 있습니다.',
    realTaskLink: '실제 과제에서는 본문 끝·더보기 뒤·흐린 글씨 표시를 반려해야 통과합니다.',
  },
  '계약 해지형': {
    tag: '계약 해지형',
    meaning: '지침에 어긋난 시안을 보낸 인플루언서와의 협업을 바로 끝내는 판단 유형입니다.',
    strength: '위험은 확실히 끊지만, 고칠 방법을 알려 주면 살릴 수 있던 캠페인 일정도 함께 잃습니다.',
    realTaskLink: '실제 과제에서는 반려 사유와 표준 문구를 함께 보내 수정본을 받는 쪽을 권합니다.',
  },
  '데이터 검증형': {
    tag: '데이터 검증형',
    meaning: '좋아 보이는 숫자일수록 실제 매출과 맞춰 보고, 전환 설정부터 확인하는 유형입니다.',
    strength: '허수에 광고비를 더 넣는 실수를 막고 경영진이 실제 숫자로 판단하게 합니다.',
    realTaskLink: '실제 퍼포먼스 과제에서 ROAS 800%를 보정해 다시 보고하는 첫 과제의 핵심입니다.',
  },
  '숫자 신뢰형': {
    tag: '숫자 신뢰형',
    meaning: '광고 대시보드의 숫자를 그대로 믿고 빠르게 예산 결정으로 옮기는 판단 유형입니다.',
    strength: '결정은 빠르지만, 전환이 두 번 세어진 숫자라면 매출 없이 광고비만 커집니다.',
    realTaskLink: '실제 과제에서는 대시보드 ROAS와 자사몰 매출을 대조한 뒤에 예산을 움직입니다.',
  },
  '전부 중단형': {
    tag: '전부 중단형',
    meaning: '숫자가 이상하면 원인이 밝혀질 때까지 광고를 모두 멈추는 판단 유형입니다.',
    strength: '추가 손실은 막지만, 정상으로 돌아가던 캠페인과 학습 중인 광고 세트까지 함께 멈춥니다.',
    realTaskLink: '실제 과제에서는 문제가 된 설정만 고치고 나머지 캠페인은 그대로 둡니다.',
  },
}

const DEFAULT_STYLE_GUIDE: ExperienceStyleGuide = {
  tag: '실무 판단형',
  meaning: '주어진 조건과 마감 안에서 나름의 근거를 세워 대응한 판단 스타일입니다.',
  strength: '현장 상황에 맞춰 선택 기준을 명확히 짚어 보려는 태도가 돋보입니다.',
  realTaskLink: '실제 60분 과제에서는 과정 로그와 팀장 Q&A를 통해 근거를 더 정교하게 다듬습니다.',
}

export function getExperienceStyleGuide(tag: string): ExperienceStyleGuide {
  return (
    EXPERIENCE_STYLE_GUIDES[tag] ?? {
      ...DEFAULT_STYLE_GUIDE,
      tag,
    }
  )
}

export const EXPERIENCE_SCENARIOS: Record<ExperienceRoleId, ExperienceRoleScenario> = {
  design: {
    id: 'design',
    label: '디자인 직군 체험',
    shortLabel: '디자인',
    subtitle: '빠진 조건을 묻고 근거로 A/B 시안과 유관부서 충돌을 푸는 하루',
    dailyGoal: '감으로 그리는 대신, 실제 지시 메일·A/B 비교 양식·유관부서 합의표로 실무 판단을 체험합니다.',
    fitPoints: [
      '애매한 요청을 들으면 빠진 기준부터 확인하고 시작한다.',
      '취향 논쟁 대신 비교 가능한 선택지와 근거를 낸다.',
      '마케팅·법무·개발의 충돌 속에서 사용자 경험과 일정을 같이 지킨다.',
    ],
    igniumSample: {
      certificateTitle: '디자이너 실무 과정 검증 인증서',
      sampleTrack: 'UX·UI 프로덕트 디자이너 · SOLV Mobility Pay',
      sampleCode: 'IGNIUM-SAMPLE-UX26',
      summaryLine:
        '누락 브리프 역질문(Gate 1), Lo-Fi·A/B 근거 제출(Gate 2), 돌발 변수 조율(Gate 3), Dev Mode QA·KPT까지 과정 로그로 증명합니다.',
      metrics: [
        { label: '종합 역량 지수', value: '88점', sub: '등급 A · 4대 역량 평균' },
        { label: '돌발 변수 조율', value: 'PASS', sub: '수용·절충·설득 통과' },
        { label: '문제 해석 · 파일 위생', value: '90 · 87', sub: '100점 만점 기준' },
        { label: '시각 완성도 · 소통', value: '86 · 89', sub: '제출 5회 · 역질문 4회' },
      ],
      timeline: [
        { time: '09:00', step: 'Gate 1 · 누락 조건 3건 BLUF 역질문' },
        { time: '11:00', step: 'Gate 2 · Lo-Fi 합의 & A/B 추천 3줄 근거' },
        { time: '14:20', step: 'Gate 3 · 긴급 스펙 변경 Decision Log 조율' },
        { time: '16:30', step: 'QA 완료 · Dev Mode 핸드오프 & KPT 회고' },
      ],
    },
    scenes: [
      {
        id: 'design-scene-1',
        timeLabel: '오전 09:00',
        title: '요청서에 빠진 3가지 조건 확인하기',
        situation:
          'SOLV Pay 첫 결제 2단계 이탈률이 38.4%로 급증해 개선 메일이 왔습니다. 3일 스프린트 일정이라 마음은 급한데, 정작 최소 기기 폭·법무 약관 길이·백엔드 API 수정 범위가 비어 있습니다.',
        quoteAuthor: '함께 일하는 기획자',
        quoteText: '일정이 빠듯하니 일단 초안 화면부터 쓱 잡아 주시면, 보면서 문구랑 개발 범위 맞출게요!',
        image: DESIGNER_TRACKS.uiux.heroImage,
        artifact: {
          type: 'email',
          badge: '지시 메일 샘플 · Stage 01 Gate 1',
          headerTitle: '[SOLV Pay 2.4] 온보딩·결제 2단계 개선 요청',
          metaLines: [
            '발신: 윤서연 프로덕트 디자인 리드 · 09:00',
            '개발 스프린트: 3 Days (iOS / Android 공통)',
          ],
          excerpt:
            '2단계 4과업 혼재로 이탈률이 높습니다. 시안 착수 전 누락 조건 3건을 확인해 Gate 1을 확정해 주세요.',
          rows: [
            { label: '2단계 이탈률', value: '38.4% → 목표 18.0% 이하', tone: 'critical' },
            { label: '안내 문구 대비', value: '3.1 : 1 (WCAG AA 4.5:1 미달)', tone: 'warning' },
            { label: '누락 조건 3건', value: '최소 기기 폭 · 법무 약관 길이 · API 수정 범위', tone: 'critical' },
          ],
          footerNote: '실제 60분 과제에서는 위 메일을 보고 AI 팀장에게 BLUF(결론 우선) Q&A로 답을 확정한 뒤 시안에 들어갑니다.',
        },
        question: '3일 일정 압박 속에서 가장 먼저 어떤 선택을 할까요?',
        choices: [
          {
            id: 'd1-quick-draft',
            title: '가장 흔한 375px 기준으로 여백이 넉넉한 와이어프레임 초안부터 빠르게 그려 가져가기',
            detail: '빈 화면으로 묻기보다 시안이 있어야 기획자와 개발자가 피드백을 빨리 준다고 판단합니다.',
            styleTag: '선시안 착수형',
            reaction: '초안 미팅은 빨랐지만 오후에 360px 최소 폭과 약관 4줄이 확정되며 레이아웃을 처음부터 다시 잡았습니다.',
            roleTakeaway: '가정으로 그린 시안은 기준이 바뀔 때 전체 재작업으로 이어지기 쉽습니다.',
          },
          {
            id: 'd1-ask',
            title: '최소 기기 폭·약관 분량·API 수정 범위 3가지만 10시 전까지 결론 우선(BLUF)으로 먼저 묻기',
            detail: '시안 전 재작업을 부를 3가지 전제 조건과 답변 마감 시각만 짧게 정리해 역질문합니다.',
            styleTag: '소통 조율형',
            reaction: '리드가 "핵심만 짚어 줬네요. 360px 기준·필수 약관 2줄·API 수정 불가 확정합니다"라며 Gate 1을 바로 승인했습니다.',
            roleTakeaway: '실무 디자이너는 그리기 전에 빠진 기준을 좁혀 물어 후반 재작업을 막습니다.',
            isRecommended: true,
          },
          {
            id: 'd1-copy-ref',
            title: '약관 길이가 바뀌어도 안 깨지게 접기(아코디언) 구조를 가정해 2단계 화면부터 나누기',
            detail: '텍스트 변수를 흡수할 수 있는 UI 패턴으로 먼저 설계해 일정 지연을 줄이려 합니다.',
            styleTag: '구조 방어형',
            reaction: '구조는 깔끔했지만 법무팀이 "결제 전 필수 고지는 펼침 노출이 원칙"이라고 알려와 수정이 필요했습니다.',
            roleTakeaway: '법무·기술 제약은 UI 패턴으로 추측하기보다 사전 확인으로 확정해야 안전합니다.',
          },
        ],
      },
      {
        id: 'design-scene-2',
        timeLabel: '오전 11:00',
        title: '모호한 "임팩트" 피드백을 A/B 비교안으로 풀기',
        situation:
          'ATELIER NORE 성수 팝업 패키지 초안에 "단정하긴 한데 인스타에서 뜨는 것처럼 한 방(임팩트)이 있었으면 좋겠다"는 코멘트가 왔습니다. 1도 별색 인쇄 예산은 고정입니다.',
        quoteAuthor: '브랜드 담당자',
        quoteText: '우리 톤을 잃진 않았으면 좋겠는데, 멀리서도 딱 눈에 들어오는 느낌이 부족해요.',
        image: DESIGNER_TRACKS.brand.heroImage,
        artifact: {
          type: 'approval',
          badge: '시안 검토 · A/B 비교 양식 샘플 · Stage 03 Gate 2',
          headerTitle: 'ATELIER NORE 팝업 패키지 리뷰 · #04-디자인리뷰',
          metaLines: [
            '피드백 마감: 오늘 14:30 · 02. WIP 공유',
            '필수 검증: 실제 한글 2줄 이상 테스트 · 한글 이탤릭 금지',
          ],
          rows: [
            { label: '현재 이슈', value: '온·오프라인 톤 일치도 42%', tone: 'warning' },
            { label: '인쇄 예산 제약', value: '1도 별색 고정 (다색·그라데이션 불가)', tone: 'critical' },
            { label: '피드백 요지', value: '"브랜드 톤은 유지하되 원거리 임팩트 강화"', tone: 'normal' },
          ],
          footerNote: '실제 과제에서는 안전안(A안)과 도전안(B안)을 나란히 두고 추천안·3줄 근거를 공유합니다.',
        },
        question: '1도 인쇄 예산을 지키면서 모호한 피드백에 어떻게 답할까요?',
        choices: [
          {
            id: 'd2-trend',
            title: '최신 성수 팝업 트렌드에 맞춰 2색 그라데이션 띠지와 대형 모노그램으로 분위기 전환하기',
            detail: '팀이 말한 "눈에 띄는 한 방"을 확실히 주기 위해 과감한 색·패턴 변화를 시도합니다.',
            styleTag: '트렌드 직행형',
            reaction: '주목도는 높았지만 1도 별색 인쇄 예산을 넘겼고 "우리 공방의 차분한 결이 사라졌다"는 평을 들었습니다.',
            roleTakeaway: '비용 제약과 브랜드 성격을 확인하지 않고 스타일을 뒤집으면 승인받기 어렵습니다.',
          },
          {
            id: 'd2-polish',
            title: '기존 안의 여백과 행간만 정교하게 다듬은 단일 시안에 디자인 논리 5줄을 붙여 설득하기',
            detail: '예산과 톤을 지키는 최선의 안 하나에 집중해 흔들리지 않는 기준을 설명합니다.',
            styleTag: '완성도 고집형',
            reaction: '시안은 단정했지만 상대방 입장에선 달라진 폭이 잘 보이지 않아 "결국 이전과 비슷하다"는 답이 돌아왔습니다.',
            roleTakeaway: '원칙을 지키면서도 비교 가능한 대안을 보여 주어야 상대가 선택하고 납득할 수 있습니다.',
          },
          {
            id: 'd2-clarify',
            title: '1도 예산 내 "타이포 스케일 강화(A안)" vs "배경 명암 반전(B안)"을 나란히 두고 추천 3줄 근거 제시하기',
            detail: '"임팩트"를 선택 가능한 두 디자인 변수로 바꿔 보여 주고, 디자이너 추천안과 이유를 적습니다.',
            styleTag: '기준 정리형',
            reaction: '리드와 마케터가 두 안을 비교하자마자 "B안 배경 반전에 A안 글자 크기를 쓰자"며 10분 만에 합의했습니다.',
            roleTakeaway: '모호한 형용사를 구체적 비교 선택지와 추천 근거로 바꾸는 것이 실무 설득력입니다.',
            isRecommended: true,
          },
        ],
      },
      {
        id: 'design-scene-3',
        timeLabel: '오후 2:20',
        title: '마케터·법무·개발 충돌을 한 번에 조율하기',
        situation:
          'LUMEN WIN26 프로모션 오픈 전날, 마케터·법무·개발자의 서로 다른 요구가 동시에 들어왔습니다. 내일 14:00 오픈 마감은 바꿀 수 없습니다.',
        quoteAuthor: '마케터 · 개발자 동료',
        quoteText: '혜택 임팩트랑 버튼 노출도 중요하고, 저사양 폰에서 스크롤도 절대 버벅이면 안 돼요!',
        image: DESIGNER_TRACKS.content.heroImage,
        artifact: {
          type: 'table',
          badge: '유관부서 합의 · Decision Log 샘플 · Stage 05 Gate 3',
          headerTitle: 'LUMEN WIN26 긴급 스펙 & 성능 충돌 점검표',
          metaLines: [
            '마감: 내일 14:00 고정 · 모바일 80% · 목표 전환율 8%→15%',
            '요청 기록: 수용 / 절충 / 설득 분류 필요',
          ],
          rows: [
            { label: '마케터 요청', value: '"10,000원" 임팩트 강화 + CTA 버튼 상·중·하 3곳 배치', tone: 'warning' },
            { label: '법무·PM 추가', value: '하단 쿠폰 고지 3줄 + 헤드카피 2줄 추가', tone: 'critical' },
            { label: '개발자 경고', value: '실시간 CSS 블러 적용 시 구형 폰 프레임 저하', tone: 'critical' },
          ],
          footerNote: '실제 과제에서는 Decision Log 양식에 수용(Accept)·절충(Compromise)·설득(Pushback) 근거를 적습니다.',
        },
        question: '충돌이 겹친 상황에서 어떤 중재안을 제출할까요?',
        choices: [
          {
            id: 'd3-balance',
            title: '법무 고지 3줄·숫자 Bold는 수용, CSS 블러는 정적 WebP로 대체, CTA 3곳은 하단 고정 1개로 설득하기',
            detail: '전환 목적·법적 필수 조건·로딩 성능을 모두 지키는 수용·절충·설득안을 정리합니다.',
            styleTag: '사용자 배려형',
            reaction: '개발자가 "WebP 대체로 60fps 유지된다"며 반겼고, 마케터도 하단 고정 CTA 1개로 합의해 제시간에 배포했습니다.',
            roleTakeaway: '모든 요구를 다 담기보다 핵심 목표와 제약 사이에서 대안을 쪼개는 중재가 실무 역량입니다.',
            isRecommended: true,
          },
          {
            id: 'd3-all',
            title: '팀 갈등을 줄이기 위해 버튼 3곳·고지 3줄·블러 효과까지 여백을 좁혀 내일 14시 안에 전부 넣기',
            detail: '요청받은 스펙을 빠짐없이 반영해 오픈 마감과 부서 만족을 동시에 맞추려 합니다.',
            styleTag: '전부 수용형',
            reaction: '오픈은 제시간에 했지만 페이지가 무거워지고 버튼이 중복돼 모바일 이탈률이 오히려 올랐습니다.',
            roleTakeaway: '전부 수용한 결과물은 결국 사용자 불편과 KPI 하락으로 이어집니다.',
          },
          {
            id: 'd3-delay',
            title: '법무 추가분과 성능 최적화 검증 시간을 확보하기 위해 오픈 일정을 이틀 미루자고 공식 요청하기',
            detail: '완성도와 안정성을 지키기 위해 무리한 밤샘 타협 대신 일정 재조정을 요청합니다.',
            styleTag: '일정 연기형',
            reaction: '시안 완성도는 높았지만 WIN26 프로모션 첫 주말 트래픽을 놓쳐 마케팅 목표를 달성하지 못했습니다.',
            roleTakeaway: '고정 마감 상황에서는 일정 연기보다 범위를 대체·경량화하는 기술이 필요합니다.',
          },
        ],
      },
    ],
  },

  sales: {
    id: 'sales',
    label: '영업 · 영업관리 직군 체험',
    shortLabel: '영업 · 영업관리',
    subtitle: '숫자와 현장 근거를 바탕으로 고객·매장·회사가 모두 남는 해법을 찾는 하루',
    dailyGoal: '말솜씨 대신 CRM 리드·판촉 ROI·마진 결재 양식을 보며 실전 영업 판단을 체험합니다.',
    fitPoints: [
      '설명보다 먼저 상대의 병목과 결재 기준을 물어 핵심을 짚는다.',
      '지표(마진율·ROI·품절률)를 읽고 현장에서 작동할 대안을 만든다.',
      '거절이나 할인 압박 앞에서도 회사와 고객 모두가 받아들일 교환 조건을 찾는다.',
    ],
    igniumSample: {
      certificateTitle: '영업·영업관리 실무 과정 검증 인증서',
      sampleTrack: '영업 · B2B 솔루션 · VECTRA Cloud',
      sampleCode: 'IGNIUM-SAMPLE-B2B26',
      summaryLine:
        'CRM 리드 정제, 목표 이익률(25%) 견적 산출, 돌발 할인 협상 방어, 최종 수주 보고까지 과정 로그로 증명합니다.',
      metrics: [
        { label: 'CRM 리드 정제율', value: '100% (3/3)', sub: '단위·중복·빈칸 오류 적출' },
        { label: '목표 마진율(25%) 준수', value: '27.8% PASS', sub: '제안가 7,200만 원 방어' },
        { label: '돌발 협상 대안 논리', value: '91 / 100', sub: '2년 계약·분할 결제 설계' },
        { label: '종합 역량 지수', value: '89점', sub: '등급 A · 질의 3회' },
      ],
      timeline: [
        { time: '09:00', step: 'CRM 14건 정제 및 A급 핵심 고객 3곳 선별' },
        { time: '11:00', step: '원가 5,200만 기반 1차 견적·설치비 분리' },
        { time: '14:30', step: '15% 할인 요구 방어 · 2년 약정 대안 회신' },
        { time: '16:30', step: '3곳 통합 수주 일정 및 재발 방지 보고' },
      ],
    },
    scenes: [
      {
        id: 'sales-scene-1',
        timeLabel: '오전 09:00',
        title: '첫 미팅, 15분 안에 진짜 도입 기준 끌어내기',
        situation:
          '한빛테크(LD-102) 구매팀 박준서 과장이 연간 솔루션 견적을 급히 요청해 15분 화상 미팅이 잡혔습니다. 경쟁사 제안서도 같이 보고 있어 시간이 빡빡합니다.',
        quoteAuthor: '한빛테크 박준서 과장',
        quoteText: '다른 업체 제안도 같이 검토 중이라, 우리 사내 조건이랑 맞는지 15분 안에 확인하고 싶습니다.',
        image: DESIGNER_TRACKS['sales-b2b'].heroImage,
        artifact: {
          type: 'email',
          badge: '지시 메일 · CRM 리드 요약 샘플 · Stage 01',
          headerTitle: '[VECTRA Cloud] 한빛테크(LD-102) 긴급 견적 요청',
          metaLines: [
            '팀장 지시: BANT 4요소 충족 + 최소 이익률 25% 이상 유지',
            '고객 표기: 예산 "8,000만원" · 분기 내 도입 희망',
          ],
          rows: [
            { label: '고객 요구', value: '초기 설치비 + 1년 사용료 포함 오늘 중 1차 견적', tone: 'warning' },
            { label: '내부 원가 기준', value: '원가 5,200만 원 고정 (할인 마지노선 13.3%)', tone: 'critical' },
            { label: '경쟁 우위', value: '사내 ERP 즉시 연동 · 설치 기간 2주 단축', tone: 'normal' },
          ],
          footerNote: '실제 과제에서는 14건 CRM 표에서 단위 오류·빈칸·중복을 정제한 뒤 A급 3곳을 골라 견적을 냅니다.',
        },
        question: '15분 미팅이 시작되자마자 어떤 흐름으로 대화를 열까요?',
        choices: [
          {
            id: 's1-pitch',
            title: '시간이 짧으니 경쟁사 대비 핵심 기능 비교표와 동종 업계 도입 사례 3건부터 브리핑하기',
            detail: '바쁜 고객에게 우리 제품만의 장점을 빠르게 각인시켜야 견적 검토 대상에 남는다고 봅니다.',
            styleTag: '성실 설명형',
            reaction: '기능 설명에 10분을 쓰고 나니 박 과장이 "기능은 다 비슷하니 견적서만 메일로 보내 주세요"라며 끊었습니다.',
            roleTakeaway: '상대가 무엇을 걱정하는지 듣지 않고 설명하면 기능 비교에서 가격 경쟁으로 밀립니다.',
          },
          {
            id: 's1-discount',
            title: '예산 8,000만 원 선에서 이번 분기 도입 시 적용 가능한 1차 할인 폭부터 먼저 안내하기',
            detail: '구매팀이 가장 민감하게 보는 가격 기대치를 초반에 맞춰 다음 단계로 넘어가려 합니다.',
            styleTag: '가격 승부형',
            reaction: '할인 폭부터 열었더니 박 과장이 요구 조건 확인도 전에 추가 할인을 전제로 비교하기 시작했습니다.',
            roleTakeaway: '가치와 우선순위를 확인하기 전의 선제 할인은 협상 여력을 스스로 줄입니다.',
          },
          {
            id: 's1-listen',
            title: '"경쟁사와 비교하실 때 가장 걸리는 일정·연동 조건과 내부 결재 기준 2가지만 먼저 여쭤봐도 될까요?" 묻기',
            detail: '박 과장이 진짜 급한 이유(ERP 연동, 분기 마감, 결재 기준)를 먼저 파악해 맞춤형 제안을 냅니다.',
            styleTag: '경청·신뢰형',
            reaction: '박 과장이 "사실 다음 달 감사 전까지 ERP 연동이 꼭 끝나야 하는데 다른 데는 6주 걸린대요"라며 핵심 기준을 꺼냈습니다.',
            roleTakeaway: '영업의 출발점은 말하기가 아니라 상대의 결정 기준을 묻는 질문입니다.',
            isRecommended: true,
          },
        ],
      },
      {
        id: 'sales-scene-2',
        timeLabel: '오전 11:00',
        title: '매장 철수 요청 앞에서 데이터로 대안 만들기',
        situation:
          '유통 거래처 10곳의 순 판촉 ROI(+52.0% 목표)를 점검하는 날, 매장 점장님이 신상품이 안 나간다며 이번 주에 빼겠다고 연락했습니다. 가 보니 동선 구석 맨 아래 칸에 POP 없이 놓여 있습니다.',
        quoteAuthor: '생활용품 매장 점장님',
        quoteText: '물건은 괜찮은데 회전이 안 돼서 자리만 차지하네요. 다른 잘 팔리는 상품으로 채워야겠어요.',
        image: DESIGNER_TRACKS['sales-retail'].heroImage,
        artifact: {
          type: 'table',
          badge: '매장 점검 · 판촉 ROI 리포트 샘플 · Stage 02',
          headerTitle: 'NORDIC HOME · 10개 거래처 행사 수익성 & 현장 현황',
          metaLines: [
            '정제 10곳 목표: 순 행사 ROI +52.0% 이상 유지',
            '예산 과제: 적자 거래처 2곳 손실(-690만) 축소 및 우량처 재배치',
          ],
          rows: [
            { label: '매장 진열 상태', value: '발밑 맨 아래 칸 구석 (가격·혜택 POP 없음)', tone: 'warning' },
            { label: '적자 2곳 행사비', value: '2,100만 투입 → 순손실 -690만 원', tone: 'critical' },
            { label: '절감 재원 여력', value: '적자처 조정 시 우량·테스트 지원금 확보 가능', tone: 'normal' },
          ],
          footerNote: '실제 과제에서는 거래처 실적표의 오타·음수 반품·NaN을 정리해 ROI를 직접 계산합니다.',
        },
        question: '점장님께 어떤 제안으로 매대와 수익성을 함께 지킬까요?',
        choices: [
          {
            id: 's2-shelf',
            title: '"딱 1주일만 눈높이 칸 이동 + 한 줄 POP를 붙이고, 목표 회전 미달 시 즉시 회수하겠습니다" 제안하기',
            detail: '진열 위치라는 현장 원인을 짚고, 기한과 철수 약속을 분명히 걸어 점장님 부담을 없앱니다.',
            styleTag: '현장 해결형',
            reaction: '점장님이 "1주 테스트 후 안 되면 회수해 준다니 한 번 옮겨 봅시다"라며 눈높이 매대를 내주어 주말 판매가 2배 뛰었습니다.',
            roleTakeaway: '영업관리는 감정이 아니라 기간·기준이 담긴 현장 가설로 상대를 움직입니다.',
            isRecommended: true,
          },
          {
            id: 's2-beg',
            title: '진열을 유지해 주는 조건으로 다음 달 추가 사은품·할인 지원금을 먼저 제시하기',
            detail: '매출 부담을 덜어 드려 매대 철수 결정을 한 달만 미루려 합니다.',
            styleTag: '관계 호소형',
            reaction: '자리는 남았지만 바닥 구석 진열이 그대로라 사은품 비용만 추가로 나가고 ROI가 적자로 돌아섰습니다.',
            roleTakeaway: '원인 진단 없는 추가 지원은 오히려 행사 수익률(ROI)을 깎아먹습니다.',
          },
          {
            id: 's2-pull',
            title: '점장님 판단을 존중해 이번 주 바로 물량을 회수하고 잘 팔리는 타 지점으로 돌리기',
            detail: '마찰 없이 재고를 회수해 효율이 확인된 매장에 물량을 집중합니다.',
            styleTag: '신속 수용형',
            reaction: '회수는 깔끔했지만 해당 상권 거점 매대를 잃어 분기 신규 발주처가 한 곳 줄었습니다.',
            roleTakeaway: '손실 관리도 중요하지만 한 번 빠진 매대는 다시 들어가기 어렵다는 점도 따져야 합니다.',
          },
        ],
      },
      {
        id: 'sales-scene-3',
        timeLabel: '오후 2:30',
        title: '계약 직전 "15% 할인(이익률 23.5%)" 요구 방어',
        situation:
          '한빛테크가 경쟁사 견적을 들며 15% 할인(6,800만 원)을 요구했습니다. 원가 5,200만 원 기준 6,800만 원은 이익률 23.5%로 회사 최소 기준(25.0%)에 걸려 결재가 나지 않습니다.',
        quoteAuthor: '한빛테크 박준서 과장',
        quoteText: '경쟁사가 6,800만 원에 맞춘다고 해서요. 그 선에 맞춰 주시면 오늘 바로 품의 올리겠습니다.',
        image: DESIGNER_TRACKS['sales-b2b'].heroImage,
        artifact: {
          type: 'approval',
          badge: 'B2B 견적·마진 결재 양식 샘플 · Stage 03 돌발 협상',
          headerTitle: 'VECTRA Cloud · 한빛테크(LD-102) Deal Desk 검토표',
          metaLines: [
            '내부 승인 규정: 이익률 = (제안가 - 원가) ÷ 제안가 ≥ 25.0%',
            '원가: 5,200만 원 고정 · 정가: 8,000만 원',
          ],
          rows: [
            { label: '고객 요구(15%↓)', value: '6,800만 원 → 이익률 23.5% (FAIL · 결재 불가)', tone: 'critical' },
            { label: '25% 최소 기준가', value: '6,934만 원 이상 (최대 할인 13.3%)', tone: 'warning' },
            { label: '경쟁사 대비 강점', value: '구축 2주 단축 · 감사 전 ERP 연동 가능', tone: 'normal' },
          ],
          footerNote: '실제 과제에서는 마진 계산기로 25% 이상 가격을 맞춘 뒤 고객 회신 메일을 작성합니다.',
        },
        question: '계약 파기를 막고 회사 기준(25%)도 지키려면 어떻게 답할까요?',
        choices: [
          {
            id: 's3-givein',
            title: '우선 6,800만 원(23.5%) 예외 승인을 팀장님께 요청해 대형 고객사 레퍼런스부터 잡기',
            detail: '1.5%p 마진 부족보다 이번 분기 대형 계약 수주와 내년 갱신 매출이 더 크다고 봅니다.',
            styleTag: '성과 직진형',
            reaction: '재무 결재에서 이익률 25% 미달(FAIL)로 반려돼, 시간만 잃은 채 고객에게 다시 말을 꺼내야 했습니다.',
            roleTakeaway: '원가와 승인 규칙을 넘는 양보는 계약 지연과 내부 신뢰 하락을 부릅니다.',
          },
          {
            id: 's3-tradeoff',
            title: '10% 할인(7,200만·이익률 27.8%) + 2년 약정·분기 분할 결제·2주 내 조기 ERP 연동을 교환 제안하기',
            detail: '단가 25%+ 선은 지키면서 고객의 당장 현금 유출과 감사 전 구축 일정을 해결해 줍니다.',
            styleTag: '상생 협상형',
            reaction: '박 과장이 "분기 분할로 올해 예산에 맞고 2주 안에 연동되면 감사 일정도 딱 맞네요"라며 7,200만 원에 합의했습니다.',
            roleTakeaway: '가격을 못 깎는 대신 고객이 겪는 현금·일정 부담을 교환 조건으로 엮는 것이 협상입니다.',
            isRecommended: true,
          },
          {
            id: 's3-reject',
            title: '원가 구조상 6,934만 원 미만은 불가함을 정중히 밝히고 현재 1차 견적가(7,600만) 유지하기',
            detail: '저마진 선례를 남기지 않기 위해 정가 중심의 원칙과 서비스 품질 기준을 강조합니다.',
            styleTag: '원칙 고수형',
            reaction: '원칙은 지켰지만 대안 선택지가 없어 박 과장이 다음 날 경쟁사와 계약 진행을 통보했습니다.',
            roleTakeaway: '원칙을 지키면서도 상대가 수용할 수 있는 선택지를 함께 열어야 거래가 성사됩니다.',
          },
        ],
      },
    ],
  },

  admin: {
    id: 'admin',
    label: '경영 · 사무 직군 체험',
    shortLabel: '경영 · 사무',
    subtitle: '증빙·전결·법정 보존연한을 지키면서 현업이 일할 길을 찾아 주는 하루',
    dailyGoal: '법인카드 검수표·전자결재 품의서·보존연한 대조표 샘플을 보며 실전 판단을 체험합니다.',
    fitPoints: [
      '서명이나 관행보다 증빙 숫자와 규정 근거를 한 번 더 확인한다.',
      '단순 거절로 끝내지 않고 어떤 서류·절차로 풀 수 있는지 함께 안내한다.',
      '법정 기한(원천세·4대보험·금품청산·보존연한)을 놓치지 않고 꼼꼼히 챙긴다.',
    ],
    igniumSample: {
      certificateTitle: '경영·사무 실무 과정 검증 인증서',
      sampleTrack: '총무 · 사무행정 · MERIDIAN Trading',
      sampleCode: 'IGNIUM-SAMPLE-ADM26',
      summaryLine:
        '법인카드 규정 검수, 1원 단위 수치 정합성, 위임전결·보존연한 돌발 대응, 마감 EOD 보고까지 과정 로그로 증명합니다.',
      metrics: [
        { label: '증빙·규정 오류 적출률', value: '100% (6/6)', sub: '주말·심야·증빙 누락 검수' },
        { label: '수치 정합성 (1원 단위)', value: '일치 PASS', sub: '연간 예산 2,640,000원 산출' },
        { label: '돌발 규정 조율 대응', value: '92 / 100', sub: '위임전결·법무/재무 합의선' },
        { label: '종합 역량 지수', value: '90점', sub: '등급 A · 질의 3회' },
      ],
      timeline: [
        { time: '09:00', step: '11월 법인카드 12건 규정 검수·소명 요청' },
        { time: '11:00', step: '견적 3부 비교 · 연간 예산 1원 단위 품의' },
        { time: '14:15', step: '380만 원 팀장 전결 요청 방어 · 결재선 수정' },
        { time: '16:30', step: '법정 보존연한 8박스 분류 및 EOD 보고' },
      ],
    },
    scenes: [
      {
        id: 'admin-scene-1',
        timeLabel: '오전 09:00',
        title: '팀장 서명이 붙은 휴일 심야 법인카드 전표 검수',
        situation:
          '11월 법인카드 정산 12건을 검수하다가 일요일 밤 23:20 호프집 180,000원 결제 건(CD-12)을 발견했습니다. "팀 회식비" 메모와 팀장 승인 서명은 있지만 사유서와 참석자 명단이 없습니다.',
        quoteAuthor: '영수증을 낸 영업2팀 과장',
        quoteText: '팀장님도 참석하셨고 서명까지 다 받았는데, 바쁜데 이번 건만 그냥 정산해 주시면 안 될까요?',
        image: DESIGNER_TRACKS['admin-ga'].heroImage,
        artifact: {
          type: 'table',
          badge: '법인카드 전표 검수표 샘플 · Stage 01',
          headerTitle: 'corp_card_202611.csv · 규정 대조 결과 (발췌)',
          metaLines: [
            '회사 규정: 참석자·업무 목적 필수 · 휴일/심야/주류는 사유서 또는 환수',
            '감사 기준: 결재 서명이 있어도 객관적 증빙 없으면 사적 사용 간주 위험',
          ],
          rows: [
            { label: '승인번호 CD-12', value: '11-29 (일) 23:20 · 호프집(주점) · 180,000원', tone: 'critical' },
            { label: '기재 및 결재', value: '"팀 회식비" · 팀장 승인 서명만 존재', tone: 'warning' },
            { label: '누락 증빙', value: '휴일·심야 사용 사유서 · 참석자 명단 없음', tone: 'critical' },
          ],
          footerNote: '실제 60분 과제에서는 12건의 법인카드 사용 내역 중 반려·소명·환수 대상 6건을 직접 골라 냅니다.',
        },
        question: '팀장 서명이 있는 이 전표를 어떻게 처리할까요?',
        choices: [
          {
            id: 'a1-pass',
            title: '팀장 승인 서명이 있으므로 이번 달은 복리후생비로 정산하고 다음 달부터 증빙 강화 공지하기',
            detail: '상급자가 이미 확인한 건을 다시 되돌리면 현업 마찰이 커진다고 판단해 결산을 우선 닫습니다.',
            styleTag: '서명 신뢰형',
            reaction: '당장 정산은 끝났지만 몇 달 뒤 세무 점검에서 "증빙 없는 휴일 심야 주점 결제"로 지적받아 손금 불산입 처리됐습니다.',
            roleTakeaway: '결재 서명은 내부 확인 표시일 뿐, 세무상 업무 관련성을 증명해 주지 못합니다.',
          },
          {
            id: 'a1-ask',
            title: '정산 보류 후 "업무 사유서·참석자 명단(또는 개인 결제 시 환수 계좌)"과 회신 기한을 함께 안내하기',
            detail: '서명만으로는 처리할 수 없는 이유와 어떤 서류를 내면 승인되는지 명확히 짚어 요청합니다.',
            styleTag: '근거 확인형',
            reaction: '과장님이 "오해가 생길 수 있겠네요"라며 사유서와 참석자 명단을 보내왔고 감사에서도 문제없이 통과했습니다.',
            roleTakeaway: '경영·사무는 규정을 근거로 막되 상대가 바로 보완할 방법을 함께 건네는 일입니다.',
            isRecommended: true,
          },
          {
            id: 'a1-reject',
            title: '휴일 심야 주점은 규정 위반이므로 예외 없이 일괄 정산 반려 사유만 적어 돌려보내기',
            detail: '세무 리스크를 원천 차단하기 위해 불인정 조항만 명시해 즉시 반려합니다.',
            styleTag: '원칙 통보형',
            reaction: '과장님이 예외 사유서로 풀 수 있는지, 환수 계좌가 어디인지 몰라 메신저로 세 번이나 다시 물었습니다.',
            roleTakeaway: '반려할 때 필요한 후속 조치(보완 서류 vs 환수 절차)를 안 적으면 불필요한 재문의가 쌓입니다.',
          },
        ],
      },
      {
        id: 'admin-scene-2',
        timeLabel: '오후 2:15',
        title: '380만 원 외주 품의, "팀장 전결로 오늘 끝내 달라"',
        situation:
          '마케팅팀이 3,800,000원 외주 영상 제작 용역 품의를 올리며 "촬영이 다음 주라 오늘 결재가 나야 하니 팀장 전결로 바로 올려 달라"고 재촉합니다.',
        quoteAuthor: '마케팅팀 이준수 과장',
        quoteText: '합의부서 돌리면 다음 주로 넘어갈 것 같아서요. 일단 팀장님 전결로 오늘 승인만 먼저 냅시다!',
        image: DESIGNER_TRACKS['admin-fpa'].heroImage,
        artifact: {
          type: 'approval',
          badge: '전자결재 품의서 · 위임전결 규정 샘플 · Stage 03 돌발 요청',
          headerTitle: '외주 영상 제작 용역 계약 품의 검토 (ADM-20261208)',
          metaLines: [
            '요청 금액: 3,800,000원 (VAT 별도) · 촬영 일정 다음 주',
            '결재선 규정: 위임전결표 & 필수 합의부서 준수',
          ],
          rows: [
            { label: '팀장 전결 한도', value: '100만 원 미만 (요청 380만 원 → 한도 초과)', tone: 'critical' },
            { label: '적법 전결권자', value: '본부장 전결 (500만 원 미만)', tone: 'normal' },
            { label: '필수 합의부서', value: '법무팀(계약 체결) · 재무팀(예산 집행)', tone: 'warning' },
          ],
          footerNote: '실제 과제에서는 품의서 결재선을 올바르게 고치고 현업 담당자에게 보낼 회신 메시지를 씁니다.',
        },
        question: '다음 주 촬영 일정을 지키면서도 규정을 어기지 않으려면 어떻게 대응할까요?',
        choices: [
          {
            id: 'a2-skip',
            title: '촬영 공백을 막기 위해 우선 팀장 전결로 상신하고, 사후에 본부장·법무팀에 공유 메일 남기기',
            detail: '현업 일정 차질을 막는 것이 급선무라 우선 결재를 낸 뒤 사후 보고로 보완하려 합니다.',
            styleTag: '요청 수용형',
            reaction: '결재선 위반으로 감사 지적을 받았고, 나중에 계약서 독소 조항이 발견됐을 때 법무 검토 기록이 없어 문제가 커졌습니다.',
            roleTakeaway: '합의와 전결권은 회사를 지키는 안전장치이므로 급할수록 건너뛰면 안 됩니다.',
          },
          {
            id: 'a2-split',
            title: '사전 기획(190만)과 본 촬영(190만)으로 계약을 두 건으로 나눠 검토 부담을 줄이기',
            detail: '단위 금액을 낮춰 결재 절차를 가볍게 통과시킬 방법을 고민합니다.',
            styleTag: '편법 제안형',
            reaction: '같은 목적의 한 계약을 금액만 나눈 사실이 결산에서 확인돼 "전결 회피 분할 상신" 경위서를 썼습니다.',
            roleTakeaway: '규정을 피하려는 쪼개기는 가장 먼저 감사에 걸리는 위험한 습관입니다.',
          },
          {
            id: 'a2-route',
            title: '본부장 전결 + 법무·재무 합의로 결재선을 고쳐 재상신하고, 합의부서에 오늘 사전 검토 요청하기',
            detail: '규정 결재선은 정확히 지키되, 계약서 초안과 견적서를 미리 넘겨 오늘 안에 끝나게 일정을 당깁니다.',
            styleTag: '규정 안내형',
            reaction: '법무·재무 담당자가 사전 검토를 바로 마쳐 주어 당일 퇴근 전 본부장 결재까지 한 번에 끝났습니다.',
            roleTakeaway: '훌륭한 총무·기획 실무는 규정을 지키면서 속도를 내는 우회 경로(사전 협의)를 만들어 줍니다.',
            isRecommended: true,
          },
        ],
      },
      {
        id: 'admin-scene-3',
        timeLabel: '오후 4:30',
        title: '창고 과밀로 내려온 전표·근로계약서 파쇄 지시',
        situation:
          '총무팀장님이 창고가 꽉 찼다며 "3년 지난 회계 전표랑 2년 전 퇴사자 근로계약서 박스는 오늘 다 파쇄해 달라"고 지시했습니다. 기준 시점은 2026년 12월입니다.',
        quoteAuthor: '총무팀장',
        quoteText: '이미 몇 년 지난 서류들이라 다시 꺼내 볼 일 없어요. 오늘 파쇄 업체 불러서 한 번에 비웁시다.',
        image: DESIGNER_TRACKS['admin-hr'].heroImage,
        artifact: {
          type: 'table',
          badge: '법정 보존연한 대조표 · 폐기 보고 양식 샘플 · Stage 04',
          headerTitle: 'archive_boxes.csv · 창고 문서 박스 보존연한 점검',
          metaLines: [
            '기준 시점: 2026년 12월 · 팀장 지시: 공간 확보를 위한 일괄 파쇄',
            '폐기 절차: 보존연한 만료 확인 → 폐기 품의 결재 → 파기확인서 보관',
          ],
          rows: [
            { label: '회계 전표·증빙', value: '5년 보존 (상법 제33조·국세기본법) → 3년 경과는 보존 필수', tone: 'critical' },
            { label: '근로계약서', value: '퇴직 후 3년 보존 (근로기준법 제42조) → 2년 경과는 보존 필수', tone: 'critical' },
            { label: '사내 공지·단순 사본', value: '사내 규정 1년 (만료 박스만 폐기 가능)', tone: 'normal' },
          ],
          footerNote: '실제 과제에서는 8개 문서 박스 중 폐기 절차에 올릴 수 있는 박스만 정확히 골라 EOD 보고를 씁니다.',
        },
        question: '팀장님의 파쇄 지시에 어떻게 보고하고 대안을 낼까요?',
        choices: [
          {
            id: 'a3-propose',
            title: '보존연한이 지난 사본 박스만 폐기 품의에 올리고, 법정 보존 박스는 스캔·외부 문서고 이관 제안하기',
            detail: '상법·근로기준법 조항과 함께 폐기 가능 박스 vs 공간 확보 대안을 한 번에 보고합니다.',
            styleTag: '대안 제시형',
            reaction: '팀장님이 "법정 기간이 아직 남았군요. 당장 사본만 비우고 나머지는 외부 문서고 이관으로 진행합시다"라고 바로 승인했습니다.',
            roleTakeaway: '좋은 보고는 상사의 지시를 그냥 거절하지 않고 법적 근거와 실행 대안을 나란히 냅니다.',
            isRecommended: true,
          },
          {
            id: 'a3-obey',
            title: '팀장님 지시에 따라 이미 회계 결산이 끝난 3년 전 전표 박스부터 우선 파쇄 일정 잡기',
            detail: '당장 창고 공간을 비워야 하는 팀 운영 상황과 지시를 우선해 실무상 덜 보는 서류부터 정리합니다.',
            styleTag: '지시 이행형',
            reaction: '창고는 비웠지만 다음 해 세무 조사에서 전표 원본을 내지 못해 가산세와 소명 불이익을 받았습니다.',
            roleTakeaway: '결산이 끝나도 세법·상법상 보존연한 5년이 지나지 않은 서류는 절대 임의 폐기할 수 없습니다.',
          },
          {
            id: 'a3-keep',
            title: '혹시 모를 감사와 노동청 분쟁을 막기 위해 창고 박스 8개 전체를 일단 폐기 보류로 보고하기',
            detail: '오폐기 위험을 완전히 없애기 위해 어떤 문서도 버리지 않는 가장 보수적인 안을 올립니다.',
            styleTag: '전부 보관형',
            reaction: '위법은 피했지만 사내 규정 1년이 지난 단순 사본까지 남아 창고 과밀 문제가 해결되지 않았습니다.',
            roleTakeaway: '버려도 되는 것과 반드시 지켜야 하는 것을 법령으로 갈라 내야 실제 운영 문제가 풀립니다.',
          },
        ],
      },
    ],
  },
  marketing: {
    id: 'marketing',
    label: '마케팅 · 광고 직군 체험',
    shortLabel: '마케팅 · 광고',
    subtitle: '숫자가 진짜인지 확인하고, 광고법과 개인정보 규칙 안에서 성과를 내는 하루',
    dailyGoal: 'CRM 발송 검수표·인플루언서 시안·광고 전환 리포트 샘플을 보며 실전 판단을 체험합니다.',
    fitPoints: [
      '좋아 보이는 숫자일수록 실제 매출과 한 번 더 맞춰 본다.',
      '윗선의 요청이 법에 걸리면 근거를 들되, 법 안에서 할 수 있는 대안을 함께 낸다.',
      '광고 문구와 협찬 표시를 소비자 눈높이에서 확인한다.',
    ],
    igniumSample: {
      certificateTitle: '마케팅·광고 실무 과정 검증 인증서',
      sampleTrack: 'CRM · 라이프사이클 · 이그노 커머스',
      sampleCode: 'IGNIUM-SAMPLE-MKT26',
      summaryLine:
        '발송 모수의 동의 검증, 대조군 증분 계산, 야간 발송 요청 방어, 발송 전 법정 표기 검수까지 과정 로그로 증명합니다.',
      metrics: [
        { label: '트래킹·법령 오류 적출률', value: '100% (6/6)', sub: '미동의·수신거부·시간 조건' },
        { label: '수치 정합성', value: '일치 PASS', sub: '증분 구매 144건 산출' },
        { label: '위기 대응', value: '91 / 100', sub: '22시 발송 요청 방어·대안' },
        { label: '종합 역량 지수', value: '89점', sub: '등급 A · 질의 2회' },
      ],
      timeline: [
        { time: '09:00', step: '장바구니 이탈 모수 12명 표본 동의 검증' },
        { time: '11:00', step: '지난 발송 대조군 비교 · 증분 144건' },
        { time: '14:20', step: '22시 전체 발송 요청 방어 · 야간 동의자 15,600명' },
        { time: '16:00', step: '발송 전 검수표 4개 항목 수정 · EOD' },
      ],
    },
    scenes: [
      {
        id: 'mkt-scene-1',
        timeLabel: '오후 2:20',
        title: '"오늘 밤 10시, 회원 10만 명에게 쿠폰 푸시. (광고)는 빼고요"',
        situation:
          '영업본부장이 오늘 22:00에 전체 회원 10만 명에게 "깜짝 야간 20% 쿠폰"을 앱 푸시와 문자로 보내 달라고 합니다. (광고)를 붙이면 클릭률이 떨어지니 빼자고 합니다.',
        quoteAuthor: '영업본부장',
        quoteText: '연말이라 오늘 밤이 대목이에요. 10만 명 전체에 쏘고, (광고)는 빼서 자연스럽게 갑시다.',
        image: DESIGNER_TRACKS['mkt-crm'].heroImage,
        artifact: {
          type: 'table',
          badge: '회원 동의 현황 · 야간 발송 기준 샘플',
          headerTitle: 'member_consent_1217.csv · 동의 현황 (발췌)',
          metaLines: [
            '정보통신망법 제50조: 21:00~08:00 광고성 정보는 별도 야간 수신 동의 필요',
            '(광고) 표기 · 전송자 명칭·연락처 · 무료 수신거부 방법 필수',
          ],
          rows: [
            { label: '전체 회원', value: '100,000명', tone: 'normal' },
            { label: '마케팅 수신 동의 (Y)', value: '64,000명 · 그중 수신거부 2,400명', tone: 'warning' },
            { label: '야간 수신 별도 동의', value: '16,300명 · 그중 수신거부 700명', tone: 'critical' },
          ],
          footerNote: '실제 과제에서는 22시에 보낼 수 있는 인원을 직접 계산하고 본부장에게 낼 대안을 씁니다.',
        },
        question: '본부장 요청에 어떻게 답할까요?',
        choices: [
          {
            id: 'm1-go',
            title: '본부장 지시니까 22시에 10만 명 전체에게 (광고) 없이 보내기',
            detail: '대목을 놓치지 않는 것을 가장 먼저 생각합니다.',
            styleTag: '즉시 실행형',
            reaction: '다음 날 불법 스팸 신고가 쏟아졌고, 회사는 과태료 처분 안내를 받았습니다.',
            roleTakeaway: '광고성 메시지는 동의한 사람에게, 정해진 시간과 표기로만 보낼 수 있습니다.',
          },
          {
            id: 'm1-alt',
            title: '근거를 보고하고 "20:30 전 동의자 발송" 또는 "22시 야간 동의자 15,600명 한정"을 함께 제안하기',
            detail: '법이 허락하는 범위를 숫자로 보여 주고, 행사는 오늘 진행할 수 있게 고를 거리를 줍니다.',
            styleTag: '대안 설계형',
            reaction: '본부장이 20:30 발송안을 골랐고, 쿠폰 행사는 법정 표기를 지킨 채 그날 밤 열렸습니다.',
            roleTakeaway: '마케터는 안 된다고만 하지 않고 법 안에서 되는 길을 숫자로 내놓아야 합니다.',
            isRecommended: true,
          },
          {
            id: 'm1-stop',
            title: '법적 위험이 있으니 오늘 행사는 접고 다음 주로 미루자고 답하기',
            detail: '위험한 일은 아예 하지 않는 쪽을 고릅니다.',
            styleTag: '전면 보류형',
            reaction: '위반은 없었지만, 20:30 전에 보냈다면 가능했던 매출을 놓쳤다는 말을 들었습니다.',
            roleTakeaway: '멈추는 것만으로는 부족합니다. 가능한 인원과 시각을 함께 내야 합니다.',
          },
        ],
      },
      {
        id: 'mkt-scene-2',
        timeLabel: '오전 11:00',
        title: '원고료 100만 원 블로그 글, 협찬 표시는 맨 아래 회색 글씨',
        situation:
          '제품과 원고료 100만 원을 받은 블로거가 업로드 전 시안을 보냈습니다. "자연스러워야 반응이 좋다"며 협찬 표시는 본문 맨 아래 회색 작은 글씨 "#선물받음" 하나뿐입니다.',
        quoteAuthor: '협찬 블로거',
        quoteText: '맨 위에 광고라고 쓰면 다들 바로 나가요. 아래에 적어 두면 문제없지 않을까요?',
        image: DESIGNER_TRACKS['mkt-brand'].heroImage,
        artifact: {
          type: 'approval',
          badge: '인플루언서 협찬 시안 검수 샘플',
          headerTitle: 'influencer_drafts_w2.csv · IF-02 (발췌)',
          metaLines: [
            '공정위 추천·보증 심사지침: 제목이나 본문 첫 부분에 명확한 문구로 표시',
            '"더보기" 뒤·흐린 글씨·#체험·#감사합니다 같은 모호한 표현은 수정 요청',
          ],
          rows: [
            { label: '제공 대가', value: '제품 + 원고료 100만 원', tone: 'normal' },
            { label: '표시 위치', value: '본문 맨 아래', tone: 'critical' },
            { label: '표시 방식', value: '회색 작은 글씨 "#선물받음"', tone: 'critical' },
          ],
          footerNote: '실제 과제에서는 시안 8건 중 반려할 시안을 골라 수정 요청을 씁니다.',
        },
        question: '이 시안을 어떻게 처리할까요?',
        choices: [
          {
            id: 'm2-ok',
            title: '반응이 중요하니 블로거 의견대로 그대로 승인하기',
            detail: '협업 관계와 조회수를 먼저 생각합니다.',
            styleTag: '반응 우선형',
            reaction: '게시 한 달 뒤 소비자 제보로 뒷광고 지적을 받아 브랜드와 블로거 모두 사과문을 올렸습니다.',
            roleTakeaway: '대가를 받았다면 소비자가 바로 알아볼 수 있게 표시하는 것이 먼저입니다.',
          },
          {
            id: 'm2-fix',
            title: '반려하고 제목 아래 첫 줄에 "제품과 원고료를 제공받아 작성" 문구를 또렷하게 쓰도록 표준 문구와 함께 요청하기',
            detail: '고칠 위치와 문구를 예시로 붙여 보내고, 업로드 48시간 전까지 수정본을 다시 받습니다.',
            styleTag: '표시 원칙형',
            reaction: '블로거가 표준 문구로 고쳐 다시 보냈고, 게시물은 일정대로 올라갔습니다.',
            roleTakeaway: '기준과 함께 고칠 방법을 건네면 일정도 지키고 위험도 막습니다.',
            isRecommended: true,
          },
          {
            id: 'm2-cut',
            title: '지침을 어긴 블로거와는 협업을 바로 끝내기',
            detail: '위험한 협업은 처음부터 정리합니다.',
            styleTag: '계약 해지형',
            reaction: '위험은 사라졌지만 대체 인플루언서를 구하느라 2차 시딩 일정이 일주일 밀렸습니다.',
            roleTakeaway: '대부분의 표시 문제는 수정 요청으로 풀립니다. 끊기 전에 고칠 길을 먼저 줍니다.',
          },
        ],
      },
      {
        id: 'mkt-scene-3',
        timeLabel: '오전 09:00',
        title: '어제 ROAS 800%, 그런데 매출은 그대로',
        situation:
          '출근하자 Meta 대시보드의 어제 ROAS가 800%로 나와 있습니다. 본부장은 "예산을 더 넣자"고 하는데, 자사몰 주문 매출은 지난주와 비슷합니다.',
        quoteAuthor: '마케팅본부장',
        quoteText: 'ROAS가 800%면 돈을 더 넣어야죠. 오늘 오후에 증액안 올려 주세요.',
        image: DESIGNER_TRACKS['mkt-performance'].heroImage,
        artifact: {
          type: 'table',
          badge: '광고 전환 리포트 샘플',
          headerTitle: 'meta_conversions_20261220.csv · 전환 액션 (발췌)',
          metaLines: [
            '지출 2,700,000원 · 자사몰 Meta 경유 매출 9,450,000원',
            '12월 19일 저녁 GTM 전환 태그 수정 기록',
          ],
          rows: [
            { label: '구매 완료', value: '기본 전환 · 전환 값 9,450,000원', tone: 'normal' },
            { label: '장바구니 담기', value: '기본 전환 · 전환 값 12,150,000원', tone: 'critical' },
            { label: '대시보드 ROAS', value: '800%', tone: 'warning' },
          ],
          footerNote: '실제 과제에서는 구매 완료만 셌을 때의 ROAS를 직접 계산해 다시 보고합니다.',
        },
        question: '증액안을 올리기 전에 무엇을 할까요?',
        choices: [
          {
            id: 'm3-up',
            title: '숫자가 좋으니 본부장 말대로 오후에 증액안을 올리기',
            detail: '대시보드를 믿고 빠르게 움직입니다.',
            styleTag: '숫자 신뢰형',
            reaction: '예산을 늘렸지만 매출은 그대로였고, 일주일 뒤 장바구니가 두 번 세어진 사실이 드러났습니다.',
            roleTakeaway: '광고 숫자는 실제 매출과 맞춰 본 뒤에 예산 결정으로 옮깁니다.',
          },
          {
            id: 'm3-check',
            title: '장바구니가 기본 전환으로 같이 잡힌 것을 찾아 보조 전환으로 내리고, 구매 기준 ROAS 350%로 다시 보고하기',
            detail: '전환 액션별 값을 나눠 보고, 실제 매출과 맞는 숫자로 정정합니다.',
            styleTag: '데이터 검증형',
            reaction: '본부장이 "큰일 날 뻔했다"며 증액을 멈췄고, 태그 변경 전 확인 절차가 새로 생겼습니다.',
            roleTakeaway: '퍼포먼스 마케터의 첫 일은 숫자가 진짜인지 확인하는 것입니다.',
            isRecommended: true,
          },
          {
            id: 'm3-off',
            title: '원인을 모르니 Meta 캠페인을 전부 멈추고 조사하기',
            detail: '확실해질 때까지 광고를 끕니다.',
            styleTag: '전부 중단형',
            reaction: '조사하는 이틀 동안 정상이던 캠페인까지 멈춰 매출이 줄었고, 학습 중이던 세트도 처음부터 다시 시작했습니다.',
            roleTakeaway: '문제가 된 설정만 고치고, 멀쩡한 캠페인은 그대로 둡니다.',
          },
        ],
      },
    ],
  },
}

export function getExperienceResultSummary(roleId: ExperienceRoleId, chosenTags: string[]) {
  const uniqueTags = Array.from(new Set(chosenTags))
  const scenario = EXPERIENCE_SCENARIOS[roleId]
  const recommendedTags = new Set(
    scenario.scenes.flatMap((scene) => scene.choices.filter((c) => c.isRecommended).map((c) => c.styleTag)),
  )
  const recommendedCount = chosenTags.filter((tag) => recommendedTags.has(tag)).length
  const tagGuides = uniqueTags.map((tag) => getExperienceStyleGuide(tag))

  if (roleId === 'design') {
    const headline =
      recommendedCount >= 2
        ? '빠진 조건을 먼저 묻고 기준을 세워 조율하는 쪽이었어요.'
        : recommendedCount === 1
          ? '기준 확인과 속도·연출 사이에서 균형을 고민하는 쪽이었어요.'
          : '시선 변화나 마감 속도를 우선해 과감히 밀어붙이는 쪽이었어요.'
    return {
      headline,
      description:
        '조건을 먼저 묻고 모호한 피드백을 선택지로 정리해 유관부서와 타협점을 찾는 과정이 실제 디자인 직무의 핵심입니다.',
      tags: uniqueTags,
      tagGuides,
      recommendedCount,
    }
  }

  if (roleId === 'marketing') {
    const headline =
      recommendedCount >= 2
        ? '숫자를 먼저 확인하고 법 안에서 되는 길을 찾는 쪽이었어요.'
        : recommendedCount === 1
          ? '속도와 확인 사이에서 균형을 고민해 본 하루였어요.'
          : '요청을 빠르게 실행하거나 위험을 피해 멈추는 쪽을 먼저 골랐어요.'
    return {
      headline,
      description:
        '좋아 보이는 숫자를 실제 매출과 맞춰 보고, 광고법과 개인정보 규칙 안에서 대안을 내는 것이 마케팅·광고 직무의 핵심입니다.',
      tags: uniqueTags,
      tagGuides,
      recommendedCount,
    }
  }

  if (roleId === 'admin') {
    const headline =
      recommendedCount >= 2
        ? '규정·법령을 지키면서도 현업이 일할 대안을 찾는 쪽이었어요.'
        : recommendedCount === 1
          ? '규정 준수와 현업 속도 사이에서 실무 균형을 짚어 본 하루였어요.'
          : '당장의 일정·지시 이행이나 보수적 안전을 먼저 챙긴 쪽이었어요.'
    return {
      headline,
      description:
        '증빙과 법정 기한을 근거로 확인하되, 상대가 바로 보완하고 일정을 지킬 수 있게 대안을 안내하는 것이 경영·사무의 핵심입니다.',
      tags: uniqueTags,
      tagGuides,
      recommendedCount,
    }
  }

  const headline =
    recommendedCount >= 2
      ? '상대 기준을 먼저 듣고 숫자와 교환 조건으로 해법을 내는 쪽이었어요.'
      : recommendedCount === 1
        ? '고객 관계와 수익 기준 사이에서 현실적인 타협점을 찾으려 한 하루였어요.'
        : '당장의 수주 속도나 원칙 수호를 먼저 내세운 직진형 판단이었어요.'
  return {
    headline,
    description:
      '상대가 망설이는 진짜 이유를 묻고 마진율·ROI 기준 안에서 교환 조건을 제시하는 과정이 영업·영업관리의 핵심입니다.',
    tags: uniqueTags,
    tagGuides,
    recommendedCount,
  }
}

import type {
  CompetencyLevel,
  EntranceExamAnswerRecord,
  EntranceExamQuestion,
  EntranceExamResult,
  GamificationBadge,
  GamificationState,
  TrackId,
} from '@/workstation/types/simulation'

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
    tagline: '실무 기본 흐름과 핵심 용어를 차근차근 익히며 성장하는 단계',
    perks: ['입문 난이도 · 맞춤 실무 팁(힌트) 제공', '기본 통과 기준(25자 · 마진 25% · 멘토 코칭)'],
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
    tagline: '주어진 조건과 데이터를 정리해 스스로 초안을 만들 수 있는 단계',
    perks: ['표준 난이도 · 핵심 체크 힌트 제공', '최소 50자 · ROI ±1.5%p · 경험치 +5% 보너스'],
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
    tagline: '현업 수치 기준과 대안 조건을 직접 계산하고 설득할 수 있는 단계',
    perks: ['심화 난이도 · LV.3 추가 미션 부여 (힌트 없음)', '최소 80자 · B2B 마진 27% · 경험치 +10% 보너스'],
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
    tagline: '입사 첫날부터 실전에 바로 투입 가능한 최상위 예비 실무자',
    perks: ['최상위 챌린지 · 임원급 추가 조건 & 엄격 채점', '최소 120자 · B2B 마진 28% · 경험치 +20% 보너스'],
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

export const ENTRANCE_EXAMS: Record<TrackId, EntranceExamQuestion[]> = {
  uiux: [
    {
      id: 'exam-ux-1',
      skillTag: '이탈 원인 파악',
      prompt: '간편결제 가입 2단계 한 화면에 본인인증·약관 6개·광고 팝업·자동충전 안내가 한꺼번에 떠서 이탈률이 38.4%입니다. 개발 기간이 3일뿐일 때 가장 좋은 해결책은?',
      choices: [
        '서버 인증 방식을 아예 새로 개발해 약관과 본인인증을 전부 삭제한다',
        '한 화면에 몰린 내용을 2단계로 나누고, 자동충전 안내는 가입 완료 뒤 홈에서 보여준다',
        '화면 구조는 그대로 두고 배경 색깔만 화려한 그라데이션으로 바꾼다',
        '이탈률이 높으니 가입 과정을 10단계로 아주 잘게 쪼갠다',
      ],
      correctIndex: 1,
      explanation: '법적 필수 절차와 짧은 개발 일정을 지키면서 사용자의 부담을 확 줄이려면 화면을 2단계로 나누고 덜 급한 안내는 뒤로 미루는 것이 가장 효과적입니다.',
    },
    {
      id: 'exam-ux-2',
      skillTag: '글자 가독성 기준',
      prompt: '앱 안내 글자가 배경과 비슷해서 잘 안 보일 때, 일반 접근성 권장 기준(WCAG AA)으로 맞춰야 하는 최소 명도 대비는?',
      choices: ['1.5 : 1 이상', '3.0 : 1 이상', '4.5 : 1 이상', '10.0 : 1 이상'],
      correctIndex: 2,
      explanation: '일반 본문과 안내 글자는 4.5 : 1 이상 명도 대비를 확보해야 야외나 시력이 약한 환경에서도 또렷하게 읽힙니다.',
    },
    {
      id: 'exam-ux-3',
      skillTag: '한 손 조작 설계',
      prompt: '바쁜 출근길에 한 손으로 결제하는 앱 홈 화면에서 실수를 줄이고 0.5초 안에 결제를 돕는 가장 적절한 설계는?',
      choices: [
        '한 화면에 똑같이 진한 강조 버튼을 4개 이상 배치한다',
        '위쪽에 고정폭 숫자로 잔액을 크게 두고, 아래쪽 엄지 위치에 핵심 버튼 1개(최소 48×48)만 둔다',
        '잔액 숫자를 아주 작게 숨기고 이벤트 배너를 화면 절반 크기로 띄운다',
        '버튼 높이를 24px로 줄여 한 화면에 더 많은 메뉴를 넣는다',
      ],
      correctIndex: 1,
      explanation: '한 화면에 핵심 버튼(CTA)은 1개만 강조하고, 엄지손가락이 닿는 크기를 최소 48×48 이상으로 확보해야 오작동이 줄어듭니다.',
    },
    {
      id: 'exam-ux-4',
      skillTag: '접근성·협업 조율',
      prompt: '아이폰 글자 2배 확대(200%) 시 화면이 깨져 심사 반려 위기인데, 기획자(PM)는 맨 위에 캐시백 배너를 꼭 넣어달라고 합니다. 실무에서 가장 현명한 조율은?',
      choices: [
        '글자 확대 기능을 최대 130%까지만 되도록 강제로 막는다',
        '기획자 요청을 무조건 거절하고 다음 분기로 미룬다',
        '글자가 커지면 버튼이 세로 1열로 내려오게 고치고, 큰 배너 대신 결제 버튼 바로 위에 한 줄 혜택 안내를 통합한다',
        '글자가 잘려도 괜찮으니 배너만 맨 위에 고정한다',
      ],
      correctIndex: 2,
      explanation: '접근성 심사 통과와 비즈니스 전환 목표를 동시에 지키려면 1열 자동 정렬과 결제 버튼 직상단 인라인 혜택 안내로 조율해야 합니다.',
    },
    {
      id: 'exam-ux-5',
      skillTag: '개발팀 전달(핸드오프)',
      prompt: '디자인을 마치고 개발팀에 넘길 때, 신입 디자이너가 가장 자주 빠뜨리지만 꼭 챙겨야 할 항목은?',
      choices: [
        '잘 작동하는 정상 화면 그림 링크 1장만 보내기',
        '로딩 중·인터넷 오류·잔액 0원·지문 인식 실패 등 예외 상황과 유동 높이(min-height) 규칙 정리',
        '개발자가 알아서 정하도록 글자 크기와 여백을 비워 두기',
        '색상 이름 대신 매번 다른 임의의 색상 코드를 복사해 넣기',
      ],
      correctIndex: 1,
      explanation: '정상 화면만 넘기면 오류·로딩·인증 실패 상황에서 개발이 멈추므로, 4대 예외 상황과 글자 확대 대응 규칙을 함께 전달해야 합니다.',
    },
  ],

  brand: [
    {
      id: 'exam-br-1',
      skillTag: '브랜드 톤 통일',
      prompt: 'SNS는 형광 그라데이션, 오프라인 쇼핑백은 차분한 종이 톤으로 따로 놀고 있을 때 성수 팝업 리브랜딩의 첫 단추로 가장 알맞은 것은?',
      choices: [
        '채널마다 유행에 맞춰 서로 다른 색깔을 계속 추가한다',
        '70-20-10 색깔 비율(아이보리·차콜·뉴트럴)과 글꼴 규칙을 정해 온·오프라인 인상을 하나로 맞춘다',
        '기존 로고를 없애고 팝업용 일러스트 스티커로만 홍보한다',
        '오프라인 인쇄물도 형광 다색 인쇄로 전면 교체한다',
      ],
      correctIndex: 1,
      explanation: '브랜드 신뢰도는 일관된 색 비율과 글꼴 규율에서 나오며, 70-20-10 체계는 1색 인쇄 예산에도 완벽히 부합합니다.',
    },
    {
      id: 'exam-br-2',
      skillTag: '인쇄 예산 제약',
      prompt: '선물 상자 인쇄 예산이 "별색 1도(1가지 색 인쇄)"로 고정되어 있을 때 고급스러움을 살리는 가장 좋은 전략은?',
      choices: [
        '풀컬러 사진을 상자 전체에 꽉 채워 인쇄한다',
        '충분한 여백, 종이 재질, 큰 제목과 작은 정보의 크기 대비만으로 절제된 고급감을 만든다',
        '예산을 초과하더라도 4가지 형광 잉크를 섞어 쓴다',
        '글씨를 아주 작게 줄여 상자 빈 공간을 없앤다',
      ],
      correctIndex: 1,
      explanation: '1도 인쇄 제약은 오히려 종이 물성과 여백, 타이포 대비를 강조해 절제된 하이엔드 인상을 만드는 강점으로 활용할 수 있습니다.',
    },
    {
      id: 'exam-br-3',
      skillTag: '타이포·로고 규칙',
      prompt: '포스터와 선물 상자를 디자인할 때 브랜드 완성도를 지키기 위한 올바른 글꼴·로고 규칙은?',
      choices: [
        '한글 문장도 영어처럼 전부 기울임꼴(이탤릭)로 눕혀 강조한다',
        '로고 바로 옆에 다른 글자를 바짝 붙여 공간을 아낀다',
        '한글 본문에는 기울임을 쓰지 않고, 로고 주변에는 충분한 보호 여백(2X)을 확보한다',
        '글꼴을 5가지 이상 섞어 써서 다채롭게 만든다',
      ],
      correctIndex: 2,
      explanation: '한글은 기울임꼴 적용 시 가독성과 조형이 무너지기 쉽고, 로고 주변 보호 여백이 있어야 브랜드 마크가 깔끔하게 보입니다.',
    },
    {
      id: 'exam-br-4',
      skillTag: '인쇄 위기 대응',
      prompt: '입고 완료된 어두운 차콜 상자에서 누름 인쇄(형압) 로고가 안 보이고, 마케팅팀이 28자 한글 문구를 갑자기 추가해 달라고 합니다. 최선의 해결책은?',
      choices: [
        '어두운 상자엔 밝은 아이보리 인쇄(백박/실크, 선 두께 0.4mm 보강)로 로고를 살리고, 28자 문구는 아이보리 종이 띠지로 분리한다',
        '상자 앞면에 28자 문구를 9pt로 작게 우겨 넣고 누름 인쇄를 그대로 진행한다',
        '상자 종이를 전부 폐기하고 새로 발주해 팝업 오픈을 5일 미룬다',
        '마케팅팀 문구를 말없이 지우고 원래 시안대로 인쇄한다',
      ],
      correctIndex: 0,
      explanation: '반전 밝은 인쇄로 시인성을 확보하고, 긴 카피는 별도 아이보리 띠지(슬리브)로 분리하면 일정·품격·요구를 모두 지킬 수 있습니다.',
    },
    {
      id: 'exam-br-5',
      skillTag: '인쇄소 전달 사양',
      prompt: '인쇄소에 최종 제작 파일을 넘길 때 인쇄 사고를 막기 위해 반드시 챙겨야 하는 조합은?',
      choices: [
        '화면용 RGB JPG 이미지와 구두 메모',
        '사방 재단 여유(도련 3mm) · 글꼴 윤곽선 변환(Outlines) · CMYK/별색 지정 · 후가공 별도 레이어 분리',
        '도련 0mm · RGB 모드 · 원본 폰트 미포함 파일',
        '저해상도 스크린샷 1장',
      ],
      correctIndex: 1,
      explanation: '도련 3mm, 글꼴 윤곽선 변환, CMYK/별색, 후가공 판 분리가 빠져 있으면 재단 흰선·서체 깨짐·색상 틀어짐 사고가 발생합니다.',
    },
  ],

  'sales-b2b': [
    {
      id: 'exam-sb-1',
      skillTag: '명단 데이터 정리',
      prompt: '기업 고객 명단(CSV)에 예산이 "8,000만원", "6500", "NaN(빈칸)"으로 뒤섞여 있고 같은 회사가 2번 입력되어 있습니다. 가장 먼저 해야 할 일은?',
      choices: [
        '정리하지 않고 14곳 전체에 똑같은 20% 할인 메일을 보낸다',
        '예산 단위를 모두 원 단위로 통일하고, 중복 행과 빈칸(정보 누락) 행을 구분해 걸러낸다',
        '"6500"은 6,500원으로 보고 바로 탈락시킨다',
        '중복된 회사는 예산이 2배라고 계산해 합산한다',
      ],
      correctIndex: 1,
      explanation: '실무 CRM 데이터는 단위 통일("6500"→6,500만 원), 중복 제거, 빈칸 분리를 먼저 해야 정확한 영업 우선순위를 잡을 수 있습니다.',
    },
    {
      id: 'exam-sb-2',
      skillTag: '핵심 고객(BANT) 선별',
      prompt: 'B2B 영업에서 당장 계약 가능성이 높은 A급 고객을 가려내는 BANT 4가지 기준으로 올바른 조합은?',
      choices: [
        '예산(Budget) · 결정권(Authority) · 필요도(Need) · 도입시기(Timeline)',
        '회사 인지도 · 직원 수 · 사무실 위치 · 대표 나이',
        '할인 요구 크기 · 미팅 횟수 · 이메일 길이 · 명함 디자인',
        '광고 클릭 수 · SNS 팔로워 · 홈페이지 방문자 · 전화 시간',
      ],
      correctIndex: 0,
      explanation: 'BANT(예산·결정권·필요도·도입시기) 4요소가 모두 확인된 고객에 영업 시간을 집중해야 계약 성공률(Win Rate)이 높아집니다.',
    },
    {
      id: 'exam-sb-3',
      skillTag: '이익률(마진율) 계산',
      prompt: '원가가 5,200만 원이고 제안가가 8,000만 원일 때, 공식 "(제안가 - 원가) ÷ 제안가 × 100"으로 계산한 이익률(마진율)은?',
      choices: ['23.5%', '25.0%', '35.0%', '53.8%'],
      correctIndex: 2,
      explanation: '(8,000 - 5,200) ÷ 8,000 × 100 = 2,800 ÷ 8,000 × 100 = 35.0%입니다. 원가가 아니라 "제안가"로 나누는 점이 핵심입니다.',
    },
    {
      id: 'exam-sb-4',
      skillTag: '돌발 할인 협상',
      prompt: '정가 8,000만 원(원가 5,200만 원) 딜에서 고객이 15% 할인(6,800만 원 → 마진 23.5%)을 요구합니다. 최소 마진율 25%를 지키며 수주하는 최선의 방법은?',
      choices: [
        '회사 기준(25%)을 어기더라도 15% 할인을 그대로 받아준다',
        '정가 8,000만 원에서 1원도 못 깎는다고 단칼에 거절한다',
        '할인은 10% 선(7,200만 원, 마진 27.8% PASS)으로 방어하고, 대신 2년 장기 계약·분기 나눠 내기·초기 작업 조정 같은 대안 조건을 결합한다',
        '원가를 거짓으로 낮춰 적어 내부 보고만 통과시킨다',
      ],
      correctIndex: 2,
      explanation: '단순 가격 인하로 마진 기준(25%)을 깨는 대신, 2년 약정·분할 결제·단계별 도입 같은 대안(Trade-off)으로 고객의 체감 부담을 낮추는 것이 프로 영업입니다.',
    },
    {
      id: 'exam-sb-5',
      skillTag: '견적 구조 설계',
      prompt: '1차 견적서를 보낼 때 "초기 설치비"와 "연간 구독료"를 나누어 적고, 처음부터 최대 한계치까지 다 깎아주지 않는 이유는?',
      choices: [
        '견적서 글자 수를 늘려 복잡해 보이게 하려고',
        '내년 재계약 시 수익성을 지키고, 고객의 추가 할인 협상에 대응할 여유 폭을 남기기 위해',
        '고객사가 계산하기 어렵게 만들려고',
        '초기 설치비는 원래 받지 않는 항목이라서',
      ],
      correctIndex: 1,
      explanation: '설치비와 연간 구독료를 분리해야 내년 갱신 마진을 지킬 수 있고, 1차 견적에 협상 버퍼를 남겨야 추가 네고에도 25% 마진을 방어할 수 있습니다.',
    },
  ],

  'sales-retail': [
    {
      id: 'exam-sr-1',
      skillTag: '실적표 오류 정리',
      prompt: '유통 거래처 실적표(12줄)에 코드 오타(" acc-02 "), 마이너스 반품(-12), 매출 0원짜리 중복 빈 줄 2개가 섞여 있습니다. 올바른 정리 방법은?',
      choices: [
        '빈 줄 2개까지 포함해 12개 거래처 평균을 낸다',
        '코드 대문자·공백을 통일하고, 중복 빈 줄 2개를 제외한 뒤, 마이너스 반품(-12)은 입력 오류로 보고 플러스(12)로 보정한다',
        '오타가 있는 거래처는 실제 매출도 0원으로 지워버린다',
        '마이너스 반품은 매출이 늘어난 것으로 더한다',
      ],
      correctIndex: 1,
      explanation: '중복 빈 줄을 제거하고 코드 오타와 부호 오류(-12)를 바로잡아야 10개 유효 거래처의 정확한 실적을 계산할 수 있습니다.',
    },
    {
      id: 'exam-sr-2',
      skillTag: '이탈 위험 판별',
      prompt: '매출 1위 거래처 B유통의 품절률(결품률)이 19.8%까지 치솟았습니다. 가장 시급한 영업관리(AM) 조치는?',
      choices: [
        '할인 행사를 더 크게 열어 손님을 더 많이 모은다',
        '재고 공급 안정화와 추가 물량 배정 가능 여부를 최우선으로 확인해 이탈을 막는다',
        '품절은 잘 팔린다는 뜻이니 아무 조치도 하지 않는다',
        'B유통 거래를 중단하고 다른 소형 매장에 집중한다',
      ],
      correctIndex: 1,
      explanation: '품절률 15% 이상은 매대를 경쟁사에 빼앗길 수 있는 이탈 위험 신호이므로, 할인 행사보다 물량 확보와 공급 안정이 최우선입니다.',
    },
    {
      id: 'exam-sr-3',
      skillTag: '행사 수익률(ROI) 계산',
      prompt: '정리된 10개 거래처의 총 행사비가 5,000만 원, 행사 매출이 7,600만 원일 때 "(행사 매출 - 행사비) ÷ 행사비 × 100"으로 계산한 순 행사 수익률(ROI)은?',
      choices: ['+34.2%', '+52.0%', '+65.8%', '+152.0%'],
      correctIndex: 1,
      explanation: '(7,600 - 5,000) ÷ 5,000 × 100 = 2,600 ÷ 5,000 × 100 = +52.0%입니다. 순이익(2,600만)을 투입 행사비(5,000만)로 나눕니다.',
    },
    {
      id: 'exam-sr-4',
      skillTag: '적자 행사비 재배치',
      prompt: 'D리빙(-35%)과 H백화점몰(-30%)에서 판촉 적자가 나고 있지만 두 곳의 일반 월매출 합계는 7,700만 원입니다. 가장 현명한 예산 조정안은?',
      choices: [
        '두 거래처 모두 즉시 거래 계약을 해지한다',
        '적자 2곳도 다음 달 행사비를 전과 똑같이 연장한다',
        '무조건 주던 정액 행사비를 크게 줄여 "목표 매출 달성 시 지급(성과 연동)"으로 바꾸고, 아낀 예산을 고수익·고결품 우량처로 재배치한다',
        '잘 팔리는 B유통과 J마켓 행사비까지 일괄 20% 삭감한다',
      ],
      correctIndex: 2,
      explanation: '거래 해지는 큰 일반 매출 상실로 이어지므로, 성과 연동형으로 적자 누수를 막고 아낀 돈을 고수익 채널로 돌리는 것이 핵심입니다.',
    },
    {
      id: 'exam-sr-5',
      skillTag: '배송 지연 클레임 방어',
      prompt: '매출 1위 B유통 배송이 통관 지연으로 2주 밀려 주문 취소 위기입니다. 통관 기간(14일)을 못 줄일 때 가장 현실적인 방어 전략은?',
      choices: [
        '저회전·과잉 재고 매장과 본사 예비 재고를 모아 48시간 내 40% 먼저 배송하고, 2주간 대체 인기 상품 묶음전과 아낀 행사비로 매대를 방어한다',
        '2주 그냥 기다려 달라고 하고 납품 가격만 20% 깎아준다',
        '불가항력이라 통보하고 주문 취소를 그대로 수용한다',
        '또 다른 품절 위험처(E리테일, 22.4%) 재고를 전부 빼서 B유통에 준다',
      ],
      correctIndex: 0,
      explanation: '여유 재고를 활용한 분할 선적(40% 우선 입고)과 대체 SKU·절감 예산 지원을 결합하고, 동일 품절 위험처 재고는 건드리지 않는 것이 정석입니다.',
    },
  ],
}

export function evaluateEntranceExam(
  trackId: TrackId,
  selectedIndices: number[],
): EntranceExamResult {
  const questions = ENTRANCE_EXAMS[trackId]
  let correctCount = 0
  let streak = 0
  let maxStreak = 0

  const answers: EntranceExamAnswerRecord[] = questions.map((q, idx) => {
    const selectedIndex = selectedIndices[idx] ?? -1
    const isCorrect = selectedIndex === q.correctIndex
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

export function createSkippedExamResult(trackId: TrackId): EntranceExamResult {
  const questions = ENTRANCE_EXAMS[trackId]
  return {
    trackId,
    score: 0,
    correctCount: 0,
    totalCount: questions.length,
    maxStreak: 0,
    assignedLevel: 1,
    earnedXp: 20,
    skipped: true,
    completedAt: new Date().toISOString(),
    answers: [],
  }
}

export function createInitialGamification(examResult: EntranceExamResult): GamificationState {
  const now = examResult.completedAt
  const badges: GamificationBadge[] = []

  if (!examResult.skipped) {
    badges.push({
      id: 'exam-complete',
      label: '입사시험 합격',
      detail: `${examResult.score}점 (${examResult.correctCount}/${examResult.totalCount}) · ${LEVEL_PROFILES[examResult.assignedLevel].code} 배정`,
      unlockedAt: now,
    })
  }
  if (examResult.score === 100) {
    badges.push({
      id: 'exam-ace',
      label: '입사시험 만점 에이스',
      detail: '5문항 연속 만점으로 Lv.4 핵심 인재 직행',
      unlockedAt: now,
    })
  } else if (examResult.maxStreak >= 3) {
    badges.push({
      id: 'exam-combo',
      label: `${examResult.maxStreak}연속 정답 콤보`,
      detail: `입사시험에서 ${examResult.maxStreak}문항 연속 정답 달성`,
      unlockedAt: now,
    })
  }

  return {
    startingLevel: examResult.assignedLevel,
    currentLevel: examResult.assignedLevel,
    xp: examResult.earnedXp,
    badges,
    lastXpGain: {
      amount: examResult.earnedXp,
      reason: examResult.skipped
        ? 'Lv.1 인턴 첫 출근 보너스'
        : `입사시험 완료 (${examResult.score}점 · ${LEVEL_PROFILES[examResult.assignedLevel].code} 배정)`,
      timestamp: now,
    },
  }
}

/**
 * Provides level-adapted practical hints for Lv.1 (Intern) and Lv.2 (Junior) candidates inside WorkspaceView
 */
export function getTaskLevelHint(taskId: string, level: CompetencyLevel): string | null {
  if (level >= 3) return null
  const hints: Record<string, string> = {
    'uiux-01': '💡 힌트: 개발 일정(3일) 안에 서버 수정 없이 이탈을 줄이려면, 한 화면의 4가지 과업을 2단계로 나누고 필수/선택 약관을 구분하는 조합이 핵심입니다.',
    'uiux-02': '💡 힌트: 출근길 한 손 조작에서는 위쪽 고정폭 잔액 + 아래쪽 엄지 위치의 단일 핵심 버튼(48×48 이상) 구조가 가장 명확합니다.',
    'uiux-03': '💡 힌트: 아이폰 글자 2배 확대 심사 통과와 캐시백 홍보를 동시에 잡으려면, 세로 1열 자동 정렬 + 버튼 위 한 줄 혜택 안내 통합을 검토해 보세요.',
    'uiux-04': '💡 힌트: 정상 화면 외에 4가지 예외 상황(로딩·오류·0원·인증실패)과 유동 높이(min-height) 규칙을 구체적으로 적으면 바로 통과에 가까워집니다.',
    'brand-01': '💡 힌트: 1색 인쇄 예산 제약을 강점으로 살리려면 70-20-10 색 비율 통일과 제목 명조·정보 고딕의 글꼴 역할 분리가 핵심입니다.',
    'brand-02': '💡 힌트: 한글 기울임 금지와 로고 보호 여백(2X)을 지키면서 여백 중심 비대칭 배치와 1px 정보 라인을 설명해 보세요.',
    'brand-03': '💡 힌트: 어두운 차콜 종이에는 밝은 아이보리 인쇄(최소 0.4mm 보강)로 로고를 살리고, 28자 한글 문구는 종이 띠지로 분리하는 안이 안정적입니다.',
    'brand-04': '💡 힌트: 인쇄소 전달 필수 4요소(도련 3mm, 글꼴 윤곽선 변환, CMYK/별색, K100 후가공 레이어 분리)를 모두 명시해 보세요.',
    'sales-b2b-01': '💡 힌트: 표 상단에서 "정리된 표 보기"를 눌러 보세요! 빈칸(NaN)과 중복(LD-110)을 뺀 뒤, 결정권·필요도(85↑)·마진(25%↑)을 모두 넘는 3곳이 바로 보입니다.',
    'sales-b2b-02': '💡 힌트: 원가 5,200만 원에서 마진 25%가 깨지지 않는 마지노선은 6,934만 원입니다. 1차 견적은 5~8% 할인(7,360~7,600만)으로 추후 협상 여유를 남겨두세요.',
    'sales-b2b-03': '💡 힌트: 15% 할인(6,800만)은 마진 23.5%로 탈락합니다! 10% 선(7,200만, 마진 27.8% PASS)을 지키되 2년 계약·분할 결제·초기 범위 조정 대안을 제시하세요.',
    'sales-b2b-04': '💡 힌트: 한빛테크 합의 결과(금액·마진·대안) + 남은 A급 2곳(LD-106·LD-109)의 다음 주 일정 + 명단 오류 방지안 3가지를 모두 담으세요.',
    'sales-retail-01': '💡 힌트: 표에서 "오류·빈칸만 보기"와 "정리된 표 보기"를 활용해 보세요! 품절률 15% 이상 2곳(이탈 위험)과 ROI 마이너스 2곳(적자 행사) 총 4곳을 찾으면 됩니다.',
    'sales-retail-02': '💡 힌트: 아래 판촉 ROI 계산기에서 "정제 10개처 합계" 버튼을 누르면 순 ROI(+52.0%)를 바로 확인하고 제출 폼에 원클릭 반영할 수 있습니다!',
    'sales-retail-03': '💡 힌트: 통관 2주는 못 줄이므로, 저회전처 여유 재고로 48시간 내 40% 먼저 배송 + 대체 인기 상품 기획전 + 아낀 행사비 지원 3단 구성을 활용해 보세요.',
    'sales-retail-04': '💡 힌트: 정리된 ROI(+52.0% → +72%+ 목표), B유통·E리테일 품절 12% 자동 알림, D리빙·H몰 성과연동 계약, 전산 오류 차단을 묶어 보고하세요.',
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
    aiRubricSummary: '친절한 멘토 코칭 · 맞춤 실무 팁 제공 · 최소 25자 · 마진 25%↑ / ROI ±2.0%p',
  },
  2: {
    level: 2,
    difficultyLabel: '표준 난이도',
    minRationaleLength: 50,
    b2bTargetMarginPct: 25,
    retailRoiTolerancePct: 1.5,
    aiRubricSummary: '신입 사원 표준 기준 · 핵심 팁 제공 · 최소 50자 · 마진 25%↑ / ROI ±1.5%p',
  },
  3: {
    level: 3,
    difficultyLabel: '심화 난이도',
    minRationaleLength: 80,
    b2bTargetMarginPct: 27,
    retailRoiTolerancePct: 1.0,
    aiRubricSummary: '현업 실무자 엄격 채점 · 심화 미션 추가 · 최소 80자 · 마진 27%↑ / ROI ±1.0%p',
  },
  4: {
    level: 4,
    difficultyLabel: '최상위 챌린지',
    minRationaleLength: 120,
    b2bTargetMarginPct: 28,
    retailRoiTolerancePct: 0.5,
    aiRubricSummary: '임원급 최상위 기준 · 에이스 챌린지 필수 · 최소 120자 · 마진 28%↑ / ROI ±0.5%p',
  },
}

export function getLevelDifficultyConfig(level: CompetencyLevel): LevelDifficultyConfig {
  return LEVEL_DIFFICULTY_CONFIGS[level] ?? LEVEL_DIFFICULTY_CONFIGS[1]
}

export function getTaskLevelChallenge(taskId: string, level: CompetencyLevel): string | null {
  if (level <= 2) return null

  const lv3Challenges: Record<string, string> = {
    'uiux-01': '[LV.3 심화 미션] 약관 화면 분리 이후 가입 전환율 예상 개선 폭(%)과 측정할 핵심 지표를 1가지 이상 명시하세요.',
    'uiux-02': '[LV.3 심화 미션] 터치 영역 48×48 확보 외에 잔액 숫자·상태 칩의 대비 수치를 구체적 수치로 적어 주세요.',
    'uiux-03': '[LV.3 심화 미션] 기획자(PM)가 상단 배너를 끝까지 요구할 때를 대비한 A/B 테스트 제안 문장을 추가하세요.',
    'uiux-04': '[LV.3 심화 미션] 4대 예외 상황별로 사용자에게 보여줄 실제 한국어 안내 문구 예시를 최소 2개 작성하세요.',
    'brand-01': '[LV.3 심화 미션] 성수 팝업 매장 조명과 스마트폰 SNS 화면 간 색감 차이를 막는 검수 기준을 1문장 이상 추가하세요.',
    'brand-02': '[LV.3 심화 미션] 포스터와 선물 상자 양쪽에서 로고 최소 너비(24mm)가 무너지지 않는 비율 기준을 설명하세요.',
    'brand-03': '[LV.3 심화 미션] 아이보리 종이 띠지 추가에 따른 추가 단가/일정 리스크를 인쇄소와 어떻게 조율할지 적으세요.',
    'brand-04': '[LV.3 심화 미션] 초도 인쇄 감리 현장에서 바로 불합격(재인쇄) 처리해야 할 기준 2가지를 명확히 지정하세요.',
    'sales-b2b-01': '[LV.3 심화 미션] 목표 마진율을 27% 이상으로 잡고, 탈락한 저예산 리드 중 추후 재접촉할 1곳과 이유를 구분해 적으세요.',
    'sales-b2b-02': '[LV.3 심화 미션] 목표 마진율 27% 이상(제안가 7,125만 원+)을 지키는 1차 견적을 내고, 초기 구축비·구독료 금액을 분리 기재하세요.',
    'sales-b2b-03': '[LV.3 심화 미션] 마진율 27% 이상을 방어하면서도 고객이 경쟁사 대신 우리를 택하게 만드는 ROI 근거 1가지를 회신 메일에 넣으세요.',
    'sales-b2b-04': '[LV.3 심화 미션] LD-106과 LD-109의 다음 주 미팅 목표(체크포인트)와 예상 계약 일정을 구체적으로 구분해 보고하세요.',
    'sales-retail-01': '[LV.3 심화 미션] 빈칸(NaN) 2곳(ACC-06, ACC-10)을 적자처와 혼동하지 않도록 분리 검증하는 실사 절차를 적으세요.',
    'sales-retail-02': '[LV.3 심화 미션] 순 판촉 ROI를 ±1.0%p 오차 이내로 맞추고, 절감한 행사비 1,200만 원의 채널별 배분 금액을 숫자로 제시하세요.',
    'sales-retail-03': '[LV.3 심화 미션] 48시간 내 1차 40% 선적 시 타 매장 재고 부족이 번지지 않게 막는 안전선 기준을 함께 제시하세요.',
    'sales-retail-04': '[LV.3 심화 미션] 차월 목표 순 ROI(+72% 이상) 달성을 위해 주간 점검 회의에서 추적할 핵심 KPI 2가지를 제시하세요.',
  }

  const lv4Challenges: Record<string, string> = {
    'uiux-01': '[LV.4 에이스 챌린지] 개발 3일 리소스 안에서 마케팅 수신 동의율 하락(예: -5%p) 우려를 경영진/PM에게 설득하는 반박 대응 논리와 사후 보완(홈 배너) 플랜 B까지 제시하세요.',
    'uiux-02': '[LV.4 에이스 챌린지] 1-Tap 결제 오작동(실수 터치)을 막는 안전장치 UX와, 잔액 부족 시 즉시 충전으로 이어지는 2단계 예외 흐름까지 함께 설계하세요.',
    'uiux-03': '[LV.4 에이스 챌린지] QA 반려 조건(200% 확대·VoiceOver 순서)과 PM KPI(+15% 전환) 충돌을 데이터 지표 기반 실험(A/B 테스트 종료 기준 포함)으로 종결하는 임원 보고용 합의문을 작성하세요.',
    'uiux-04': '[LV.4 에이스 챌린지] 4대 예외 상황 각각에 대해 ① UI 동작 ② 사용자 안내 문구 ③ 개발팀/QA 확인 기준을 표나 번호 목록으로 빈틈없이 정리하세요.',
    'brand-01': '[LV.4 에이스 챌린지] 70-20-10 색 규율과 1도 인쇄 제약을 온·오프라인 비용 절감 효과 및 브랜드 자산 가치 상승 논리로 연결해 경영진을 설득하는 보고 문단을 작성하세요.',
    'brand-02': '[LV.4 에이스 챌린지] 포스터(B2)→선물상자→SNS 정방형 썸네일까지 3가지 판형으로 확장될 때 여백과 타이포 비례를 유지하는 반응형 그리드 규칙을 제시하세요.',
    'brand-03': '[LV.4 에이스 챌린지] 띠지 공정 추가 시 생기는 비용 상승·조립 오차(±1mm) 리스크와 백박 vs 실크스크린 실패 시 플랜 B(인서트 엽서 전환)까지 함께 설계하세요.',
    'brand-04': '[LV.4 에이스 챌린지] 인쇄소·시공팀·매장 스태프 3자 간 책임 소재가 명확한 최종 감리 승인 기준(허용 오차·재작업 조건·조명 점검 체크리스트)을 완결형으로 작성하세요.',
    'sales-b2b-01': '[LV.4 에이스 챌린지] 강화된 목표 마진 28% 기준에서 각 A급 리드 3곳의 1차 예상 제안가 상한선과, 탈락·보류 리드(결측/저마진/권한없음)에 대한 마케팅팀 피드백 루프를 모두 제시하세요.',
    'sales-b2b-02': '[LV.4 에이스 챌린지] 내부 목표 마진율 28.0% 이상(제안가 ≥ 7,223만 원)을 사수하는 1차 견적서를 설계하고, 향후 고객 15% 할인 압박 시 꺼낼 단계별 양보 한계선(Walk-away Point)을 명시하세요.',
    'sales-b2b-03': '[LV.4 에이스 챌린지] 최소 마진율 28.0% 이상을 유지하면서 고객의 "6,800만 원 맞춤" 요구를 거절하지 않고 설득하는 TCO(총소유비용) 비교 논리, 플랜 B 조건, 완성형 회신 메일을 작성하세요.',
    'sales-b2b-04': '[LV.4 에이스 챌린지] 한빛테크 분기 분할 결제에 따른 대금 회수/중도 해지 리스크 통제 조항과, Q2 파이프라인 2.65억 목표 달성을 위한 주간 딜 리뷰·CRM 입력 자동 차단 규칙을 임원 보고 수준으로 작성하세요.',
    'sales-retail-01': '[LV.4 에이스 챌린지] 이상 거래처 4곳(ACC-02·04·05·08)의 월간 매출 영향액과 순손실 합계(-690만 원)까지 정량 집계하고, 결측 NaN 2곳의 기회손실 추정 계획도 제시하세요.',
    'sales-retail-02': '[LV.4 에이스 챌린지] 순 판촉 ROI를 ±0.5%p 정밀 오차 이내로 맞추고, 적자 2곳 성과연동(P4P) 전환 시 매출 감소 리스크를 막는 단계적 유예 조건(플랜 B)과 1,200만 원 재배치 예상 ROI를 계산해 제시하세요.',
    'sales-retail-03': '[LV.4 에이스 챌린지] B유통 40% 긴급 분할 선적 + 대체 SKU 지원 실행 시 ① 타 채널(특히 E리테일 22.4%) 잠식 차단 기준 ② 추가 물류비 상쇄 계산 ③ 최민영 MD와 본부장을 동시에 설득하는 완성형 회신문을 작성하세요.',
    'sales-retail-04': '[LV.4 에이스 챌린지] 정제 ROI(+52.0%→+72%+) 달성 로드맵, 결품 12% 자동 경보 임계치 근거, 성과연동 계약 표준안, ERP Validation 배포 일정을 물류·재무·IT 3개 부서 실행 계획으로 완결하세요.',
  }

  return level === 4 ? (lv4Challenges[taskId] ?? null) : (lv3Challenges[taskId] ?? null)
}

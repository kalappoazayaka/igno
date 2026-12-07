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
      skillTag: 'Gate 1 브리프 역질문',
      prompt: 'PM이 넘긴 SOLV Pay 2.4 개선 요청서에 "최소 지원 기기 폭, 필수 법적 문구 길이, 백엔드 수정 가능 범위" 3가지가 빠져 있습니다. 실무에서 가장 먼저 할 일은?',
      choices: [
        '누락된 조건을 짐작해 곧바로 고해상도 컬러 시안부터 완성해 공유한다',
        '결론과 답변 마감 시각을 먼저 밝히는 BLUF Q&A로 3가지 조건을 역질문해 Gate 1을 확정한다',
        '디자인 시스템 토큰을 새로 전부 다시 설계한 뒤 와이어프레임을 시작한다',
        '기획자가 시킬 때까지 기다리지 않고 임의로 약관과 법적 문구 절반을 삭제한다',
      ],
      correctIndex: 1,
      explanation: '현업 요청서는 정보가 불완전한 경우가 많습니다. 착수 전 누락 조건 2~3가지를 BLUF 방식으로 역질문해 Gate 1을 확정해야 후반 재작업을 막을 수 있습니다.',
    },
    {
      id: 'exam-ux-2',
      skillTag: '리서치·접근성 기준',
      prompt: 'Stage 02 경쟁사 리서치와 가독성 점검을 진행할 때 올바른 기준 조합은?',
      choices: [
        '마음에 드는 핀터레스트 화면 10장만 링크로 모으고 명도 대비는 2.0:1로 맞춘다',
        '화려한 3D 카드 배경 위주로 참고하고 본문 대비는 3.0:1 이상만 확인한다',
        '레퍼런스마다 [차용할 요소]와 [배제할 요소] 1줄 근거를 남기고 본문 대비 4.5:1 이상을 지킨다',
        '경쟁사 UI를 그대로 복제한 뒤 한글 안내 문구만 영어로 짧게 줄여 대체한다',
      ],
      correctIndex: 2,
      explanation: '무드보드와 리서치에는 반드시 "무엇을 차용하고 왜 배제하는지" 타깃·서비스 기준 근거가 붙어야 하며, 본문 대비는 WCAG AA 4.5:1 이상이어야 합니다.',
    },
    {
      id: 'exam-ux-3',
      skillTag: 'Lo-Fi·A/B 추천 근거',
      prompt: 'Stage 03·04에서 Lo-Fi 구조 합의(Gate 2) 후 디자인 시안을 팀에 공유할 때 가장 설득력 있는 방식은?',
      choices: [
        '안전안(A안)과 도전안(B안) 2종을 만들고, 디자이너 추천안·3줄 근거·2줄 한글 테스트 결과를 함께 올린다',
        '"마음에 드는 걸 골라주세요"라며 추천 의견과 피드백 마감 시각 없이 1안만 올린다',
        '짧은 1줄 더미 텍스트("결제 완료")만 넣어 여백을 최대한 넓어 보이게 제출한다',
        '기존 디자인 시스템 버튼을 버리고 화면마다 새로운 그림자·색상 스타일을 만든다',
      ],
      correctIndex: 0,
      explanation: '시안 공유(Template 03) 시에는 추천안과 3줄 근거(타깃·시스템·일정), 피드백 마감 시각, 실제 2줄 이상 한글 카피 검증이 함께 제시되어야 결정이 빨라집니다.',
    },
    {
      id: 'exam-ux-4',
      skillTag: '돌발 충돌 중재·예외 방어',
      prompt: 'Stage 05 크리틱에서 PM은 "진입 팝업+필터 3종"을 요구하고, 프론트 개발자는 "로딩 지연+2일 공수상 필터 1개만 가능·예외 상태 4종 누락"을 알렸습니다. 최선의 대응은?',
      choices: [
        '"PM과 개발자가 먼저 합의해서 알려주세요"라며 의사결정을 그대로 미룬다',
        'PM 요구를 모두 강행하고 개발팀에게 야근과 예외 화면 생략을 요청한다',
        '갈등을 피하기 위해 PM과 개발자 요청을 모두 빼고 원래 초안 그대로 배포한다',
        '수용/절충/설득 Decision Log로 "결제 직전 인라인 혜택 바 + 우선 필터 1개 + 예외 4종" 중재안을 낸다',
      ],
      correctIndex: 3,
      explanation: '책임 회피나 한쪽 편들기 대신, 전환·로딩·공수를 동시에 지키는 제3의 대안(Decision Log)과 예외 4종(로딩·빈 화면·에러·긴 텍스트) 보완으로 Gate 3을 통과해야 합니다.',
    },
    {
      id: 'exam-ux-5',
      skillTag: '핸드오프·파일 위생',
      prompt: 'Stage 06·07 개발 핸드오프 시 "즉시 납품 반려(Reject)"를 막기 위한 올바른 Figma 관리 및 네이밍 규칙은?',
      choices: [
        '한 페이지에 레퍼런스와 시안을 모두 두고 `결제플로우_최종_진짜최종.fig`로 전달한다',
        '`01. Ready for Dev`에 확정본만 두고 탈락 시안은 `04. Archive`로 옮기며 `YYYYMMDD_PAYUX_..._v2.0` 규칙을 지킨다',
        '작업 중이던 `Frame 412` 레이어명을 유지하고 탈락한 v1.0 시안은 흔적 없이 삭제(Delete)한다',
        '예외 상태는 생략하고 정상 화면 1장의 PNG 스크린샷과 색상 HEX 메모만 보낸다',
      ],
      correctIndex: 1,
      explanation: 'Figma 5단계 분리(`00. Cover`~`04. Archive`), 미채택 시안 보존, 의미 있는 레이어명, `FINAL`·`최종` 금지 표준 네이밍, 예외 4종과 Trade-off KPT 보고가 필수입니다.',
    },
  ],

  brand: [
    {
      id: 'exam-br-1',
      skillTag: 'Gate 1 역질문·무드보드',
      prompt: '성수 팝업 <Quiet Craft> 요청서에 "최종 판형, 매장 벽면·조명 색온도, 필수 표기 문구"가 빠져 있습니다. Stage 01~02의 올바른 시작은?',
      choices: [
        '임의 판형과 취향 위주의 핀터레스트 이미지 콜라주만으로 바로 로고 제작에 들어간다',
        '1도 별색 인쇄 예산을 무시하고 온·오프라인 전 품목에 형광 다색 인쇄 시안을 잡는다',
        '누락 3건을 BLUF 질문으로 먼저 확인(Gate 1)하고, 무드보드 사례마다 [차용/배제] 1줄 근거를 단다',
        '매장 조명은 무시하고 모니터 RGB 색감 기준으로만 그래픽 비율을 정한다',
      ],
      correctIndex: 2,
      explanation: '브랜드·인쇄 작업도 판형과 현장 조명·필수 표기가 빠지면 사고가 납니다. Gate 1 Q&A와 [차용/배제] 근거가 있는 무드보드로 비디자이너를 먼저 설득해야 합니다.',
    },
    {
      id: 'exam-br-2',
      skillTag: '러프 합의·타이포·색 규율',
      prompt: '1도 별색 예산과 70-20-10 컬러 규율을 지키며 포스터·선물상자 시안(A/B안)을 공유할 때 꼭 지켜야 할 기준은?',
      choices: [
        '지면 러프 합의(Gate 2) 후 한글 이탤릭 금지 · 로고 보호 여백(2X) · 2줄 실제 카피와 실사 목업을 제시한다',
        '한글 본문을 영문처럼 기울임꼴로 눕히고 B2 포스터 모서리에 로고를 빽빽이 붙인다',
        '여백을 줄여 허전함을 없애기 위해 작은 8pt 설명 문구를 상자 여섯 면에 채운다',
        '목업이나 추천 근거 없이 로고 심볼 파일 1개만 슬랙에 업로드한다',
      ],
      correctIndex: 0,
      explanation: '한글 기울임은 조형을 무너뜨리고, 1도 인쇄 제약에서는 종이 질감·여백(2X)·타이포 위계·실제 한글 2줄 검증이 담긴 실사 목업과 추천 근거가 핵심입니다.',
    },
    {
      id: 'exam-br-3',
      skillTag: '추상 피드백 구체화',
      prompt: '마케터가 시안을 보고 "조금 심심해요, 요즘 트렌드 느낌 나게 임팩트를 확 살려주세요!"라고 했을 때 실무 디자이너의 올바른 대응은?',
      choices: [
        '묻지 않고 요즘 유행하는 네온 그라데이션과 굵은 장식 서체로 시안을 통째로 갈아엎는다',
        '"임팩트가 뭔가요?"라고 되묻고 피드백이 구체화될 때까지 작업을 멈춘다',
        '마케터 의견을 무시하고 디자이너 취향대로 초기 시안을 그대로 발주한다',
        '"타이포 크기 상향 vs 밝은 아이보리 고대비 강조" 같은 구체적 디자인 변수로 객관식 역질문을 던진다',
      ],
      correctIndex: 3,
      explanation: '현업의 추상 피드백("임팩트·심심함")을 그대로 추측해 갈아엎으면 재수정이 끝없습니다. 선택 가능한 디자인 변수로 번역해 객관식으로 합의해야 합니다.',
    },
    {
      id: 'exam-br-4',
      skillTag: '스펙 급증·원단 제약 중재',
      prompt: '이미 입고된 어두운 차콜 상자에서 얇은 형압 로고가 안 보이고, 동시에 마케터가 앞면 문구를 12자→28자(2줄+)로 늘려달라 요청했습니다. 최선의 해법은?',
      choices: [
        '원단 폐기 후 밝은 종이로 재발주해 팝업 오픈 일정을 5일 연기한다',
        '본체는 0.4mm 이상 밝은 아이보리 인쇄로 로고 시인성을 살리고, 28자 문구는 아이보리 띠지로 분리한다',
        '일정을 맞추기 위해 상자 앞면에 28자 문구를 8pt로 작게 우겨 넣어 기존대로 인쇄한다',
        '디자인이 지저분해지므로 추가 문구를 사전 합의 없이 임의로 빼고 인쇄소에 넘긴다',
      ],
      correctIndex: 1,
      explanation: '입고 완료된 원단 제약(절충)과 마케터의 필수 카피(수용)를 0.4mm 반전 인쇄 + 별도 띠지 분리로 풀어내는 Decision Log 중재가 모범 대응입니다.',
    },
    {
      id: 'exam-br-5',
      skillTag: '인쇄 납품·감리·네이밍',
      prompt: 'Stage 06·07 인쇄소 최종 납품 시 사고와 납품 반려(Reject)를 막기 위해 반드시 챙겨야 하는 세트는?',
      choices: [
        '모니터 RGB JPG 파일 + 도련 0mm + `리플렛_최종_진짜최종.pdf`',
        '디자인 툴 화면 캡처 이미지 + 종이 이름만 적은 메신저 메모',
        'CMYK/별색 · 도련 3mm · Create Outlines · 이미지 임베드 · K100 판 분리 PDF/X-4 · `YYYYMMDD_POPUP_...` 네이밍',
        '글꼴 파일 미포함 AI 원본 + 비표준 레이어(`Layer 42`) 그대로 묶은 압축파일',
      ],
      correctIndex: 2,
      explanation: 'CMYK/별색, 도련 3mm, 윤곽선 변환, 링크 이미지 임베드, K100 후가공 판 분리 PDF/X-4와 사내 표준 파일명이 빠져 있으면 인쇄 사고 또는 반려로 이어집니다.',
    },
  ],

  content: [
    {
      id: 'exam-ct-1',
      skillTag: 'WIN26 브리프 역질문',
      prompt: '마케팅팀이 보낸 <WIN26 신규 회원 전환 프로모션> 요청서에 "매체별 리사이징 규격, 쿠폰 기한·제외 품목 고지 문구, 상단 로티 모션 가능 여부"가 비어 있습니다. 가장 올바른 첫 행동은?',
      choices: [
        '임의 크기(1080×1080) 1장만 화려한 로티 모션 포함으로 제작부터 시작한다',
        '누락된 3가지를 첫 문단에 결론과 답변 시한을 담은 BLUF Q&A(Template 02)로 역질문해 Gate 1을 확정한다',
        '고지 문구가 없을 것이라 가정하고 하단 여백을 아예 삭제해 배너 높이를 줄인다',
        '마케팅팀에 묻지 않고 이전 분기 이벤트 배너 규격을 임의로 복제해 납품한다',
      ],
      correctIndex: 1,
      explanation: '매체 리사이징 규격·법적 고지 길이·기술(모션) 제약을 먼저 확정해야 5종 배리에이션 작업에서 레이아웃이 두 번 무너지지 않습니다.',
    },
    {
      id: 'exam-ct-2',
      skillTag: 'CTR 위계·A/B 공유',
      prompt: '출퇴근 시간대 모바일 접속이 80%인 WIN26 1차 시안(v1.0)을 공유할 때, 의사결정을 빠르게 이끄는 가장 좋은 구성은?',
      choices: [
        '혜택 숫자 대비를 높인 추천 A안과 시즌 비주얼 중심 대안 B안을 올리고, 추천 3줄 근거·피드백 마감(16:00)·실제 2줄 한글 고지를 함께 공유한다',
        '근거와 추천 없이 "A안과 B안 중 취향에 맞는 걸 골라 주세요"라고만 보낸다',
        '배경 일러스트를 전면에 깔고 핵심 숫자 "10,000원"을 작게 줄여 감성을 강조한다',
        '실제 법적 고지 문구 대신 "유의사항 참고" 5글자만 적힌 더미 텍스트로 공유한다',
      ],
      correctIndex: 0,
      explanation: 'Template 03처럼 디자이너가 권장하는 안과 타깃·수정 용이성 3줄 근거, 피드백 마감 시각, 실제 긴 한글 고지 테스트를 함께 보여줘야 합의가 빠릅니다.',
    },
    {
      id: 'exam-ct-3',
      skillTag: 'Decision Log 3자 조율',
      prompt: 'WIN26 리뷰에서 법무 고지 3줄 추가(+헤드 2줄)와 함께 마케터는 "CTA 버튼 3곳 배치·임팩트"를, 개발자는 "실시간 CSS 블러 저사양 버벅임"을 제기했습니다. 모범적인 Decision Log 대응은?',
      choices: [
        '모든 요청을 그대로 넣기 위해 고지 글씨를 8pt로 줄이고 CTA 3개와 CSS 블러를 모두 유지한다',
        '법무 고지 3줄 때문에 일정이 불가능하다며 오픈 일정을 다음 주로 연기한다',
        '숫자 Bold 강조는 수용하고, CSS 블러는 사전 렌더링 WebP로 절충하며, CTA 3곳은 하단 Sticky 1개로 설득(Pushback)한다',
        '개발자 의견만 수용해 효과와 버튼을 모두 빼고 마케터에게는 알리지 않는다',
      ],
      correctIndex: 2,
      explanation: 'Template 04 Decision Log 기준에 따라 수용(숫자 위계)·절충(경량 WebP 배경)·설득(시각 피로도 방지 Sticky CTA 1개 + 고지 접기 UI)으로 균형을 잡아야 합니다.',
    },
    {
      id: 'exam-ct-4',
      skillTag: '5종 매체 리사이징·최적화',
      prompt: '확정 시안을 앱 메인(750×1200)·인스타 피드(1:1)·스토리(9:16)·네이버·카카오 5종 매체로 납품할 때 반드시 지켜야 할 실무 기준은?',
      choices: [
        '앱 메인 1장만 고해상도로 만들고 나머지 4종은 매체 비율에 맞춰 중앙 자동 크롭(자르기)한다',
        '모바일 로딩 속도와 무관하게 용량이 큰 무압축 PNG(10MB+) 원본으로만 내보낸다',
        '모든 매체에서 동일한 글자 크기를 유지하기 위해 스토리(9:16) 맨 위와 맨 아래 끝에 글자를 붙인다',
        '매체별 상하단 UI 안전여백에 맞게 카피·CTA를 재배치하고, WebP/JPG 용량 최적화와 오탈자 검수를 마친다',
      ],
      correctIndex: 3,
      explanation: '인스타 스토리(9:16)의 상하단 플랫폼 UI 영역에 핵심 카피나 고지가 가려지지 않도록 안전여백을 확보하고, WebP/JPG 최적화로 CTR·로딩 속도를 함께 지켜야 합니다.',
    },
    {
      id: 'exam-ct-5',
      skillTag: '표준 네이밍·Archive·EOD',
      prompt: 'WIN26 최종 납품 시 사내 파일 네이밍 및 Figma·퇴근 보고(EOD/KPT) 규칙으로 올바른 것은?',
      choices: [
        '파일명에 `최종`이나 `FINAL`을 붙여 구분하고 이전 시안 v1.0은 용량을 위해 완전히 삭제(Delete)한다',
        '`20261207_WIN26_메인배너_MO_v1.2_이니셜.png` 규칙을 쓰고 확정본은 `01. Ready for Dev`, 구버전은 `04. Archive`에 두며 Trade-off KPT를 제출한다',
        '파일명에 느낌표(!)와 공백을 넣어 눈에 띄게 만들고 EOD 보고는 다음 날 오전에 구두로 전한다',
        '레이어 이름을 `Frame 412`, `Rectangle 9` 그대로 두고 완성 이미지 1장만 메신저로 보낸다',
      ],
      correctIndex: 1,
      explanation: '`최종_진짜최종`, `FINAL`, 특수문자 사용 시 즉시 반려됩니다. `YYYYMMDD_프로젝트코드_산출물_규격_v버전_이니셜`과 `04. Archive` 보존, Trade-off 중심 KPT·EOD 보고가 필수입니다.',
    },
  ],

  'sales-b2b': [
    {
      id: 'exam-sb-1',
      skillTag: '명단 데이터 정리',
      prompt: '기업 고객 명단(CSV)에 예산이 "8,000만원", "6500", "NaN(빈칸)"으로 뒤섞여 있고 같은 회사가 2번 입력되어 있습니다. 가장 먼저 해야 할 일은?',
      choices: [
        '데이터 정리 시간을 아끼기 위해 목록 14곳 전체에 동일한 20% 할인 제안 메일을 먼저 보낸다',
        '단위가 빠진 "6500" 행은 예산이 6,500원인 소규모 문의로 간주해 영업 대상에서 즉시 제외한다',
        '같은 회사명이 2번 입력된 행은 부서별 별도 예산으로 가정해 두 금액을 그대로 합산해 기록한다',
        '예산 단위를 원 단위로 통일하고, 중복 행과 빈칸(정보 누락) 행을 구분해 정리한다',
      ],
      correctIndex: 3,
      explanation: '실무 CRM 데이터는 단위 통일("6500"→6,500만 원), 중복 제거, 빈칸 분리를 먼저 해야 정확한 영업 우선순위를 잡을 수 있습니다.',
    },
    {
      id: 'exam-sb-2',
      skillTag: '핵심 고객(BANT) 선별',
      prompt: 'B2B 영업에서 당장 계약 가능성이 높은 A급 고객을 가려내는 BANT 4가지 기준으로 올바른 조합은?',
      choices: [
        '예산(Budget) · 결정권(Authority) · 필요도(Need) · 도입시기(Timeline)',
        '브랜드(Brand) · 직원 규모(Area) · 사옥 위치(Note) · 업력(Term)',
        '할인 요구(Bargain) · 미팅 횟수(Attend) · 메일 빈도(Note) · 통화 시간(Time)',
        '광고 클릭(Banner) · SNS 도달(Audience) · 유입 경로(Nav) · 체류 시간(Time)',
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
      explanation: '(8,000 - 5,200) ÷ 8,000 × 100 = 2,800 ÷ 8,000 × 100 = 35.0%입니다. 원가가 아닌 "제안가"로 나눈다는 점을 기억하세요.',
    },
    {
      id: 'exam-sb-4',
      skillTag: '돌발 할인 협상',
      prompt: '정가 8,000만 원(원가 5,200만 원) 딜에서 고객이 15% 할인(6,800만 원 → 마진 23.5%)을 요구합니다. 최소 마진율 25%를 지키며 수주하는 최선의 방법은?',
      choices: [
        '당장 매출 실적을 확보하는 것이 중요하므로 마진 기준(25%)을 넘기더라도 15% 할인을 그대로 수락한다',
        '할인은 10%(7,200만 원) 선으로 방어하고, 대신 2년 약정·분할 결제 등 대안 조건을 결합한다',
        '수익성 원칙을 지키기 위해 정가 8,000만 원에서 단 1원도 조정할 수 없다고 통보하고 협상을 종료한다',
        '15% 할인을 승인받기 위해 내부 품의서에 기재하는 프로젝트 예상 원가를 임의로 낮춰 보고한다',
      ],
      correctIndex: 1,
      explanation: '가격만 내려서 마진 기준(25%)을 깨면 승인이 나지 않습니다. 2년 약정, 분할 결제, 단계별 도입 같은 대안(Trade-off)으로 고객의 체감 부담을 낮춥니다.',
    },
    {
      id: 'exam-sb-5',
      skillTag: '견적 구조 설계',
      prompt: '1차 견적서를 보낼 때 "초기 설치비"와 "연간 구독료"를 나누어 적고, 처음부터 최대 한계치까지 다 깎아주지 않는 이유는?',
      choices: [
        '견적 항목을 일부러 세분화해 문서 분량을 늘리고 서비스가 더 복잡해 보이게 만들기 위해서',
        '고객사 구매팀이 경쟁사 단가와 한눈에 비교 계산하기 어렵도록 가격 구조를 흐리기 위해서',
        '내년 재계약 시 수익성을 지키고, 고객의 추가 할인 협상에 대응할 여유 폭을 남기기 위해서',
        '초기 설치비는 원래 계약 시 전액 면제하는 항목이라 연간 구독료와 분리해 표기해야 해서',
      ],
      correctIndex: 2,
      explanation: '설치비와 연간 구독료를 분리해야 내년 갱신 마진을 지킬 수 있고, 1차 견적에 협상 버퍼를 남겨야 추가 네고에도 25% 마진을 방어할 수 있습니다.',
    },
  ],

  'sales-retail': [
    {
      id: 'exam-sr-1',
      skillTag: '실적표 오류 정리',
      prompt: '유통 거래처 실적표(12줄)에 코드 오타(" acc-02 "), 마이너스 반품(-12), 매출 0원짜리 중복 빈 줄 2개가 섞여 있습니다. 올바른 정리 방법은?',
      choices: [
        '코드 표기를 통일하고 중복 빈 줄 2개를 뺀 뒤, 마이너스 반품(-12)은 플러스(12)로 보정한다',
        '원본 데이터 훼손을 막기 위해 매출 0원짜리 빈 줄 2개까지 모두 포함해 12개 거래처 평균을 낸다',
        '코드 공백이나 소문자 오타가 발견된 거래처는 데이터 신뢰도가 낮으므로 해당 월 매출을 0원 처리한다',
        '마이너스 반품(-12)은 고객이 반품을 취소한 수치로 해석해 기존 매출 금액에 그대로 합산한다',
      ],
      correctIndex: 0,
      explanation: '중복 빈 줄을 제거하고 코드 오타와 부호 오류(-12)를 바로잡아야 10개 유효 거래처의 정확한 실적을 계산할 수 있습니다.',
    },
    {
      id: 'exam-sr-2',
      skillTag: '이탈 위험 판별',
      prompt: '매출 1위 거래처 B유통의 품절률(결품률)이 19.8%까지 치솟았습니다. 가장 시급한 영업관리(AM) 조치는?',
      choices: [
        '매출 상승세를 이어가기 위해 추가 할인 행사를 더 크게 열어 매장 방문객을 늘린다',
        '높은 품절률은 제품 인기가 좋다는 긍정적 신호이므로 별도 조치 없이 다음 달까지 지켜본다',
        '결품 클레임 부담을 줄이기 위해 B유통 거래를 축소하고 다른 소형 매장 영업에 집중한다',
        '재고 공급 안정화와 추가 물량 배정 가능 여부를 최우선으로 확인해 이탈을 막는다',
      ],
      correctIndex: 3,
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
        '판촉 적자가 누적되는 원인을 근본적으로 없애기 위해 두 거래처와의 납품 계약을 즉시 해지한다',
        '일반 매출 규모가 큰 핵심 채널이므로 적자 여부와 상관없이 다음 달에도 동일 행사비를 연장한다',
        '정액 행사비를 목표 달성 연동형으로 줄이고, 아낀 예산을 고수익·고결품 우량처로 재배치한다',
        '전사 판촉비를 공평하게 절감하기 위해 잘 팔리는 B유통과 J마켓 행사비까지 일괄 20% 삭감한다',
      ],
      correctIndex: 2,
      explanation: '거래 해지는 큰 일반 매출 상실로 이어지므로, 행사비를 성과 연동형으로 바꿔 적자를 줄이고, 아낀 돈은 수익이 높은 채널로 옮깁니다.',
    },
    {
      id: 'exam-sr-5',
      skillTag: '배송 지연 클레임 방어',
      prompt: '매출 1위 B유통 배송이 통관 지연으로 2주 밀려 주문 취소 위기입니다. 통관 기간(14일)을 못 줄일 때 가장 현실적인 방어 전략은?',
      choices: [
        '물량 조정 없이 2주간 입고를 기다려 달라고 요청하고 대신 이번 발주 납품가만 일괄 20% 인하한다',
        '통관 지연은 불가항력 사유에 해당함을 공식 통보하고 B유통 측의 주문 취소 요청을 그대로 수용한다',
        '매출 1위 매대를 우선 지키기 위해 또 다른 품절 위험처(E리테일, 22.4%) 재고를 전량 회수해 보낸다',
        '여유·예비 재고로 48시간 내 40%를 우선 배송하고, 2주간 대체 인기 상품 묶음전으로 매대를 방어한다',
      ],
      correctIndex: 3,
      explanation: '여유 재고를 활용한 분할 선적(40% 우선 입고)과 대체 SKU·절감 예산 지원을 결합하고, 다른 품절 위험 거래처의 재고는 건드리지 않습니다.',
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
    'uiux-01': '요청서에서 빠진 3가지(최소 기기 폭·필수 법적 문구·백엔드 수정 가능 범위)를 BLUF 질문으로 먼저 확인하고, 레퍼런스별 [차용할 요소]와 [배제할 요소]를 적어 보세요.',
    'uiux-02': '흑백 Lo-Fi 구조 합의(Gate 2)와 A/B 추천 3줄 근거, 디자인 시스템 토큰 재활용, 그리고 실제 2줄 이상 한글 안내 문구 테스트 결과를 같이 써 보세요.',
    'uiux-03': 'PM의 팝업·필터 3개 vs 개발자의 로딩·공수(필터 1개)·예외 4종을 수용/절충/설득으로 분류하고, 결제 직전 경량 인라인 혜택 바 같은 제3의 중재안을 제안해 보세요.',
    'uiux-04': 'Figma 5단계(`00. Cover`~`04. Archive`) 분리, 사내 네이밍(`YYYYMMDD_PAYUX_..._v2.0`), 예외 4종+Dev Mode QA, 그리고 17:30 EOD·Trade-off KPT 회고를 담아 보세요.',
    'brand-01': '요청서 누락 3가지(리플렛·포스터 판형, 매장 벽면·조명 색온도, 필수 표기 문구)를 BLUF 역질문하고, 무드보드 사례마다 [차용할 요소/배제할 요소] 1줄 근거를 붙여 보세요.',
    'brand-02': '지면 러프 합의(Gate 2)를 바탕으로 B2 포스터·선물상자·리플렛 70-20-10 색 규율과 보호 여백(2X), 한글 이탤릭 금지, 실제 2줄 안내 문구 검증을 같이 설명해 보세요.',
    'brand-03': '"트렌드 임팩트" 추상 피드백을 타이포/대비 객관식 질문으로 구체화하고, 차콜 상자 0.4mm 아이보리 인쇄 + 28자 카피 띠지 분리(수용·절충·설득) 대안을 써 보세요.',
    'brand-04': 'CMYK·별색, 도련 3mm·안전여백, 윤곽선(Create Outlines), 이미지 임베드, K100 판 분리 PDF/X-4와 표준 파일명(`YYYYMMDD_POPUP_...`), 감리표·EOD·KPT를 적어 보세요.',
    'content-01': 'WIN26 요청서에서 빠진 3가지(5종 매체 규격·쿠폰 법적 고지·상단 로티 가능 여부)를 BLUF Q&A로 역질문하고, 출퇴근 모바일 기준 레퍼런스 [차용/배제] 근거를 적어 보세요.',
    'content-02': '5종 확정 규격 기반 Gate 2 구조 합의 후 A안(혜택 숫자 CTR 집중) 추천 3줄 근거, 피드백 마감(16:00), 확인 요청 2가지, 실제 한글 2줄 고지 가독성 검증을 써 보세요.',
    'content-03': '수용(숫자 Bold·포인트 대비)·절충(CSS 블러→경량 WebP 이미지)·설득(CTA 3곳→하단 Sticky 1개 + 법무 고지 3줄 위계/접기 UI) Decision Log와 v1.1→v1.2 변경점을 적으세요.',
    'content-04': '5종 매체(앱 750×1200·인스타 1:1/9:16·네이버·카카오) 안전여백·WebP/JPG 경량화·CTR 카피 QA, 표준 파일명(`20261207_WIN26_...`), Figma Archive 관리와 EOD·KPT 회고를 적으세요.',
    'sales-b2b-01': '표 상단에서 "정리된 표 보기"를 눌러 보세요. 빈칸(NaN)과 중복(LD-110)을 뺀 뒤, 결정권·필요도(85↑)·마진(25%↑)을 모두 넘는 3곳이 바로 보입니다.',
    'sales-b2b-02': '원가 5,200만 원에서 마진 25%가 깨지지 않는 마지노선은 6,934만 원입니다. 1차 견적은 5~8% 할인(7,360~7,600만)으로 추후 협상 여유를 남겨두세요.',
    'sales-b2b-03': '15% 할인(6,800만)은 마진 23.5%로 탈락합니다. 10% 선(7,200만, 마진 27.8% PASS)을 지키되 2년 계약·분할 결제·초기 범위 조정 대안을 제시하세요.',
    'sales-b2b-04': '한빛테크 합의 결과(금액·마진·대안) + 남은 A급 2곳(LD-106·LD-109)의 다음 주 일정 + 명단 오류 방지안 3가지를 모두 담으세요.',
    'sales-retail-01': '표에서 "오류·빈칸만 보기"와 "정리된 표 보기"를 활용해 보세요. 품절률 15% 이상 2곳(이탈 위험)과 ROI 마이너스 2곳(적자 행사) 총 4곳을 찾으면 됩니다.',
    'sales-retail-02': '아래 판촉 ROI 계산기에서 "정제 10개처 합계" 버튼을 누르면 순 ROI(+52.0%)를 바로 확인하고 제출 폼에 한 번에 넣을 수 있습니다.',
    'sales-retail-03': '통관 2주는 못 줄이므로, 저회전처 여유 재고로 48시간 내 40% 먼저 배송 + 대체 인기 상품 기획전 + 아낀 행사비 지원을 묶어서 제안해 보세요.',
    'sales-retail-04': '정리된 ROI(+52.0% → +72%+ 목표), B유통·E리테일 품절 12% 자동 알림, D리빙·H몰 성과연동 계약, 전산 오류 차단을 묶어 보고하세요.',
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
    'uiux-01': '[LV.3 심화 미션] Q&A 역질문에 "확인 마감 시각(10:15)"과 경쟁사 레퍼런스별 [차용할 요소]/[배제할 요소] 1줄 근거를 빠짐없이 적어 주세요.',
    'uiux-02': '[LV.3 심화 미션] Template 03 공유 양식에 맞춰 "피드백 마감 시각(14:30)"·확인 요청 2가지·Figma `02. WIP` 경로와 2줄 한글 테스트 결과를 명시하세요.',
    'uiux-03': '[LV.3 심화 미션] Decision Log에 3자 요청을 수용/절충/설득으로 분류하고, 검색 0건·오류 화면의 행동 유도 문구(UX Writing) 예시를 1개 이상 적으세요.',
    'uiux-04': '[LV.3 심화 미션] `YYYYMMDD_PAYUX_결제플로우_ALL_v2.0` 표준 네이밍·`04. Archive` 이동 원칙과 함께 "포기한 것 vs 지켜낸 것(Trade-off)" KPT 회고를 작성하세요.',
    'brand-01': '[LV.3 심화 미션] 요청서 누락 3가지(판형·조명·필수문구) 확인 질문과 함께, 무드보드 레퍼런스마다 [차용할 요소]와 [배제할 요소] 1줄 근거를 적으세요.',
    'brand-02': '[LV.3 심화 미션] B2 포스터·선물상자·A4 리플렛 모두에서 로고 보호 여백(2X)과 실제 2줄 한글 안내 문구 행간(1.7)이 유지되는 기준을 적으세요.',
    'brand-03': '[LV.3 심화 미션] 마케터의 "트렌디한 임팩트" 피드백을 객관식 디자인 변수(타이포 vs 대비)로 좁히고, 차콜 원단·띠지 공정의 일정/비용 조율안을 적으세요.',
    'brand-04': '[LV.3 심화 미션] `YYYYMMDD_POPUP_리플렛_A4_CMYK_v1.3` 표준 파일명·도련 3mm·PDF/X-4 체크와 함께 현장 인쇄 감리 불합격(재인쇄) 기준 2가지를 적으세요.',
    'content-01': '[LV.3 심화 미션] WIN26 요청서 누락 3가지(매체 규격·쿠폰 고지·로티 가능 여부)를 BLUF 질문으로 정리하고, 출퇴근 모바일 기준 레퍼런스 [차용/배제] 근거를 적으세요.',
    'content-02': '[LV.3 심화 미션] A안(CTR 집중) 추천 3줄 근거와 함께, "발급 후 7일 이내, 3만원 이상 결제 시 사용" 실제 한글 고지 문구를 넣었을 때의 여백 방어 기준을 적으세요.',
    'content-03': '[LV.3 심화 미션] Decision Log에서 법무 고지 3줄 추가·CSS 블러·CTA 3곳 요구를 각각 수용/절충/설득으로 분류하고, Sticky CTA 1개 설득 근거를 적으세요.',
    'content-04': '[LV.3 심화 미션] 5종 매체(앱·인스타 1:1/9:16·네이버·카카오) 중 인스타 스토리(9:16) 안전여백 기준과 `20261207_WIN26_..._v1.2` 네이밍·Trade-off KPT를 작성하세요.',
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
    'uiux-01': '[LV.4 에이스 챌린지] Gate 1 BLUF Q&A(기기 폭·법적 문구·백엔드 제약·답변 마감) + 이탈률 38.4%→18% 검증 지표 + 레퍼런스별 [차용/배제] 논리를 완결형으로 작성하세요.',
    'uiux-02': '[LV.4 에이스 챌린지] Gate 2 Lo-Fi 합의 사항, A/B 비교 + 추천 3줄 근거, 3일 스프린트·디자인 토큰 재활용 논리, 실제 2줄 한글 테스트·유동 높이 규칙까지 모두 제시하세요.',
    'uiux-03': '[LV.4 에이스 챌린지] PM·개발·리드 3대 페르소나 요구를 수용/절충/설득 Decision Log로 조율하고, 제3의 대안(인라인 혜택 바)+필터 1개(Phase 2 계획)+예외 4종을 빈틈없이 설계하세요.',
    'uiux-04': '[LV.4 에이스 챌린지] Figma 5페이지(`00. Cover`~`04. Archive`) 위생 기준, 사내 표준 네이밍, Dev Mode 토큰·SVG/WebP·예외 4종 QA표, 17:30 EOD + Trade-off KPT 회고를 완성하세요.',
    'brand-01': '[LV.4 에이스 챌린지] Gate 1 BLUF 역질문(판형·조명·필수 표기·답변 마감)과 함께 1도 별색 제약·70-20-10 색 규율·[차용/배제] 무드보드 논리로 비디자이너를 설득하는 문단을 작성하세요.',
    'brand-02': '[LV.4 에이스 챌린지] 지면 러프 합의(Gate 2), A/B안 목업 비교 + 추천 3줄 근거, 한글 이탤릭 금지·2줄 실제 카피 검증, 포스터→상자→리플렛 보호 여백(2X) 기준을 제시하세요.',
    'brand-03': '[LV.4 에이스 챌린지] 추상 피드백("임팩트") 객관식 합의문 + 수용/절충/설득 Decision Log + 0.4mm 아이보리 인쇄 및 28자 띠지 공정·일정·플랜 B(인서트 엽서)까지 설계하세요.',
    'brand-04': '[LV.4 에이스 챌린지] CMYK·별색·도련 3mm·Create Outlines·이미지 임베드·K100 분리 PDF/X-4 기준과 표준 파일명, 3자 현장 감리 체크표, 17:30 EOD·Trade-off KPT를 완결하세요.',
    'content-01': '[LV.4 에이스 챌린지] WIN26 전환율 8%→15% 목표와 출퇴근 모바일 80% 타깃에 맞춰 누락 3건 BLUF Q&A Log(Template 02)와 경쟁사 [차용/배제] 1줄 근거를 완결하세요.',
    'content-02': '[LV.4 에이스 챌린지] 5종 확정 규격 기반 Gate 2 구조 합의, Template 03 공유(A안 추천 3줄 근거·피드백 마감 16:00·확인 요청 2건·WIP 경로), 실제 2줄 고지 가독성 검증을 작성하세요.',
    'content-03': '[LV.4 에이스 챌린지] 법무 고지 3줄·헤드 2줄 추가, "임팩트" 역질문, CSS 블러→WebP 절충, CTA 3곳→Sticky 1개 설득을 Template 04 매트릭스와 v1.1→v1.2 변경 이력으로 완결하세요.',
    'content-04': '[LV.4 에이스 챌린지] 5종 매체(앱 750×1200·인스타 1:1/9:16·네이버·카카오) 안전영역·WebP/JPG 경량화·CTR 카피 QA, 표준 네이밍·Archive 관리, 17:30 EOD·Trade-off KPT를 완성하세요.',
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

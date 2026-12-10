/*
 * Workplace terms the tasks use, explained in a line or two. The page underlines them where
 * they appear (GlossaryText) and shows the explanation when the term is pointed at or tapped.
 * Only terms that really appear in the tracks' texts are listed; the match patterns are kept
 * narrow so everyday words are not underlined by accident.
 */

export type GlossaryGroup = '공통' | '디자인' | '인쇄' | '영업'

export interface GlossaryEntry {
  id: string
  /** The name shown in the explanation's heading. */
  term: string
  /** The full English form, when the term is an abbreviation or loanword. */
  full?: string
  group: GlossaryGroup
  /** What it means, in one or two plain sentences. */
  meaning: string
  /** How it shows up in the work, as a short example. */
  example?: string
  /** The spellings to underline. Latin-letter ones only match as whole words. */
  match: string[]
}

export const GLOSSARY: GlossaryEntry[] = [
  /* ---------- 공통 업무 ---------- */
  {
    id: 'bluf',
    term: 'BLUF',
    full: 'Bottom Line Up Front',
    group: '공통',
    meaning: '결론과 요청 사항을 글 맨 앞에 쓰는 보고 방식이에요. 바쁜 상대가 첫 줄만 읽어도 무엇을 해 주면 되는지 알 수 있어요.',
    example: '"10:15까지 최소 기기 폭만 확인 부탁드려요. 이유는 아래와 같습니다."',
    match: ['BLUF'],
  },
  {
    id: 'gate',
    term: 'Gate 1 · 2 · 3',
    group: '공통',
    meaning:
      '일을 다음 단계로 넘기기 전에 확인받는 관문이에요. Gate 1은 착수 전 조건 확정, Gate 2는 구조(러프) 합의, Gate 3은 이해관계자 충돌 조율이에요.',
    example: '누락된 조건을 역질문해 Gate 1을 통과한 뒤에 시안을 그려요.',
    match: ['Gate 1', 'Gate 2', 'Gate 3', 'GATE 1', 'GATE 2', 'GATE 3', 'Gate'],
  },
  {
    id: 'qa-log',
    term: 'Q&A Log',
    group: '공통',
    meaning: '누구에게 무엇을 물었고 어떤 답을 받았는지 남기는 기록이에요. 나중에 "그때 그렇게 정했잖아요"의 근거가 돼요.',
    match: ['Q&A Log', 'Q&A'],
  },
  {
    id: 'tradeoff',
    term: 'Trade-off',
    full: '트레이드오프',
    group: '공통',
    meaning: '하나를 얻으려면 다른 하나를 일부 포기해야 하는 관계예요. 좋은 판단 근거는 무엇을 얻고 무엇을 내주는지 함께 적어요.',
    example: '화면이 1장 늘지만(내줌) 한 화면 과업 부담이 줄어요(얻음).',
    match: ['Trade-off', '트레이드오프'],
  },
  {
    id: 'decision-log',
    term: 'Decision Log',
    full: '의사결정 기록',
    group: '공통',
    meaning: '무엇을 왜 그렇게 결정했는지 남기는 표예요. 요청마다 수용·절충·설득 중 어떤 대응을 했는지 적어요.',
    match: ['Decision Log'],
  },
  {
    id: 'accept-compromise-persuade',
    term: '수용 · 절충 · 설득',
    group: '공통',
    meaning:
      '요청에 대응하는 세 가지 방법이에요. 수용은 그대로 받아들이기, 절충은 중간안 찾기, 설득은 근거를 들어 다른 방향을 제안하기예요.',
    match: ['수용/절충/설득', '수용·절충·설득', '수용 / 절충 / 설득'],
  },
  {
    id: 'eod',
    term: 'EOD',
    full: 'End of Day',
    group: '공통',
    meaning: '하루 업무를 마치며 오늘 한 일, 남은 일, 막힌 점을 짧게 정리해 보내는 보고예요.',
    match: ['EOD'],
  },
  {
    id: 'kpt',
    term: 'KPT',
    full: 'Keep · Problem · Try',
    group: '공통',
    meaning: '회고 방식이에요. 계속할 것(Keep), 문제였던 것(Problem), 다음에 시도할 것(Try)을 나눠 적어요.',
    match: ['KPT'],
  },
  {
    id: 'qa',
    term: 'QA',
    full: 'Quality Assurance',
    group: '공통',
    meaning: '내보내기 전에 결과물이 기준대로 만들어졌는지 점검하는 일이에요.',
    match: ['QA'],
  },
  {
    id: 'pm',
    term: 'PM',
    full: 'Product Manager',
    group: '공통',
    meaning: '제품이 무엇을 왜 만들지 정하고 일정과 우선순위를 조율하는 사람이에요.',
    match: ['PM'],
  },
  {
    id: 'kpi',
    term: 'KPI',
    full: 'Key Performance Indicator',
    group: '공통',
    meaning: '목표를 얼마나 이뤘는지 재는 핵심 숫자예요. 예: 전환율, 순 ROI, 결품률.',
    match: ['KPI'],
  },
  {
    id: 'phase',
    term: 'Phase 2',
    group: '공통',
    meaning: '이번 일정에 넣지 않고 다음 단계로 미루는 범위예요. "안 한다"가 아니라 "나중에 한다"는 합의예요.',
    match: ['Phase 2'],
  },
  {
    id: 'persona',
    term: '페르소나',
    full: 'Persona',
    group: '공통',
    meaning: '대표 사용자나 이해관계자를 한 사람처럼 정리한 인물상이에요. 누구의 요구인지 나눠 볼 때 써요.',
    match: ['페르소나'],
  },

  /* ---------- 디자인 ---------- */
  {
    id: 'ab',
    term: 'A/B 시안',
    group: '디자인',
    meaning: '방향이 다른 두 안을 나란히 보여 주고 비교하게 하는 방식이에요. 보통 A는 안전안, B는 도전안이고, 추천안과 이유를 함께 적어요.',
    match: ['A/B'],
  },
  {
    id: 'lofi',
    term: 'Lo-Fi',
    full: 'Low Fidelity',
    group: '디자인',
    meaning: '색과 이미지 없이 구조만 잡은 거친 화면이에요. 구조에 먼저 합의하면 뒤에서 크게 다시 그리는 일을 막을 수 있어요.',
    match: ['Lo-Fi', '와이어프레임'],
  },
  {
    id: 'moodboard',
    term: '무드보드',
    full: 'Mood board',
    group: '디자인',
    meaning: '분위기·색·레퍼런스 이미지를 한곳에 모은 판이에요. 이미지마다 무엇을 가져오고 무엇을 뺄지 근거를 붙여요.',
    match: ['무드보드'],
  },
  {
    id: 'borrow-exclude',
    term: '[차용/배제]',
    group: '디자인',
    meaning: '레퍼런스에서 가져올 점(차용)과 따라 하지 않을 점(배제)을 한 줄씩 적는 정리법이에요.',
    example: '[차용] 단계형 본인인증 / [배제] 3D 카드 배경(대비 저하)',
    match: ['차용/배제', '[차용]', '[배제]'],
  },
  {
    id: 'cta',
    term: 'CTA',
    full: 'Call To Action',
    group: '디자인',
    meaning: '"결제하기", "쿠폰 받기"처럼 사용자가 눌러야 하는 핵심 버튼이에요.',
    match: ['CTA'],
  },
  {
    id: 'sticky',
    term: 'Sticky CTA',
    group: '디자인',
    meaning: '스크롤해도 화면 아래(또는 위)에 붙어 따라다니는 버튼이에요. 버튼 여러 개 대신 하나로 모을 때 써요.',
    match: ['Sticky CTA', 'Sticky'],
  },
  {
    id: 'token',
    term: '디자인 토큰',
    full: 'Design token',
    group: '디자인',
    meaning: '색·글자 크기·간격 같은 값에 이름을 붙여 디자인과 개발이 같이 쓰는 것이에요. 값을 바꾸면 쓰는 곳이 한 번에 바뀌어요.',
    match: ['디자인 시스템 토큰', '토큰'],
  },
  {
    id: 'handoff',
    term: '핸드오프',
    full: 'Handoff',
    group: '디자인',
    meaning: '완성한 디자인을 개발자나 인쇄소가 바로 쓸 수 있게 규격·파일·설명을 갖춰 넘기는 일이에요.',
    match: ['핸드오프', 'Handoff'],
  },
  {
    id: 'dev-mode',
    term: 'Dev Mode',
    group: '디자인',
    meaning: 'Figma에서 개발자가 치수·색·코드 값을 바로 확인하는 보기 모드예요.',
    match: ['Dev Mode'],
  },
  {
    id: 'ready-for-dev',
    term: 'Ready for Dev',
    group: '디자인',
    meaning: '개발에 넘겨도 되는 확정본만 모아 두는 Figma 페이지예요. 작업 중인 안(WIP)과 섞지 않아요.',
    match: ['Ready for Dev'],
  },
  {
    id: 'wip',
    term: 'WIP',
    full: 'Work In Progress',
    group: '디자인',
    meaning: '아직 작업 중인 것이에요. 확정본과 구분해 두어야 잘못된 버전이 넘어가지 않아요.',
    match: ['WIP'],
  },
  {
    id: 'archive',
    term: 'Archive',
    group: '디자인',
    meaning: '탈락했거나 지난 버전을 지우지 않고 보관하는 곳이에요. 나중에 "예전 안"을 다시 찾을 때 필요해요.',
    match: ['Archive'],
  },
  {
    id: 'webp',
    term: 'WebP',
    group: '디자인',
    meaning: 'JPG·PNG보다 용량이 작은 웹 이미지 형식이에요. 페이지 로딩을 빠르게 할 때 써요.',
    match: ['WebP'],
  },
  {
    id: 'svg',
    term: 'SVG',
    full: 'Scalable Vector Graphics',
    group: '디자인',
    meaning: '확대해도 깨지지 않는 벡터 이미지 형식이에요. 아이콘·로고에 써요.',
    match: ['SVG'],
  },
  {
    id: 'contrast',
    term: '명도 대비',
    full: 'Contrast ratio',
    group: '디자인',
    meaning: '글자와 배경의 밝기 차이예요. 웹 접근성 기준(WCAG AA)은 본문 4.5:1 이상이에요.',
    match: ['명도 대비', 'WCAG'],
  },
  {
    id: 'safe-area',
    term: '안전여백',
    full: 'Safe area',
    group: '디자인',
    meaning: '잘리거나 UI에 가려지지 않도록 중요한 글자·로고를 넣지 않는 가장자리 영역이에요. 매체마다 규격이 달라요.',
    match: ['안전여백', '안전 영역', '안전영역'],
  },
  {
    id: 'clear-space',
    term: '보호 여백',
    full: 'Clear space',
    group: '디자인',
    meaning: '로고 주변에 다른 요소를 두지 않는 최소 여백이에요. 보통 로고 일부 크기(X)의 배수로 정해요.',
    match: ['보호 여백'],
  },
  {
    id: '70-20-10',
    term: '70-20-10',
    group: '디자인',
    meaning: '색을 주조색 70%, 보조색 20%, 강조색 10%로 나눠 쓰는 배색 규칙이에요.',
    match: ['70-20-10'],
  },
  {
    id: 'mockup',
    term: '목업',
    full: 'Mockup',
    group: '디자인',
    meaning: '디자인을 실제 제품·화면·패키지에 입힌 것처럼 보여 주는 합성 이미지예요.',
    match: ['목업'],
  },
  {
    id: 'lottie',
    term: '로티',
    full: 'Lottie',
    group: '디자인',
    meaning: '가볍게 재생되는 벡터 애니메이션 파일 형식이에요. 웹·앱 배너의 움직임에 써요.',
    match: ['로티'],
  },
  {
    id: 'ctr',
    term: 'CTR',
    full: 'Click-Through Rate',
    group: '디자인',
    meaning: '노출된 횟수 중 클릭된 비율이에요. 배너·광고 성과를 볼 때 써요.',
    match: ['CTR'],
  },
  {
    id: 'critique',
    term: '크리틱',
    full: 'Critique',
    group: '디자인',
    meaning: '동료·리더가 시안을 함께 보며 의견을 주는 자리예요. 추상적인 말은 구체적인 선택지로 좁혀 되묻는 게 요령이에요.',
    match: ['크리틱'],
  },
  {
    id: 'bounce',
    term: '이탈률',
    group: '디자인',
    meaning: '어떤 화면에 들어온 사람 중 다음 단계로 가지 않고 떠난 비율이에요. 낮을수록 좋아요.',
    match: ['이탈률'],
  },
  {
    id: 'conversion',
    term: '전환율',
    group: '디자인',
    meaning: '방문한 사람 중 목표 행동(구매·가입·쿠폰 사용 등)을 한 비율이에요.',
    match: ['전환율'],
  },

  /* ---------- 인쇄 ---------- */
  {
    id: 'cmyk',
    term: 'CMYK',
    group: '인쇄',
    meaning: '인쇄에 쓰는 네 가지 잉크(청록·자주·노랑·검정) 색 체계예요. 화면용 RGB로 넘기면 인쇄 색이 달라져요.',
    match: ['CMYK'],
  },
  {
    id: 'rgb',
    term: 'RGB',
    group: '인쇄',
    meaning: '빛의 삼원색(빨강·초록·파랑)으로 색을 만드는 화면용 색 체계예요.',
    match: ['RGB'],
  },
  {
    id: 'spot',
    term: '별색',
    full: 'Spot color',
    group: '인쇄',
    meaning: 'CMYK를 섞지 않고 미리 조색한 잉크 한 가지로 찍는 색이에요. 브랜드 색을 정확히 낼 때 써요.',
    match: ['별색'],
  },
  {
    id: 'bleed',
    term: '도련',
    full: 'Bleed',
    group: '인쇄',
    meaning: '재단할 때 흰 테두리가 생기지 않도록 배경을 재단선 밖으로 더 늘려 두는 여분이에요. 보통 3mm예요.',
    match: ['도련'],
  },
  {
    id: 'outline',
    term: '윤곽선 처리',
    full: 'Create Outlines',
    group: '인쇄',
    meaning: '글자를 도형으로 바꿔 인쇄소에 해당 폰트가 없어도 모양이 깨지지 않게 하는 처리예요.',
    match: ['윤곽선'],
  },
  {
    id: 'embed',
    term: '임베드',
    full: 'Embed',
    group: '인쇄',
    meaning: '이미지·폰트를 링크로 두지 않고 파일 안에 넣어 두는 것이에요. 파일을 옮겨도 빠지지 않아요.',
    match: ['임베드'],
  },
  {
    id: 'k100',
    term: 'K100',
    group: '인쇄',
    meaning: '검정 잉크(K)만 100%로 쓴 검정이에요. 작은 검은 글자를 네 가지 잉크로 찍으면 번지기 때문에 K100으로 지정해요.',
    match: ['K100'],
  },
  {
    id: 'pdfx4',
    term: 'PDF/X-4',
    group: '인쇄',
    meaning: '인쇄용으로 정해진 PDF 표준이에요. 색 정보와 폰트가 빠지지 않게 저장돼 인쇄 사고를 줄여요.',
    match: ['PDF/X-4'],
  },
  {
    id: 'proof',
    term: '감리',
    group: '인쇄',
    meaning: '인쇄 현장이나 시험 인쇄물에서 색·재단·글자가 맞게 나왔는지 직접 확인하는 일이에요.',
    match: ['감리'],
  },
  {
    id: 'format',
    term: '판형',
    group: '인쇄',
    meaning: '인쇄물의 크기와 모양이에요. 예: A4, 210×297mm.',
    match: ['판형'],
  },
  {
    id: 'band',
    term: '띠지',
    group: '인쇄',
    meaning: '상자나 책을 두르는 좁은 종이 띠예요. 짧은 문구를 넣어 메시지를 더할 때 써요.',
    match: ['띠지'],
  },

  /* ---------- 영업 ---------- */
  {
    id: 'bant',
    term: 'BANT',
    full: 'Budget · Authority · Need · Timeline',
    group: '영업',
    meaning: '살 만한 고객인지 가리는 네 가지 기준이에요. 예산이 있는지, 결정권자가 있는지, 필요가 분명한지, 도입 시기가 정해졌는지 봐요.',
    match: ['BANT'],
  },
  {
    id: 'crm',
    term: 'CRM',
    full: 'Customer Relationship Management',
    group: '영업',
    meaning: '고객·잠재 고객 정보와 영업 이력을 모아 관리하는 시스템이에요.',
    match: ['CRM'],
  },
  {
    id: 'nan',
    term: 'NaN · 빈칸',
    full: 'Not a Number',
    group: '영업',
    meaning: '값이 비어 있거나 숫자가 아닌 칸이에요. 그대로 계산하면 결과가 틀어지니 먼저 걸러 내거나 따로 확인해야 해요.',
    match: ['NaN'],
  },
  {
    id: 'cleanse',
    term: '데이터 정제',
    group: '영업',
    meaning: '빈칸·중복·오류가 있는 데이터를 걸러 내 분석할 수 있는 상태로 만드는 일이에요.',
    match: ['데이터 정제', '더티 데이터'],
  },
  {
    id: 'margin',
    term: '마진율',
    full: 'Margin',
    group: '영업',
    meaning: '판매가 중 이익이 차지하는 비율이에요. (판매가 − 원가) ÷ 판매가 × 100으로 계산해요.',
    example: '원가 5,200만 원을 7,600만 원에 팔면 (7,600 − 5,200) ÷ 7,600 = 31.6%',
    match: ['마진율', '목표 마진'],
  },
  {
    id: 'roi',
    term: 'ROI',
    full: 'Return On Investment',
    group: '영업',
    meaning: '쓴 돈 대비 얼마나 벌었는지 보는 비율이에요. 순 판촉 ROI는 (행사 매출 − 행사비) ÷ 행사비 × 100이에요.',
    match: ['ROI'],
  },
  {
    id: 'promo',
    term: '판촉',
    group: '영업',
    meaning: '할인·사은품·진열 지원처럼 매출을 올리려고 거래처에 비용을 들이는 활동이에요.',
    match: ['판촉'],
  },
  {
    id: 'stockout',
    term: '결품률',
    group: '영업',
    meaning: '팔아야 할 상품이 매장에 없어 못 판 비율이에요. 높으면 거래처가 이탈할 위험이 커요.',
    match: ['결품률', '결품'],
  },
  {
    id: 'slow-moving',
    term: '저회전',
    group: '영업',
    meaning: '재고가 잘 팔리지 않아 창고에 오래 머무는 상태예요. 다른 곳으로 돌려 쓸 여유 재고가 돼요.',
    match: ['저회전'],
  },
  {
    id: 'tco',
    term: 'TCO',
    full: 'Total Cost of Ownership',
    group: '영업',
    meaning: '구매가뿐 아니라 설치·운영·유지보수까지 합친 총 소유 비용이에요. 싼 경쟁사보다 비싸도 TCO가 낮다면 설득 근거가 돼요.',
    match: ['TCO'],
  },
  {
    id: 'walkaway',
    term: 'Walk-away',
    full: '협상 결렬선',
    group: '영업',
    meaning: '이 아래로는 계약하지 않겠다고 미리 정해 둔 양보 한계선이에요.',
    match: ['Walk-away'],
  },
  {
    id: 'plan-b',
    term: '플랜 B',
    group: '영업',
    meaning: '첫 제안이 받아들여지지 않을 때 내놓을 대안이에요. 미리 준비해 두면 협상에서 밀리지 않아요.',
    match: ['플랜 B'],
  },
  {
    id: 'pay-for-performance',
    term: '성과연동 계약',
    group: '영업',
    meaning: '정해진 금액 대신 실제 성과(매출·판매량)에 따라 지원금이나 대가가 달라지는 계약이에요.',
    match: ['성과연동'],
  },
  {
    id: 'sku',
    term: 'SKU',
    full: 'Stock Keeping Unit',
    group: '영업',
    meaning: '재고를 관리하는 가장 작은 상품 단위예요. 같은 상품도 맛·용량이 다르면 SKU가 달라요.',
    match: ['SKU'],
  },
  {
    id: 'md',
    term: 'MD',
    full: 'Merchandiser',
    group: '영업',
    meaning: '유통사에서 어떤 상품을 얼마나, 어디에 진열해 팔지 정하는 담당자예요.',
    match: ['MD'],
  },
  {
    id: 'erp',
    term: 'ERP',
    full: 'Enterprise Resource Planning',
    group: '영업',
    meaning: '주문·재고·회계 같은 회사 업무 데이터를 한 시스템으로 관리하는 전산이에요.',
    match: ['ERP'],
  },
  {
    id: 'b2b',
    term: 'B2B',
    full: 'Business to Business',
    group: '영업',
    meaning: '개인이 아니라 기업을 고객으로 파는 거래예요. 결정권자가 여럿이고 계약 기간이 길어요.',
    match: ['B2B'],
  },
]

/* ---------- Finding the terms in a text ---------- */

interface Matcher {
  regex: RegExp
  /** The entry for each spelling, lower-cased. */
  bySpelling: Map<string, GlossaryEntry>
}

let matcher: Matcher | null = null

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function getMatcher(): Matcher {
  if (matcher) return matcher
  const bySpelling = new Map<string, GlossaryEntry>()
  for (const entry of GLOSSARY) for (const m of entry.match) bySpelling.set(m.toLowerCase(), entry)
  // Longest spelling first, so "Sticky CTA" wins over "CTA" and "Gate 1" over "Gate"
  const spellings = [...new Set(GLOSSARY.flatMap((e) => e.match))].sort((a, b) => b.length - a.length)
  const parts = spellings.map((s) => {
    const source = escapeRegExp(s)
    // Latin-letter spellings only count as whole words ("PM" not inside "NPM", "QA" not in "QAT")
    return /^[A-Za-z]/.test(s) ? `(?<![A-Za-z0-9])${source}(?![A-Za-z0-9])` : source
  })
  matcher = { regex: new RegExp(parts.join('|'), 'g'), bySpelling }
  return matcher
}

export type GlossaryPiece = string | { text: string; entry: GlossaryEntry }

/**
 * The text cut into plain pieces and glossary terms. Each term is marked the first time it
 * appears in this text only, so a paragraph is not covered in underlines.
 */
export function splitGlossary(text: string, alreadyMarked?: Set<string>): GlossaryPiece[] {
  const { regex, bySpelling } = getMatcher()
  const marked = alreadyMarked ?? new Set<string>()
  const pieces: GlossaryPiece[] = []
  let last = 0
  regex.lastIndex = 0
  for (let m = regex.exec(text); m; m = regex.exec(text)) {
    const entry = bySpelling.get(m[0].toLowerCase())
    if (!entry || marked.has(entry.id)) continue
    marked.add(entry.id)
    if (m.index > last) pieces.push(text.slice(last, m.index))
    pieces.push({ text: m[0], entry })
    last = m.index + m[0].length
  }
  if (last < text.length) pieces.push(text.slice(last))
  return pieces
}

/** The glossary entries a set of texts uses, in glossary order. */
export function glossaryTermsIn(texts: string[]): GlossaryEntry[] {
  const found = new Set<string>()
  const { regex, bySpelling } = getMatcher()
  for (const text of texts) {
    regex.lastIndex = 0
    for (let m = regex.exec(text); m; m = regex.exec(text)) {
      const entry = bySpelling.get(m[0].toLowerCase())
      if (entry) found.add(entry.id)
    }
  }
  return GLOSSARY.filter((e) => found.has(e.id))
}

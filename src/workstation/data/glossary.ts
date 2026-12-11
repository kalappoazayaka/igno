/*
 * Workplace terms the tasks use, explained in a line or two. The page underlines them where
 * they appear (GlossaryText) and shows the explanation when the term is pointed at or tapped.
 * Only terms that really appear in the tracks' texts are listed; the match patterns are kept
 * narrow so everyday words are not underlined by accident.
 */

export type GlossaryGroup = '공통' | '디자인' | '인쇄' | '영업' | '경영·사무' | '마케팅·광고'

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
  /* ---------- 경영·사무 ---------- */
  {
    id: 'three-way',
    term: '3-Way Match',
    group: '경영·사무',
    meaning: '지급 전에 발주서(PO)·입고·검수(GR)·세금계산서(IV) 세 문서의 금액·수량·사업자번호·날짜를 서로 맞춰 보는 확인이에요. 하나라도 다르면 돈을 내보내지 않아요.',
    example: 'PO 350만 원인데 세금계산서가 385만 원이면 지급 보류.',
    match: ['3-Way Match', '3-Way'],
  },
  {
    id: 'po-gr-iv',
    term: 'PO · GR · IV',
    full: 'Purchase Order · Goods Receipt · Invoice',
    group: '경영·사무',
    meaning: 'PO는 거래처에 보내는 발주서, GR은 물건·용역을 받고 확인한 검수 기록, IV는 거래처가 보낸 세금계산서(청구서)예요.',
    match: ['PO', 'GR', 'IV'],
  },
  {
    id: 'hold',
    term: 'Hold (지급 보류)',
    group: '경영·사무',
    meaning: '증빙이 맞지 않아 돈을 내보내지 않고 멈춰 두는 처리예요. 이유가 풀리면 다시 지급해요.',
    match: ['Hold'],
  },
  {
    id: 'supply-value',
    term: '공급가액',
    group: '경영·사무',
    meaning: '부가세를 빼고 물건·용역 자체의 값만 적은 금액이에요. 가산세는 보통 공급가액을 기준으로 계산해요.',
    example: '공급가액 200만 원 + 부가세 20만 원 = 합계 220만 원',
    match: ['공급가액'],
  },
  {
    id: 'tax-invoice',
    term: '세금계산서',
    group: '경영·사무',
    meaning: '사업자끼리 거래할 때 파는 쪽이 발급하는 법정 증빙이에요. 공급한 달의 다음 달 10일까지 전자로 발급해야 해요.',
    match: ['전자세금계산서', '세금계산서'],
  },
  {
    id: 'penalty-tax',
    term: '가산세',
    group: '경영·사무',
    meaning: '세법상 기한이나 의무를 어겼을 때 원래 세금에 더 붙는 벌칙성 세금이에요. 세금계산서 지연발급은 공급가액의 1%예요.',
    example: '공급가액 200만 원 × 1% = 2만 원',
    match: ['지연발급 가산세', '가산세'],
  },
  {
    id: 'nondeductible',
    term: '매입세액 불공제',
    group: '경영·사무',
    meaning: '산 물건의 부가세를 돌려받지(공제받지) 못하는 경우예요. 거래처 선물 같은 접대비, 업무용이 아닌 소형 승용차 등이 해당해요.',
    match: ['매입세액 불공제', '불공제'],
  },
  {
    id: 'entertainment',
    term: '접대비',
    group: '경영·사무',
    meaning: '거래처와 관계를 위해 쓴 식사·선물 비용이에요. 거래처명과 목적을 남겨야 하고 부가세는 공제받지 못해요.',
    match: ['접대비'],
  },
  {
    id: 'withholding',
    term: '원천세',
    group: '경영·사무',
    meaning: '회사가 급여 등을 줄 때 세금을 미리 떼어 두었다가 대신 내는 세금이에요. 지급한 달의 다음 달 10일까지 신고·납부해요.',
    match: ['원천세'],
  },
  {
    id: 'voucher',
    term: '전표',
    group: '경영·사무',
    meaning: '돈이 들고 난 거래를 장부에 올리기 위해 쓰는 기록 한 장이에요. 전표를 쓰는 일을 "기표"라고 해요.',
    match: ['전표'],
  },
  {
    id: 'posting',
    term: '기표 · 미기표',
    group: '경영·사무',
    meaning: '기표는 거래를 전표로 장부에 올리는 일, 미기표는 거래가 있었는데 아직 장부에 올리지 않은 상태예요.',
    match: ['미기표', '기표'],
  },
  {
    id: 'journal',
    term: '분개',
    group: '경영·사무',
    meaning: '거래 하나를 차변·대변 두 쪽으로 나눠 기록하는 회계 방식이에요. 잘못 적은 것은 수정 분개로 고쳐요.',
    match: ['수정 분개', '분개'],
  },
  {
    id: 'cutoff',
    term: 'Cut-off (결산 마감)',
    group: '경영·사무',
    meaning: '이번 달 장부를 닫기 전에 이번 달 거래가 빠짐없이, 정확한 금액으로 들어왔는지 확인하는 단계예요.',
    match: ['Cut-off'],
  },
  {
    id: 'closing',
    term: '결산',
    group: '경영·사무',
    meaning: '한 달·한 해의 장부를 마감하고 손익을 확정하는 일이에요.',
    match: ['결산'],
  },
  {
    id: 'period',
    term: '기간귀속',
    group: '경영·사무',
    meaning: '비용이나 매출이 실제로 생긴 달에 장부에 들어가야 한다는 원칙이에요. 11월에 쓴 돈은 11월 비용이에요.',
    match: ['기간귀속'],
  },
  {
    id: 'misc-loss',
    term: '잡손실',
    group: '경영·사무',
    meaning: '다른 계정에 넣기 어려운 작은 손실을 모아 두는 계정이에요. 원인을 모르는 차액을 여기 넣으면 문제가 숨겨져요.',
    match: ['잡손실'],
  },
  {
    id: 'biz-no',
    term: '사업자번호',
    group: '경영·사무',
    meaning: '사업자마다 붙는 10자리 등록번호예요. 세금계산서의 번호가 거래처 등록 번호와 한 자리라도 다르면 확인해야 해요.',
    match: ['사업자번호'],
  },
  {
    id: 'account',
    term: '계정과목',
    group: '경영·사무',
    meaning: '거래를 성격별로 나누는 이름표예요. 예: 소모품비, 접대비, 지급임차료.',
    match: ['계정과목'],
  },
  {
    id: 'rent-exp',
    term: '지급임차료',
    group: '경영·사무',
    meaning: '사무실·장비 등을 빌려 쓰고 내는 비용의 계정 이름이에요.',
    match: ['지급임차료'],
  },
  {
    id: 'budget-code',
    term: '예산코드',
    group: '경영·사무',
    meaning: '비용을 어느 부서·사업의 예산에서 쓰는지 표시하는 코드예요. Cost Center라고도 해요.',
    match: ['예산코드', 'Cost Center'],
  },
  {
    id: 'hometax',
    term: '홈택스',
    group: '경영·사무',
    meaning: '국세청의 온라인 세무 신고·납부 사이트예요.',
    match: ['홈택스'],
  },
  {
    id: 'plan-actual',
    term: 'Plan vs Actual',
    group: '경영·사무',
    meaning: '계획(Plan)과 실적(Actual)을 나란히 놓고 차이를 보는 분석이에요. 차이 = 실적 − 계획.',
    match: ['Plan vs Actual'],
  },
  {
    id: 'variance',
    term: 'Variance (차이)',
    group: '경영·사무',
    meaning: '계획과 실적의 차이예요. 차이율은 차이 ÷ 계획 × 100으로 구하고, 왜 생겼는지 원인으로 나눠 설명해요.',
    match: ['Variance', '차이율'],
  },
  {
    id: 'yoy',
    term: 'YoY · MoM',
    full: 'Year over Year · Month over Month',
    group: '경영·사무',
    meaning: 'YoY는 작년 같은 달과, MoM은 지난달과 비교한 증감이에요.',
    match: ['YoY', 'MoM'],
  },
  {
    id: 'roas',
    term: 'ROAS',
    full: 'Return On Ad Spend',
    group: '경영·사무',
    meaning: '광고비 1원으로 매출이 얼마나 났는지 보는 비율이에요. 광고 매출 ÷ 광고비 × 100.',
    example: '광고비 60에 매출 252면 ROAS 420%',
    match: ['ROAS'],
  },
  {
    id: 'sga',
    term: '판관비',
    group: '경영·사무',
    meaning: '판매비와 관리비. 급여·광고비·임차료처럼 물건을 만드는 데 직접 들지 않는 운영 비용이에요.',
    match: ['판관비'],
  },
  {
    id: 'cogs',
    term: '매출원가',
    group: '경영·사무',
    meaning: '팔린 물건·서비스를 만드는 데 직접 든 비용이에요.',
    match: ['매출원가'],
  },
  {
    id: 'op-income',
    term: '영업이익',
    group: '경영·사무',
    meaning: '매출에서 매출원가와 판관비를 뺀, 본업으로 번 이익이에요.',
    match: ['영업이익'],
  },
  {
    id: 'aov',
    term: '객단가',
    group: '경영·사무',
    meaning: '고객 한 명(한 건)이 평균적으로 쓰는 금액이에요.',
    match: ['객단가'],
  },
  {
    id: 'deferral',
    term: '이연',
    group: '경영·사무',
    meaning: '이번 달에 잡힐 매출·비용이 다음 달 이후로 넘어가는 것이에요. 일시적인 차이로 봐요.',
    match: ['이연분', '이연'],
  },
  {
    id: 'rolling',
    term: '롤링 포캐스트',
    full: 'Rolling Forecast',
    group: '경영·사무',
    meaning: '실적이 나올 때마다 남은 기간의 전망을 다시 세우는 방식이에요.',
    match: ['롤링 포캐스트', 'Rolling Forecast'],
  },
  {
    id: 'scenario',
    term: 'Best/Base/Worst',
    group: '경영·사무',
    meaning: '잘될 때·보통일 때·나쁠 때 세 가지 경우로 전망을 나눠 보는 시나리오예요.',
    match: ['Best/Base/Worst'],
  },
  {
    id: 'topdown',
    term: 'Top-Down · Bottom-Up',
    group: '경영·사무',
    meaning: 'Top-Down은 경영진이 위에서 정한 목표·한도, Bottom-Up은 각 부서가 아래에서 올린 요구예요. 예산은 둘 사이를 조율해 정해요.',
    match: ['Top-Down', 'Bottom-Up'],
  },
  {
    id: 'exec-summary',
    term: 'Executive Summary',
    group: '경영·사무',
    meaning: '경영진이 1분 안에 읽고 결정할 수 있게 결론·근거·요청만 담은 1페이지 요약이에요.',
    match: ['Executive Summary'],
  },
  {
    id: '4ins',
    term: '4대보험',
    group: '경영·사무',
    meaning: '국민연금·건강보험·고용보험·산재보험. 입사·퇴사가 생기면 회사가 신고해야 해요.',
    match: ['4대보험'],
  },
  {
    id: 'acq-loss',
    term: '자격취득 · 상실신고',
    group: '경영·사무',
    meaning: '입사자는 4대보험 자격취득신고, 퇴사자는 자격상실신고를 해요. 사유가 생긴 달의 다음 달 15일까지예요.',
    match: ['자격취득신고', '자격상실신고', '취득신고', '상실신고'],
  },
  {
    id: 'edi',
    term: 'EDI',
    group: '경영·사무',
    meaning: '4대보험 신고를 온라인으로 처리하는 공단 전산이에요.',
    match: ['EDI'],
  },
  {
    id: 'prorate',
    term: '일할계산',
    group: '경영·사무',
    meaning: '한 달을 다 일하지 않은 사람의 급여를 일한 날 수만큼 나눠 계산하는 것이에요.',
    example: '월급 300만 원, 11월 18~30일(13일) 근무 → 300만 × 13 ÷ 30',
    match: ['일할계산'],
  },
  {
    id: 'calendar-day',
    term: '역일 기준',
    group: '경영·사무',
    meaning: '주말·휴일을 빼지 않고 달력 날짜 그대로 세는 방식이에요. 11월은 30일로 나눠요.',
    match: ['역일 기준', '역일'],
  },
  {
    id: 'retro',
    term: '소급분',
    group: '경영·사무',
    meaning: '지난 기간에 받았어야 할 돈을 나중 급여에 더해 주는 몫이에요.',
    match: ['소급분', '소급'],
  },
  {
    id: 'settlement',
    term: '금품청산',
    group: '경영·사무',
    meaning: '퇴직자에게 줄 급여·연차수당·퇴직금을 모두 정리해 지급하는 것이에요. 근로기준법상 퇴직 후 14일 안에 해야 해요.',
    match: ['금품청산'],
  },
  {
    id: 'ordinary-wage',
    term: '통상임금',
    group: '경영·사무',
    meaning: '정해진 근로에 대해 매달 고정으로 주는 임금이에요. 연차수당·연장수당 계산의 기준이 돼요.',
    example: '시간당 통상임금 = 월 통상임금 ÷ 월 소정근로시간(보통 209시간)',
    match: ['통상임금'],
  },
  {
    id: 'leave-pay',
    term: '연차수당',
    group: '경영·사무',
    meaning: '쓰지 못한 연차휴가를 돈으로 받는 것이에요. 1일 통상임금 × 남은 연차 일수.',
    match: ['연차수당'],
  },
  {
    id: 'irp',
    term: 'IRP',
    full: 'Individual Retirement Pension',
    group: '경영·사무',
    meaning: '퇴직금을 받는 개인 퇴직연금 계좌예요. 퇴직금은 IRP로 이체하는 것이 원칙이에요.',
    match: ['IRP'],
  },
  {
    id: 'nda',
    term: 'NDA',
    full: 'Non-Disclosure Agreement',
    group: '경영·사무',
    meaning: '회사 기밀을 밖으로 알리지 않겠다는 비밀유지서약서예요. 입사할 때 받아요.',
    match: ['NDA'],
  },
  {
    id: 'payroll',
    term: '급여대장',
    group: '경영·사무',
    meaning: '직원별 급여·공제·실지급액을 적은 장부예요. 주민번호·계좌가 들어 있어 보안이 중요해요.',
    match: ['급여대장'],
  },
  {
    id: 'payslip',
    term: '임금명세서',
    group: '경영·사무',
    meaning: '급여를 줄 때 함께 주는 명세서예요. 임금 구성항목·계산방법·공제내역을 꼭 적어야 해요.',
    match: ['임금명세서'],
  },
  {
    id: 'separation-cert',
    term: '이직확인서',
    group: '경영·사무',
    meaning: '퇴사자가 실업급여를 받을 때 필요한 서류로, 요청이 있으면 10일 안에 처리해요.',
    match: ['이직확인서'],
  },
  {
    id: 'draft-doc',
    term: '기안서',
    group: '경영·사무',
    meaning: '일을 시작하기 전에 왜 하는지, 일정과 대략의 예산을 적어 방향을 승인받는 문서예요.',
    match: ['기안서'],
  },
  {
    id: 'approval-doc',
    term: '품의서',
    group: '경영·사무',
    meaning: '돈을 쓰거나 계약하기 직전에 거래처·견적 비교·확정 금액·조건을 적어 최종 허락을 받는 문서예요.',
    match: ['품의서', '품의'],
  },
  {
    id: 'expense-doc',
    term: '지출결의서',
    group: '경영·사무',
    meaning: '결제한 뒤 증빙(세금계산서·영수증)을 붙여 실제 지급·전표 처리를 요청하는 문서예요.',
    match: ['지출결의서'],
  },
  {
    id: 'delegation',
    term: '위임전결',
    group: '경영·사무',
    meaning: '금액 등에 따라 대표이사 대신 팀장·본부장이 최종 결재하도록 정한 사내 규정이에요. 예: 100만 원 미만 팀장, 500만 원 미만 본부장.',
    match: ['위임전결', '전결'],
  },
  {
    id: 'approval-line',
    term: '결재선',
    group: '경영·사무',
    meaning: '문서가 누구를 거쳐 누구에게 최종 승인받는지 정한 순서예요.',
    match: ['결재선'],
  },
  {
    id: 'cooperation',
    term: '합의 · 협조',
    group: '경영·사무',
    meaning: '결재 순서와 별개로 전문 부서의 검토를 받는 단계예요. 계약은 법무팀, 예산 지출은 재무팀, 인사 발령은 HR팀 합의가 필요해요.',
    match: ['합의부서', '합의선'],
  },
  {
    id: 'proxy-approval',
    term: '대결 · 후결',
    group: '경영·사무',
    meaning: '대결은 결재권자가 없을 때 정해 둔 대리인이 결재하고 나중에 보고하는 것, 후결은 화재·서버 장애 같은 긴급 상황에 먼저 처리하고 나중에 결재받는 것이에요.',
    match: ['대결', '후결'],
  },
  {
    id: 'submit-approval',
    term: '상신',
    group: '경영·사무',
    meaning: '작성한 문서를 결재 받으려고 윗사람에게 올리는 것이에요. 반려된 뒤 다시 올리면 재상신이에요.',
    match: ['재상신', '상신'],
  },
  {
    id: 'reject',
    term: '반려',
    group: '경영·사무',
    meaning: '결재권자가 문서를 승인하지 않고 돌려보내는 일이에요.',
    match: ['반려'],
  },
  {
    id: 'explain',
    term: '소명',
    group: '경영·사무',
    meaning: '왜 그렇게 했는지 이유와 증빙을 대어 설명하는 것이에요.',
    match: ['소명'],
  },
  {
    id: 'clawback',
    term: '환수',
    group: '경영·사무',
    meaning: '잘못 나간 돈을 다시 돌려받는 걸 말해요.',
    match: ['환수'],
  },
  {
    id: 'exception-form',
    term: '사유서',
    group: '경영·사무',
    meaning: '규정상 예외로 처리해야 할 때 그 이유를 적어 내는 문서예요. 예: 휴일 사용 사유서.',
    match: ['사유서'],
  },
  {
    id: 'seal',
    term: '인감',
    group: '경영·사무',
    meaning: '회사의 공식 도장이에요. 결재 확인과 인감관리대장 기록 뒤에만 찍고, 백지에 미리 찍어 주면 안 돼요.',
    match: ['인감관리대장', '법인인감', '인감'],
  },
  {
    id: 'retention',
    term: '보존연한',
    group: '경영·사무',
    meaning: '법이나 규정상 문서를 버리지 않고 보관해야 하는 기간이에요. 예: 상업장부 10년, 전표 5년, 근로계약서 3년.',
    match: ['보존연한'],
  },
  {
    id: 'commercial-books',
    term: '상업장부',
    group: '경영·사무',
    meaning: '회계장부와 대차대조표처럼 상법상 10년 보관해야 하는 장부예요.',
    match: ['상업장부'],
  },
  {
    id: 'offshore',
    term: '역외거래',
    group: '경영·사무',
    meaning: '해외 업체와 한 거래예요. 관련 세무 증빙은 7년 보관해요.',
    match: ['역외거래'],
  },
  {
    id: 'destroy-cert',
    term: '파기확인서',
    group: '경영·사무',
    meaning: '문서를 전문 업체가 파쇄했음을 확인해 주는 서류예요. 폐기 품의와 함께 보관해요.',
    match: ['파기확인서'],
  },

  /* ---------- 마케팅·광고 ---------- */
  {
    id: 'utm',
    term: 'UTM',
    full: 'Urchin Tracking Module',
    group: '마케팅·광고',
    meaning: '광고 링크 끝에 붙이는 꼬리표예요. 어느 매체·캠페인에서 들어온 방문인지 GA4가 알아볼 수 있게 해요.',
    example: '?utm_source=instagram&utm_medium=paid_social&utm_campaign=202612_win26_promo',
    match: ['UTM', 'utm_source', 'utm_medium', 'utm_campaign'],
  },
  {
    id: 'ga4',
    term: 'GA4',
    full: 'Google Analytics 4',
    group: '마케팅·광고',
    meaning: '웹사이트·앱 방문과 구매를 집계하는 구글의 분석 도구예요. UTM 값을 보고 방문이 어디서 왔는지 나눠요.',
    match: ['GA4'],
  },
  {
    id: 'gtm',
    term: 'GTM',
    full: 'Google Tag Manager',
    group: '마케팅·광고',
    meaning: '구매·장바구니 같은 행동을 광고 매체에 알려 주는 태그를 한곳에서 관리하는 도구예요. 여기 설정이 틀리면 전환이 잘못 세어져요.',
    match: ['GTM'],
  },
  {
    id: 'not-set',
    term: '(not set) · Direct',
    group: '마케팅·광고',
    meaning: 'GA4가 방문 출처를 알아보지 못할 때 붙는 이름이에요. UTM이 빠지거나 틀리면 광고로 들어온 방문이 여기로 섞여요.',
    match: ['(not set)', 'Direct / (none)'],
  },
  {
    id: 'cpa',
    term: 'CPA',
    full: 'Cost Per Action',
    group: '마케팅·광고',
    meaning: '구매 같은 전환 한 건을 얻는 데 든 광고비예요. 광고비 ÷ 전환수.',
    example: '562,500원으로 18건이면 CPA 31,250원',
    match: ['CPA'],
  },
  {
    id: 'cpc',
    term: 'CPC',
    full: 'Cost Per Click',
    group: '마케팅·광고',
    meaning: '광고 클릭 한 번에 든 비용이에요. 예산을 CPC로 나누면 예상 클릭수가 나와요.',
    match: ['CPC'],
  },
  {
    id: 'cvr',
    term: 'CVR',
    full: 'Conversion Rate',
    group: '마케팅·광고',
    meaning: '클릭한 사람 중 구매 같은 전환까지 간 비율이에요. 클릭수 × CVR = 전환수.',
    match: ['CVR'],
  },
  {
    id: 'breakeven-roas',
    term: '손익분기 ROAS',
    group: '마케팅·광고',
    meaning: '이 ROAS보다 낮으면 광고로 판 만큼 손해가 나는 선이에요. 매출총이익률로 거꾸로 계산해요.',
    example: '이익률 40%면 손익분기 ROAS 250%',
    match: ['손익분기 ROAS'],
  },
  {
    id: 'primary-conversion',
    term: '기본 전환 · 보조 전환',
    group: '마케팅·광고',
    meaning: '기본 전환은 입찰 알고리즘이 목표로 삼는 행동, 보조 전환은 참고로만 보는 행동이에요. 장바구니는 보조로 두고 구매만 기본으로 둬요.',
    match: ['기본 전환', '보조 전환'],
  },
  {
    id: 'learning-phase',
    term: '학습 단계',
    full: 'Learning Phase',
    group: '마케팅·광고',
    meaning: 'Meta 광고 세트가 성과가 좋은 대상을 찾아가는 기간이에요. 마지막 대폭 수정 뒤 약 7일 안에 전환 50건이 쌓이면 끝나요. 그 전에 크게 바꾸면 다시 시작돼요.',
    match: ['학습 단계', '학습 제한', 'Learning Limited'],
  },
  {
    id: 'dda',
    term: 'DDA',
    full: 'Data-Driven Attribution',
    group: '마케팅·광고',
    meaning: '구매까지 거친 여러 광고에 기여한 만큼 성과를 나눠 주는 방식이에요. 마지막 클릭만 보면 처음 브랜드를 알린 광고가 낮게 보여요.',
    match: ['DDA'],
  },
  {
    id: 'last-click',
    term: '마지막 클릭',
    full: 'Last Click',
    group: '마케팅·광고',
    meaning: '구매 직전에 클릭한 광고 하나에 성과를 전부 주는 기여 방식이에요.',
    match: ['마지막 클릭'],
  },
  {
    id: 'funnel',
    term: '퍼널',
    full: 'Funnel',
    group: '마케팅·광고',
    meaning: '알게 되고(상단), 비교하고(중단), 사는(하단) 고객의 단계예요. 단계마다 맡는 광고가 달라요.',
    match: ['상단 퍼널', '퍼널'],
  },
  {
    id: 'frequency',
    term: '빈도',
    full: 'Frequency',
    group: '마케팅·광고',
    meaning: '한 사람이 같은 광고를 평균 몇 번 봤는지예요. 너무 높아지면 지루해져 CTR이 떨어져요.',
    match: ['빈도'],
  },
  {
    id: 'retargeting',
    term: '리타겟팅',
    full: 'Retargeting',
    group: '마케팅·광고',
    meaning: '사이트에 왔다 간 사람에게 다시 광고를 보여 주는 방식이에요.',
    match: ['리타겟팅'],
  },
  {
    id: 'ugc',
    term: 'UGC',
    full: 'User-Generated Content',
    group: '마케팅·광고',
    meaning: '고객이 직접 만든 후기·사진·영상이에요. 광고 소재로 쓰면 믿음이 커져요.',
    match: ['UGC'],
  },
  {
    id: 'usp',
    term: 'USP',
    full: 'Unique Selling Proposition',
    group: '마케팅·광고',
    meaning: '경쟁 상품과 다른, 이 상품만의 사는 이유예요.',
    match: ['USP'],
  },
  {
    id: 'smp',
    term: 'SMP',
    full: 'Single-Minded Proposition',
    group: '마케팅·광고',
    meaning: '브리프에 적는 단 하나의 핵심 메시지예요. 소재가 여러 개여도 모두 이 말을 해요.',
    match: ['SMP'],
  },
  {
    id: 'mandatories',
    term: '필수 고지사항',
    full: 'Mandatories',
    group: '마케팅·광고',
    meaning: '광고에 꼭 넣어야 하는 문구예요. 유료광고 표시, 할인 조건, 심의필 번호 같은 것.',
    match: ['필수 고지사항'],
  },
  {
    id: 'ad-law',
    term: '표시광고법',
    group: '마케팅·광고',
    meaning: '거짓·과장, 소비자를 속이는 광고, 부당한 비교·비방 광고를 막는 법이에요. "최초·1위·100%"는 실증 자료가 있어야 써요.',
    match: ['표시광고법'],
  },
  {
    id: 'superlative',
    term: '최상급 표현',
    group: '마케팅·광고',
    meaning: '"최초", "유일", "1위", "100%"처럼 가장 뛰어나다고 단정하는 표현이에요. 조사기관·기간·표본이 있는 근거가 없으면 쓸 수 없어요.',
    match: ['최상급 표현', '최상급'],
  },
  {
    id: 'backdoor-ad',
    term: '뒷광고',
    group: '마케팅·광고',
    meaning: '대가를 받고 만든 콘텐츠인데 협찬 사실을 숨기거나 알아보기 어렵게 표시한 광고예요. 공정위 지침상 제목이나 첫 부분에 밝혀야 해요.',
    match: ['뒷광고', '경제적 이해관계'],
  },
  {
    id: 'karb',
    term: 'KARB · 심의필',
    group: '마케팅·광고',
    meaning: '한국광고자율심의기구의 사전 심의와 통과 표시예요. 심의받은 내용과 다르게 바꿔 집행하면 안 되고, 바꾸려면 수정심의를 받아요.',
    match: ['KARB', '심의필', '수정심의'],
  },
  {
    id: 'affiliate',
    term: '어필리에이트',
    full: 'Affiliate',
    group: '마케팅·광고',
    meaning: '판매가 일어나면 수수료를 받는 링크예요. 이것도 대가라서 협찬 표시를 해야 해요.',
    match: ['어필리에이트'],
  },
  {
    id: 'vtr',
    term: 'VTR',
    full: 'View-Through Rate',
    group: '마케팅·광고',
    meaning: '영상을 끝까지 본 비율이에요. 조회수보다 관심의 깊이를 잘 보여 줘요.',
    match: ['VTR', '완시청률'],
  },
  {
    id: 'holdout',
    term: '대조군 · Holdout',
    group: '마케팅·광고',
    meaning: '일부러 메시지를 보내지 않는 고객 묶음이에요. 받은 쪽과 비교해야 메시지 때문에 늘어난 구매를 알 수 있어요.',
    example: '8,000명 중 800명(10%)은 보내지 않음',
    match: ['대조군', 'Holdout'],
  },
  {
    id: 'lift',
    term: 'Lift · 증분',
    full: 'Incremental Lift',
    group: '마케팅·광고',
    meaning: '메시지를 받은 그룹의 전환율에서 받지 않은 그룹의 전환율을 뺀 값이에요. 이만큼이 메시지의 순수 효과예요.',
    example: '6.0% - 4.0% = 2.0%p',
    match: ['Lift', '증분'],
  },
  {
    id: 'night-consent',
    term: '야간 수신 동의',
    group: '마케팅·광고',
    meaning: '21:00부터 다음 날 08:00 사이에 광고성 메시지를 받겠다는 별도 동의예요. 일반 마케팅 동의와 따로 받아요.',
    match: ['야간 수신 동의', '야간 동의'],
  },
  {
    id: 'optout',
    term: '수신거부',
    group: '마케팅·광고',
    meaning: '광고 메시지를 그만 받겠다는 고객의 의사예요. 등록한 고객에게는 바로 보내지 말아야 하고, 메시지마다 무료로 거부하는 방법을 넣어요.',
    match: ['수신거부'],
  },
  {
    id: 'freq-cap',
    term: 'Frequency Cap',
    group: '마케팅·광고',
    meaning: '한 고객에게 하루·한 주에 보낼 수 있는 메시지 수의 상한이에요.',
    match: ['Frequency Cap', '빈도 제한'],
  },
  {
    id: 'deeplink',
    term: '딥링크',
    full: 'Deep Link',
    group: '마케팅·광고',
    meaning: '앱의 첫 화면이 아니라 특정 화면(장바구니 등)으로 바로 여는 링크예요.',
    match: ['딥링크'],
  },
  {
    id: 'fallback',
    term: 'Fallback (기본값)',
    group: '마케팅·광고',
    meaning: '개인화 변수가 비었을 때 대신 보여 줄 값이에요. "#{고객명}님" 대신 "고객님".',
    match: ['Fallback'],
  },
  {
    id: 'rfp',
    term: 'RFP',
    full: 'Request For Proposal',
    group: '마케팅·광고',
    meaning: '광고주가 대행사에 보내는 제안 요청서예요. 목표·예산·일정·타깃이 들어 있어요.',
    match: ['RFP'],
  },
  {
    id: 'media-plan',
    term: '미디어 플랜',
    full: 'Media Plan',
    group: '마케팅·광고',
    meaning: '매체별 예산과 예상 노출·클릭·전환을 정리한 집행 계획이에요. 여러 매체를 섞은 배분을 미디어 믹스라고 해요.',
    match: ['미디어 플랜', '미디어 믹스'],
  },
  {
    id: 'postbuy',
    term: 'Post-Buy',
    group: '마케팅·광고',
    meaning: '캠페인이 끝난 뒤 계획 대비 실제 집행과 성과를 정리하는 사후 리포트예요.',
    match: ['Post-Buy'],
  },
  {
    id: 'actual-spend',
    term: '실집행',
    group: '마케팅·광고',
    meaning: '매체사가 확정한, 실제로 쓴 광고비예요. 미리 잡아 둔 부킹 금액과 다를 수 있어 정산은 실집행 기준으로 해요.',
    match: ['실집행', '부킹 금액'],
  },
  {
    id: 'crosscheck',
    term: '2인 크로스체크',
    full: 'Double Check',
    group: '마케팅·광고',
    meaning: '광고를 켜기 전 타깃·예산·기간·URL·UTM을 두 사람이 따로 확인하는 절차예요.',
    match: ['크로스체크'],
  },
  {
    id: 'landing',
    term: '랜딩페이지',
    full: 'Landing Page',
    group: '마케팅·광고',
    meaning: '광고를 누르면 처음 열리는 페이지예요. 품절이거나 오류(404)가 나면 광고비만 나가요.',
    match: ['랜딩페이지', '랜딩'],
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

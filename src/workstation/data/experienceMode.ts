import { DESIGNER_TRACKS } from '@/workstation/data/scenarios'
import type { TrackCategory } from '@/workstation/types/simulation'

export type ExperienceRoleId = TrackCategory

export interface ExperienceChoice {
  id: string
  title: string
  detail: string
  styleTag: string
  reaction: string
  roleTakeaway: string
}

export interface ExperienceScene {
  id: string
  timeLabel: string
  title: string
  situation: string
  quoteAuthor: string
  quoteText: string
  image: string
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
  scenes: ExperienceScene[]
}

export const EXPERIENCE_SCENARIOS: Record<ExperienceRoleId, ExperienceRoleScenario> = {
  design: {
    id: 'design',
    label: '디자인 직군 체험',
    shortLabel: '디자인',
    subtitle: '처음 보는 사람도 편하게 쓰는 화면과 브랜드 분위기를 만드는 하루',
    dailyGoal:
      '어려운 미술 이론이나 복잡한 표 대신, 사용하는 사람의 마음을 먼저 헤아려 화면과 첫인상을 다듬어 봅니다.',
    fitPoints: [
      '불편한 앱이나 물건을 보면 "이건 이렇게 바꾸면 더 편할 텐데" 자주 떠올린다.',
      '글이나 색, 사진의 분위기가 주는 작은 차이에도 예민하게 반응하는 편이다.',
      '혼자 예쁘게 그리는 것보다, 사용하는 사람이 막히지 않도록 돕는 일에 보람을 느낀다.',
    ],
    scenes: [
      {
        id: 'design-scene-1',
        timeLabel: '오전 10:00',
        title: '왜 사람들이 결제 직전에 멈출까?',
        situation:
          '새로 만든 동네 카페 주문 앱에서 손님들이 음료를 고르고도 결제 버튼을 못 누르고 자꾸 나간다는 이야기가 들립니다. 화면을 보니 쿠폰 번호, 포인트 적립, 카드 선택, 약관 동의가 한 화면에 빼곡히 들어가 있습니다.',
        quoteAuthor: '카페 사장님',
        quoteText: '손님들이 결제창만 열면 "어떻게 누르는 거예요?" 하고 자꾸 계산대로 다시 와요.',
        image: DESIGNER_TRACKS.uiux.heroImage,
        question: '지금 디자이너인 내가 가장 먼저 고칠 방법은 무엇일까요?',
        choices: [
          {
            id: 'd1-simplify',
            title: '한 화면에 다 넣지 말고, 순서대로 두 단계로 나누기',
            detail: '쿠폰 확인 다음에 결제 수단 고르기로 나누어 눈이 편하게 보이도록 정리합니다.',
            styleTag: '사용자 배려형',
            reaction:
              '화면을 나눈 날 오후, 사장님이 "이제 손님들이 묻지 않고 한 번에 주문을 끝내요!"라며 반가워했습니다.',
            roleTakeaway:
              '화면 디자이너는 단순히 예쁜 버튼을 그리는 사람이 아니라, 사용자가 헷갈리지 않고 자연스럽게 다음으로 넘어가게 길을 정리하는 사람입니다.',
          },
          {
            id: 'd1-bigger',
            title: '결제 버튼만 아주 크고 눈에 띄게 키우기',
            detail: '안내 문구나 입력 칸은 그대로 두고, 맨 아래 버튼 색상만 진하게 바꿉니다.',
            styleTag: '직관 강조형',
            reaction:
              '버튼은 잘 보이지만, 여전히 위쪽 입력 칸에서 헤매다 뒤로 나가는 손님이 꽤 남았습니다.',
            roleTakeaway:
              '중요한 버튼을 잘 보이게 만드는 것도 중요하지만, 왜 앞에서 막히는지 근본 순서를 살펴보는 눈이 함께 필요합니다.',
          },
          {
            id: 'd1-illust',
            title: '화면 배경에 귀여운 커피 그림을 크게 넣기',
            detail: '딱딱한 느낌을 줄이기 위해 화면 위쪽에 따뜻한 일러스트를 추가합니다.',
            styleTag: '분위기 연출형',
            reaction:
              '화면 분위기는 귀여워졌지만 글씨가 뒤로 밀려 사장님이 "글자가 더 작아진 것 같아요"라고 아쉬워했습니다.',
            roleTakeaway:
              '장식이 즐거움을 줄 수는 있지만, 주문을 끝내야 하는 순간에는 꾸밈보다 읽기 쉬움과 편안함이 먼저여야 합니다.',
          },
        ],
      },
      {
        id: 'design-scene-2',
        timeLabel: '오후 2:00',
        title: '동네 새 빵집의 첫인상 고르기',
        situation:
          '아침마다 갓 구운 소금빵을 파는 작은 동네 빵집이 문을 엽니다. 손님이 빵을 받아 들었을 때 "여기 참 정성스럽고 따뜻하다"는 느낌을 한눈에 받고, 다시 찾고 싶어지게 만들고 싶습니다.',
        quoteAuthor: '빵집 대표님',
        quoteText: '우리 빵은 화려하진 않아도, 매일 먹어도 질리지 않는 편안한 느낌이 들었으면 좋겠어요.',
        image: DESIGNER_TRACKS.brand.heroImage,
        question: '이 빵집의 종이봉투와 간판 분위기로 어떤 방향을 고를까요?',
        choices: [
          {
            id: 'd2-warm',
            title: '따뜻한 미색 종이에 둥글고 편안한 손글씨 느낌 담기',
            detail: '밀가루와 갓 구운 빵이 떠오르는 부드러운 색감으로 포근한 첫인상을 만듭니다.',
            styleTag: '이야기 전달형',
            reaction:
              '대표님이 시안을 보자마자 "딱 우리 빵집에서 풍기는 냄새랑 어울리는 분위기예요!"라며 크게 만족했습니다.',
            roleTakeaway:
              '브랜드 디자이너는 그 가게가 가진 성격과 약속을 색깔, 글씨, 재질에 담아 말 없이도 마음이 전해지게 만듭니다.',
          },
          {
            id: 'd2-neon',
            title: '멀리서도 확 튀는 형광색 배경에 아주 굵은 글씨 쓰기',
            detail: '길 건너편에서도 한눈에 들어오도록 강렬한 색 대비로 시선을 끕니다.',
            styleTag: '시선 집중형',
            reaction:
              '멀리서도 잘 보이긴 하지만, 동네 단골들은 "패스트푸드 가게처럼 보여서 수제 빵집 느낌이 덜하다"고 했습니다.',
            roleTakeaway:
              '무조건 눈에 띄는 것보다, 누가 왜 이곳을 좋아하는지에 어울리는 온도를 찾는 것이 더 중요합니다.',
          },
          {
            id: 'd2-minimal',
            title: '아무 무늬 없는 새하얀 봉투 구석에 작은 도장만 찍기',
            detail: '비용을 줄이고 아주 깔끔해 보이도록 여백을 최대한 많이 남깁니다.',
            styleTag: '절제 깔끔형',
            reaction:
              '깔끔하긴 하지만 손님들이 빵집 이름을 기억하지 못해 사진으로 남기기엔 조금 밋밋했습니다.',
            roleTakeaway:
              '단순함도 좋지만, 이 가게만의 기억에 남는 포인트 하나쯤은 분명히 남겨 두어야 합니다.',
          },
        ],
      },
      {
        id: 'design-scene-3',
        timeLabel: '오후 5:00',
        title: '마감 전날, 개발자 동료와 의견 조율하기',
        situation:
          '내일 서비스를 공개해야 하는데, 함께 만드는 개발자 동료가 화면 속 모든 버튼을 누를 때마다 반짝이며 흔들리는 효과를 전부 넣기엔 시간이 부족하다고 찾아왔습니다. 지금 바로 타협점을 정해야 합니다.',
        quoteAuthor: '함께 일하는 개발자',
        quoteText: '효과 다 넣으면 내일 아침 공개가 어려울 것 같아요. 딱 중요한 것만 고르면 가능해요!',
        image: DESIGNER_TRACKS.uiux.heroImage,
        question: '동료와 어떻게 이야기하며 시안을 마무리할까요?',
        choices: [
          {
            id: 'd3-focus',
            title: '가장 중요한 완료 버튼 반응 1개만 남기고, 나머지는 깔끔하게 빼기',
            detail: '내일 꼭 지켜야 할 날짜와 핵심 경험을 함께 챙기는 현실적인 안을 제안합니다.',
            styleTag: '소통 조율형',
            reaction:
              '개발자 동료가 "핵심 하나만 딱 살리니까 코드도 깔끔하고 제시간에 맞춰 끝낼 수 있어요!"라며 고마워했습니다.',
            roleTakeaway:
              '실제 디자이너는 혼자 일하지 않습니다. 동료의 일정과 현실을 존중하면서 가장 중요한 경험만은 지켜내는 조율 능력이 핵심입니다.',
          },
          {
            id: 'd3-insist',
            title: '처음 그린 시안이 제일 완성도 높으니 밤을 새워서라도 전부 넣기',
            detail: '시각적 완성도를 조금도 양보하지 않고 원래 계획대로 밀고 나갑니다.',
            styleTag: '완성도 고집형',
            reaction:
              '효과를 급하게 넣다 보니 화면이 자주 멈추어, 오히려 손님들이 답답해하는 문제가 생겼습니다.',
            roleTakeaway:
              '보기 좋은 이상향과 실제로 안정적으로 돌아가는 결과 사이의 균형을 잡는 것이 팀워크의 핵심입니다.',
          },
          {
            id: 'd3-dropall',
            title: '고민할 시간 아끼게 움직이는 효과는 아예 전부 없애기',
            detail: '버튼을 눌러도 아무 변화가 없도록 정적인 화면으로 그대로 냅니다.',
            styleTag: '속도 우선형',
            reaction:
              '제시간엔 맞췄지만 손님들이 "내가 버튼을 제대로 누른 건지 모르겠다"고 몇 번씩 다시 눌렀습니다.',
            roleTakeaway:
              '눌렀을 때 "잘 접수됐어요"라고 알려주는 최소한의 반응까지 없애면 사용자는 불안을 느끼게 됩니다.',
          },
        ],
      },
    ],
  },
  sales: {
    id: 'sales',
    label: '영업 · 영업관리 직군 체험',
    shortLabel: '영업 · 영업관리',
    subtitle: '상대의 진짜 고민을 듣고, 서로 웃을 수 있는 해결책을 연결하는 하루',
    dailyGoal:
      '복잡한 숫자 계산이나 딱딱한 표 없이, 고객이나 매장 사장님의 입장에서 먼저 듣고 대안을 찾는 감각을 체험합니다.',
    fitPoints: [
      '처음 만난 사람과도 어색하지 않게 상대 이야기를 잘 이끌어 내는 편이다.',
      '누군가의 불편함을 듣고 "그럼 이렇게 맞춰 드릴게요" 하며 해결책을 찾는 게 재미있다.',
      '거절당하더라도 이유를 물어 다음번에는 더 나은 제안을 해보고 싶어진다.',
    ],
    scenes: [
      {
        id: 'sales-scene-1',
        timeLabel: '오전 10:00',
        title: '처음 만난 고객, 무슨 말부터 꺼낼까?',
        situation:
          '우리 회사 출퇴근 기록 서비스를 알아보는 작은 병원 원장님과 첫 미팅 자리입니다. 자료는 준비됐지만 원장님 표정이 꽤 바쁘고 경계하는 눈치입니다. 20분 안에 좋은 인상을 남겨야 합니다.',
        quoteAuthor: '병원 원장님',
        quoteText: '요즘 비슷한 연락이 워낙 많이 와서요. 우리 병원 얘기랑 맞는지 빨리 알고 싶네요.',
        image: DESIGNER_TRACKS['sales-b2b'].heroImage,
        question: '자리에 앉자마자 어떤 말로 대화를 시작할까요?',
        choices: [
          {
            id: 's1-listen',
            title: '제품 자랑 대신 "요즘 직원 근태 관리에서 제일 번거로운 점이 뭐예요?" 여쭤보기',
            detail: '원장님이 직접 겪는 불편한 상황부터 편하게 꺼낼 수 있게 귀를 기울입니다.',
            styleTag: '경청·신뢰형',
            reaction:
              '원장님이 "사실 야간 당직 시간 정리할 때마다 매달 이틀씩 붙잡고 있어요"라며 속마음을 먼저 털어놓았습니다.',
            roleTakeaway:
              '영업의 시작은 말을 많이 하는 것이 아니라, 상대가 지금 무엇 때문에 가장 힘들어하는지 정확히 듣는 것입니다.',
          },
          {
            id: 's1-pitch',
            title: '준비한 소개 자료 10장을 꺼내 우리 서비스 장점부터 빠르게 다 설명하기',
            detail: '빠진 내용이 없도록 좋은 기능들을 처음부터 끝까지 꼼꼼하게 알려드립니다.',
            styleTag: '성실 설명형',
            reaction:
              '설명이 절반쯤 지났을 때 원장님이 시계를 보며 "자료는 두고 가시면 나중에 읽어볼게요"라고 대화를 끊었습니다.',
            roleTakeaway:
              '좋은 정보라도 상대가 필요로 하지 않는 순간에 쏟아내면 스쳐 지나가기 쉽습니다.',
          },
          {
            id: 's1-discount',
            title: '기능 이야기 전에 "오늘 결정하시면 반값으로 해드릴게요" 할인부터 꺼내기',
            detail: '가격 부담이 클 것 같으니 파격적인 조건으로 바로 시선을 끕니다.',
            styleTag: '가격 승부형',
            reaction:
              '원장님이 "왜 이렇게 싸지? 뭐가 부족한 건가?"라며 오히려 의아해하고 선뜻 믿지 못했습니다.',
            roleTakeaway:
              '필요성을 느끼기 전에 꺼낸 큰 할인은 매력이 아니라 신뢰를 떨어뜨리는 신호가 될 수 있습니다.',
          },
        ],
      },
      {
        id: 'sales-scene-2',
        timeLabel: '오후 2:00',
        title: '매장 점장님이 "안 팔린다"고 하실 때',
        situation:
          '우리 제품을 놓아둔 동네 생활용품 매장 점장님이 "이번 달 들어온 신상품이 생각보다 손님 손이 안 가네요"라며 매장에서 빼고 싶다고 하십니다. 매장에 들러 보니 제품이 손님 발밑 맨 아래 칸 구석에 놓여 있습니다.',
        quoteAuthor: '매장 점장님',
        quoteText: '좋은 물건인 건 알겠는데, 자리만 차지하고 잘 안 나가니 다른 걸 채워야겠어요.',
        image: DESIGNER_TRACKS['sales-retail'].heroImage,
        question: '점장님의 마음을 돌리기 위해 어떤 제안을 할까요?',
        choices: [
          {
            id: 's2-shelf',
            title: '"딱 1주일만 눈높이 칸으로 옮기고, 한 줄 안내 카드만 붙여볼까요?" 제안하기',
            detail: '제품 문제가 아니라 눈에 띄지 않는 위치 때문임을 부드럽게 함께 확인해 보자고 합니다.',
            styleTag: '현장 해결형',
            reaction:
              '점장님이 "손님 눈높이에서 한 번도 안 봤네요, 딱 일주일만 바꿔봅시다!"라며 진열을 허락했고 주말부터 반응이 살아났습니다.',
            roleTakeaway:
              '영업관리 직군은 물건만 보내고 끝내지 않습니다. 매장에 서는 손님의 시선에서 왜 안 팔리는지 현장을 살펴 함께 해결합니다.',
          },
          {
            id: 's2-beg',
            title: '"저희 회사 본사에서 정말 기대하는 상품이니 조금만 더 두어 주세요" 부탁하기',
            detail: '우리 쪽 사정을 솔직히 말씀드리며 점장님의 배려를 기대해 봅니다.',
            styleTag: '관계 호소형',
            reaction:
              '점장님이 미안해하면서도 "마음은 아는데 매장 매출도 챙겨야 해서 어쩔 수 없어요"라며 철수를 결정했습니다.',
            roleTakeaway:
              '관계가 좋아도 상대 매장에도 도움이 되는 현실적인 이유가 없으면 오래 함께 가기 어렵습니다.',
          },
          {
            id: 's2-pull',
            title: '"점장님 말씀이 맞네요, 그럼 이번 주 바로 물건 다 회수하겠습니다" 수용하기',
            detail: '점장님과 다투지 않도록 깔끔하게 요청을 받아들이고 다음 기회를 기약합니다.',
            styleTag: '신속 수용형',
            reaction:
              '갈등은 없었지만, 한 번 빠진 매장 자리에 다시 들어가기까지 반년 넘는 시간이 걸렸습니다.',
            roleTakeaway:
              '상대 말을 존중하되, 왜 그런 결과가 나왔는지 현장에서 원인을 한 번 더 짚어보는 끈기가 큰 차이를 만듭니다.',
          },
        ],
      },
      {
        id: 'sales-scene-3',
        timeLabel: '오후 5:00',
        title: '고객이 무리한 할인과 무료 배송을 요구할 때',
        situation:
          '계약 도장을 찍기 직전, 고객이 "다른 곳은 더 싸던데, 가격도 크게 깎아주고 1년 내내 배송비도 무료로 해주세요"라고 합니다. 그대로 들어주면 회사가 손해를 보는 상황입니다.',
        quoteAuthor: '계약 담당자',
        quoteText: '조건 조금만 더 맞춰 주시면 오늘 바로 진행할 수 있을 것 같은데요.',
        image: DESIGNER_TRACKS['sales-b2b'].heroImage,
        question: '우리 회사도 지키고 고객도 잡으려면 어떻게 답할까요?',
        choices: [
          {
            id: 's3-tradeoff',
            title: '"기본 가격은 유지하는 대신, 첫 달 빠른 배송과 초기 세팅을 무료로 챙겨드릴게요" 대안 주기',
            detail: '모든 요구를 다 들어주지 못해도, 고객이 진짜 기분 좋을 다른 혜택을 대신 얹어 줍니다.',
            styleTag: '상생 협상형',
            reaction:
              '고객이 "초기 손이 많이 가는 부분을 해결해 주니 오히려 그게 더 편하겠네요. 계약 진행합시다!"라며 웃으며 합의했습니다.',
            roleTakeaway:
              '좋은 영업은 무조건 깎아주거나 무조건 거절하는 것이 아니라, 서로에게 가치 있는 것을 주고받으며 함께 이기는 지점을 찾는 일입니다.',
          },
          {
            id: 's3-givein',
            title: '이번 계약이 너무 아까우니 고객이 원하는 할인과 무료 조건 전부 다 들어주기',
            detail: '일단 성사시키는 것이 제일 중요하니 손해 보더라도 요구를 모두 수락합니다.',
            styleTag: '성과 직진형',
            reaction:
              '계약은 됐지만 팔수록 손해가 나는 구조가 되어, 정작 계약 이후 꼼꼼히 챙겨드리기 어려워졌습니다.',
            roleTakeaway:
              '지속 가능한 서비스는 회사와 고객 모두에게 남는 것이 있을 때만 오래 유지될 수 있습니다.',
          },
          {
            id: 's3-reject',
            title: '"회사 규정이라 1원도 깎아드릴 수 없고 추가 혜택도 어렵습니다" 단호히 거절하기',
            detail: '원칙에 어긋나는 요구는 처음부터 선을 그어 여지를 남기지 않습니다.',
            styleTag: '원칙 고수형',
            reaction:
              '고객이 "이야기가 전혀 안 통하는 곳이네요"라며 서운해하고 다른 회사와 계약해 버렸습니다.',
            roleTakeaway:
              '원칙을 지키더라도 "그 대신 이런 방법은 어떨까요?" 하고 상대 체면을 세워주는 유연함이 협상을 성사시킵니다.',
          },
        ],
      },
    ],
  },
}

export function getExperienceResultSummary(roleId: ExperienceRoleId, chosenTags: string[]) {
  const uniqueTags = Array.from(new Set(chosenTags))
  if (roleId === 'design') {
    const hasCoreFlow =
      uniqueTags.includes('사용자 배려형') ||
      uniqueTags.includes('이야기 전달형') ||
      uniqueTags.includes('소통 조율형')
    return {
      headline: hasCoreFlow
        ? '사용자의 마음과 팀의 호흡을 함께 읽는 감각이 돋보입니다!'
        : '분위기와 시선을 과감하게 실험하는 감각이 돋보입니다!',
      description:
        '어려운 용어를 몰라도 괜찮습니다. 화면 앞에서 멈칫하는 사람의 불편을 알아채고, 함께 일하는 동료와 눈높이를 맞추려는 생각 자체가 이미 디자인 직군의 핵심입니다.',
      tags: uniqueTags,
    }
  }

  const hasBalancedSales =
    uniqueTags.includes('경청·신뢰형') ||
    uniqueTags.includes('현장 해결형') ||
    uniqueTags.includes('상생 협상형')
  return {
    headline: hasBalancedSales
      ? '상대의 진짜 고민을 먼저 듣고 함께 웃을 대안을 찾는 타입이시군요!'
      : '눈앞의 기회를 놓치지 않고 빠르게 돌파구를 여는 추진력이 돋보입니다!',
    description:
      '영업은 무조건 말을 잘해야 하는 직군이 아닙니다. 상대가 왜 망설이는지 먼저 묻고, 현장에서 이유를 찾아 서로 좋은 합의를 끌어내는 그 과정이 바로 영업의 매력입니다.',
    tags: uniqueTags,
  }
}

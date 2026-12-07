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
    subtitle: '처음 보는 사람도 막히지 않게 쓰고, 동료와 뜻을 맞추는 디자이너의 하루',
    dailyGoal:
      '어려운 전문 용어나 그림 솜씨 대신, 빠진 조건을 먼저 물어보고 동료·사용자 모두 편한 타협점을 찾아 봅니다.',
    fitPoints: [
      '애매한 부탁을 들었을 때 "이게 정확히 어떤 뜻일까?" 한 번 더 확인하고 시작하는 편이다.',
      '글이나 색, 사진의 분위기가 주는 작은 차이에도 예민하게 반응하는 편이다.',
      '혼자 예쁘게 그리는 것보다, 사용하는 사람과 함께 일하는 동료가 막히지 않게 돕는 일에 보람을 느낀다.',
    ],
    scenes: [
      {
        id: 'design-scene-1',
        timeLabel: '오전 10:00',
        title: '요청서에 빠진 이야기, 그냥 넘겨짚지 않기',
        situation:
          '동네 카페 주문 앱의 결제 화면을 다듬어 달라는 쪽지가 왔습니다. 그런데 꼭 들어가야 할 안내 문구 길이도, 작은 휴대폰 화면에 맞춰야 하는지도 적혀 있지 않고 "일단 예쁘게 그려주세요!"라고만 써 있습니다.',
        quoteAuthor: '함께 일하는 기획자',
        quoteText: '일단 느낌 있게 먼저 그려주시면, 그거 보면서 천천히 맞출게요!',
        image: DESIGNER_TRACKS.uiux.heroImage,
        question: '디자이너인 내가 작업을 시작하기 전에 가장 먼저 할 일은 무엇일까요?',
        choices: [
          {
            id: 'd1-ask',
            title: '그리기 전에 꼭 필요한 안내 문구와 화면 기준 2가지만 먼저 물어보기',
            detail: '작업 시작 전에 딱 필요한 조건 두 가지만 짧게 확인해 두고 방향을 잡습니다.',
            styleTag: '소통 조율형',
            reaction:
              '기획자가 "아, 할인 안내 2줄이 꼭 들어가야 해요! 미리 물어봐 줘서 화면을 두 번 안 고쳐도 됐어요"라며 고마워했습니다.',
            roleTakeaway:
              '실무 디자이너가 가장 먼저 하는 일은 무조건 예쁘게 그리는 것이 아니라, 빠진 조건을 먼저 물어봐 헛수고를 막는 일입니다.',
          },
          {
            id: 'd1-guess',
            title: '귀찮아할 수 있으니 묻지 않고 내 느낌대로 화려한 배경부터 꽉 채우기',
            detail: '안내 문구가 적을 거라 짐작하고 큰 일러스트와 여백 위주로 시안을 끝까지 완성합니다.',
            styleTag: '감각 연출형',
            reaction:
              '시안은 예뻤지만 오후에 안내 문구 2줄이 추가되면서 글자가 그림을 가려 처음부터 다시 그려야 했습니다.',
            roleTakeaway:
              '조건을 확인하지 않고 짐작으로 그리면 보기에는 좋아도 실제 현장에선 다시 고쳐야 하는 일이 자주 생깁니다.',
          },
          {
            id: 'd1-shrink',
            title: '문구가 길어질 수도 있으니 안내 글씨를 아예 아주 작게 구석에 줄여두기',
            detail: '어떤 글이 들어와도 남도록 화면 구석에 작은 글씨 칸만 조용히 만들어 둡니다.',
            styleTag: '안전 축소형',
            reaction:
              '글자 칸이 남긴 했지만, 주문하던 손님들이 안내를 못 읽고 계산대로 자꾸 다시 물으러 왔습니다.',
            roleTakeaway:
              '글자를 무조건 줄여 구겨 넣으면 화면에는 들어가도 정작 사용하는 사람이 읽을 수 없게 됩니다.',
          },
        ],
      },
      {
        id: 'design-scene-2',
        timeLabel: '오후 2:00',
        title: '말로 설명하기 어려운 요청, 눈높이 맞추기',
        situation:
          '갓 구운 소금빵을 파는 동네 빵집의 선물 상자와 홍보 종이를 만들고 있습니다. 깔끔하게 정리한 초안을 보여드렸더니 대표님이 "요즘 유행하는 느낌으로 확 눈에 띄고 임팩트 있게 바꿔 주세요!"라고 말씀하십니다.',
        quoteAuthor: '빵집 대표님',
        quoteText: '다 정돈은 됐는데… 뭔가 요즘 인스타에서 뜨는 것처럼 한 방이 있었으면 좋겠어요.',
        image: DESIGNER_TRACKS.brand.heroImage,
        question: '막연한 이야기를 들었을 때, 디자이너는 어떻게 답하는 게 좋을까요?',
        choices: [
          {
            id: 'd2-clarify',
            title: '"제목 글자를 크게 키운 안"과 "상자 색을 밝게 바꾼 안" 두 가지를 보여드리고 고르게 돕기',
            detail: '막연한 "눈에 띄는 느낌"을 눈으로 비교할 수 있는 구체적인 두 선택지로 바꾸어 다시 여쭤봅니다.',
            styleTag: '기준 정리형',
            reaction:
              '대표님이 두 장을 나란히 보자마자 "아, 제가 말한 건 글자가 또렷하게 큰 왼쪽 느낌이었어요!"라며 한 번에 결정했습니다.',
            roleTakeaway:
              '"더 예쁘게·트렌디하게" 같은 모호한 피드백을 눈으로 고를 수 있는 선택지로 바꿔 묻는 것도 디자이너의 중요한 실력입니다.',
          },
          {
            id: 'd2-neon',
            title: '다시 묻기 미안하니 요즘 유행하는 형광색과 굵은 글씨로 통째로 바꾸기',
            detail: '기존 따뜻한 종이 느낌을 버리고 멀리서도 번쩍이는 강한 색감으로 새로 만들어 갑니다.',
            styleTag: '트렌드 직행형',
            reaction:
              '대표님이 "눈에는 띄는데 우리 수제 빵집 따뜻한 느낌이 사라졌어요"라며 원래 느낌으로 돌리자고 하셨습니다.',
            roleTakeaway:
              '상대가 말한 "임팩트"의 뜻을 물어보지 않고 혼자 짐작해 전부 바꾸면 브랜드 본래 성격까지 잃기 쉽습니다.',
          },
          {
            id: 'd2-insist',
            title: '"저희 가게에는 원래 심플한 게 제일 좋습니다" 하고 그대로 인쇄 넘기기',
            detail: '대표님의 아쉬움을 넘기고 디자이너 기준에 가장 깔끔해 보이는 초안대로 발주합니다.',
            styleTag: '완성도 고집형',
            reaction:
              '종이 상자는 단정하게 나왔지만, 대표님이 끝내 아쉬워해 홍보 종이 디자인을 급히 다시 수정해야 했습니다.',
            roleTakeaway:
              '디자이너의 기준을 지키면서도 왜 그런 느낌을 원하시는지 대화를 통해 함께 답을 찾아가는 과정이 꼭 필요합니다.',
          },
        ],
      },
      {
        id: 'design-scene-3',
        timeLabel: '오후 5:00',
        title: '이벤트 배너 마감 직전, 서로 다른 걱정 풀기',
        situation:
          '내일 열리는 겨울 할인 이벤트 화면을 마무리해야 합니다. 마케팅 담당자는 "할인 버튼을 화면 위·중간·아래 3곳에 다 넣고 안내 문구도 3줄 추가해 주세요"라고 하고, 개발자 동료는 "움직이는 효과를 넣으면 오래된 폰에서 화면이 버벅여서 손님이 나갑니다"라고 걱정합니다.',
        quoteAuthor: '마케터 · 개발자 동료',
        quoteText: '할인 버튼도 놓치면 안 되고, 오래된 폰에서도 1초 만에 바로 열려야 해요!',
        image: DESIGNER_TRACKS.content.heroImage,
        question: '모두의 걱정이 한 번에 겹쳤을 때, 디자이너는 어떤 타협안을 낼까요?',
        choices: [
          {
            id: 'd3-balance',
            title: '무거운 움직이는 효과는 가벼운 이미지로 바꾸고, 할인 버튼은 화면 아래에 항상 따라오게 1개만 두기',
            detail: '어느 한쪽 편만 들지 않고, 화면이 빠르면서도 어디서든 버튼을 누를 수 있는 현실적인 대안을 제시합니다.',
            styleTag: '사용자 배려형',
            reaction:
              '마케터도 "아래에 계속 보이면 3개 안 넣어도 되겠네요!" 하고, 개발자도 "이미지 가벼워서 내일 제시간에 문제없이 열려요!"라며 고마워했습니다.',
            roleTakeaway:
              '모두의 말을 다 넣느라 화면을 어지럽히기보다, 정말 중요한 목적을 지키는 영리한 중재안을 찾는 것이 현업 디자이너의 하루입니다.',
          },
          {
            id: 'd3-all',
            title: '모두의 기분을 맞추려고 글씨를 아주 작게 줄여 버튼 3개와 움직이는 효과까지 다 넣기',
            detail: '요청받은 안내 문구 3줄·버튼 3개·움직이는 배경 효과를 빠짐없이 한 화면에 우겨넣습니다.',
            styleTag: '전부 수용형',
            reaction:
              '모든 요청을 다 넣었지만 화면이 느리게 열리고 글씨가 너무 빼곡해 오히려 손님들이 금방 뒤로 나가 버렸습니다.',
            roleTakeaway:
              '요청을 무조건 전부 수용하면 결국 사용하는 사람이 가장 불편해집니다. 근거를 들어 덜어낼 건 덜어내야 합니다.',
          },
          {
            id: 'd3-delay',
            title: '요청이 겹쳐서 도저히 못 맞출 것 같으니 오픈 날짜를 다음 주로 미루자고 하기',
            detail: '추가 안내 문구와 속도 문제 때문에 내일 일정은 불가능하다고 알리고 작업을 멈춥니다.',
            styleTag: '일정 연기형',
            reaction:
              '화면은 여유롭게 만들 수 있었지만, 정작 겨울 세일 첫날을 놓쳐 팀 전체 목표를 맞추지 못했습니다.',
            roleTakeaway:
              '정해진 날짜 안에서 우선순위를 다시 정리해 제시간에 최선의 결과물을 내는 힘도 실무 디자이너에게 중요합니다.',
          },
        ],
      },
    ],
  },
  sales: {
    id: 'sales',
    label: '영업 · 영업관리 직군 체험',
    shortLabel: '영업 · 영업관리',
    subtitle: '상대의 고민을 듣고 양쪽이 받아들일 해결책을 찾는 하루',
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
              '영업은 상대가 지금 무엇 때문에 힘든지 듣는 데서 시작합니다. 제품 설명은 그다음입니다.',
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
              '상대가 필요성을 느끼기도 전에 큰 할인을 꺼내면, 제품에 문제가 있나 의심받을 수 있습니다.',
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
            detail: '제품보다는 눈에 잘 안 띄는 진열 위치가 문제일 수 있다고 보고, 함께 확인해 보자고 제안합니다.',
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
            detail: '요구를 다 들어주지는 못해도, 고객이 반길 만한 다른 혜택을 대신 제안합니다.',
            styleTag: '상생 협상형',
            reaction:
              '고객이 "초기 손이 많이 가는 부분을 해결해 주니 오히려 그게 더 편하겠네요. 계약 진행합시다!"라며 웃으며 합의했습니다.',
            roleTakeaway:
              '요구를 다 들어주거나 다 거절하기보다, 회사가 감당할 수 있는 선에서 고객에게 필요한 것을 주고받는 편이 계약으로 이어지기 쉽습니다.',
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
      uniqueTags.includes('소통 조율형') ||
      uniqueTags.includes('기준 정리형') ||
      uniqueTags.includes('사용자 배려형')
    return {
      headline: hasCoreFlow
        ? '빠진 조건을 먼저 묻고, 사용자·동료와 균형을 맞추는 쪽이었어요.'
        : '시선과 분위기의 변화를 과감하게 시도하는 쪽이었어요.',
      description:
        '어려운 용어는 몰라도 괜찮습니다. 빠진 이야기를 먼저 물어보고, 모호한 요청을 선택지로 정리해 모두 편한 타협점을 찾는 일이 실무 디자이너가 매일 하는 일입니다.',
      tags: uniqueTags,
    }
  }

  const hasBalancedSales =
    uniqueTags.includes('경청·신뢰형') ||
    uniqueTags.includes('현장 해결형') ||
    uniqueTags.includes('상생 협상형')
  return {
    headline: hasBalancedSales
      ? '상대 이야기를 먼저 듣고 양쪽이 받아들일 만한 안을 찾는 쪽이었어요.'
      : '기회가 보이면 빠르게 밀어붙이는 쪽이었어요.',
    description:
      '말을 잘하는 것보다 상대가 왜 망설이는지 묻는 일이 더 많습니다. 현장에서 이유를 찾고 양쪽이 받아들일 조건을 맞추는 게 영업의 하루입니다.',
    tags: uniqueTags,
  }
}

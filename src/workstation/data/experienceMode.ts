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
    subtitle: '빠진 조건을 묻고 사용자·동료와 균형을 맞추는 하루',
    dailyGoal: '전문 용어 대신, 빠진 조건 확인과 실무 타협점 찾기를 체험합니다.',
    fitPoints: [
      '애매한 요청을 들으면 기준부터 확인하고 시작한다.',
      '글·색·여백의 작은 차이에 예민하게 반응한다.',
      '동료와 사용자가 막히지 않게 돕는 일에 보람을 느낀다.',
    ],
    scenes: [
      {
        id: 'design-scene-1',
        timeLabel: '오전 10:00',
        title: '요청서에 빠진 조건 먼저 묻기',
        situation: '카페 주문 앱 결제 화면 요청서에 필수 안내 문구 길이도, 화면 기준도 없이 "예쁘게 그려달라"고만 적혀 있습니다.',
        quoteAuthor: '함께 일하는 기획자',
        quoteText: '일단 느낌 있게 먼저 그려주시면, 보면서 맞출게요!',
        image: DESIGNER_TRACKS.uiux.heroImage,
        question: '작업 전 가장 먼저 할 일은 무엇일까요?',
        choices: [
          {
            id: 'd1-ask',
            title: '필수 문구와 화면 기준 2가지만 먼저 물어보기',
            detail: '작업 전 빠진 조건 두 가지만 짧게 확인하고 방향을 잡습니다.',
            styleTag: '소통 조율형',
            reaction: '기획자가 "할인 안내 2줄이 꼭 들어가요! 미리 물어봐 줘서 고마워요"라며 반겼습니다.',
            roleTakeaway: '실무 디자이너는 그리기 전 빠진 조건을 물어 재작업을 막습니다.',
          },
          {
            id: 'd1-guess',
            title: '묻지 않고 화려한 배경부터 끝까지 완성하기',
            detail: '안내 문구가 적을 거라 짐작하고 일러스트 위주로 완성합니다.',
            styleTag: '감각 연출형',
            reaction: '오후에 안내 문구 2줄이 추가되며 글자가 그림을 가려 전부 다시 그렸습니다.',
            roleTakeaway: '조건을 확인하지 않고 짐작하면 현장에서 다시 고칠 일이 자주 생깁니다.',
          },
          {
            id: 'd1-shrink',
            title: '안내 글씨를 아주 작게 구석에 줄여두기',
            detail: '문구가 길어질 걸 대비해 구석에 작은 글씨 칸만 만들어 둡니다.',
            styleTag: '안전 축소형',
            reaction: '칸은 남았지만 손님들이 안내를 못 읽어 계산대로 자꾸 다시 물었습니다.',
            roleTakeaway: '글자를 무작정 줄이면 화면엔 들어가도 정작 사용자가 읽지 못합니다.',
          },
        ],
      },
      {
        id: 'design-scene-2',
        timeLabel: '오후 2:00',
        title: '모호한 요청을 선택지로 정리하기',
        situation: '소금빵 빵집 선물 상자 초안을 보고 대표님이 "요즘 느낌으로 확 눈에 띄고 임팩트 있게 바꿔달라"고 하십니다.',
        quoteAuthor: '빵집 대표님',
        quoteText: '다 정돈은 됐는데… 인스타에서 뜨는 것처럼 한 방이 있었으면 좋겠어요.',
        image: DESIGNER_TRACKS.brand.heroImage,
        question: '막연한 피드백에 어떻게 답할까요?',
        choices: [
          {
            id: 'd2-clarify',
            title: '"제목 키운 안"과 "상자 색 바꾼 안" 2개를 비교해 보여드리기',
            detail: '막연한 "임팩트"를 눈으로 고를 수 있는 두 선택지로 바꿔 묻습니다.',
            styleTag: '기준 정리형',
            reaction: '대표님이 두 장을 보자마자 "제가 말한 건 글자가 큰 왼쪽이었어요!"라며 바로 결정했습니다.',
            roleTakeaway: '모호한 피드백을 비교 가능한 선택지로 바꿔 묻는 것이 실무 역량입니다.',
          },
          {
            id: 'd2-neon',
            title: '유행하는 형광색과 굵은 글씨로 통째로 바꾸기',
            detail: '기존 따뜻한 종이 느낌을 버리고 강한 색감으로 새로 만들어 갑니다.',
            styleTag: '트렌드 직행형',
            reaction: '대표님이 "눈엔 띄지만 우리 수제 빵집 느낌이 사라졌어요"라며 되돌리자고 했습니다.',
            roleTakeaway: '뜻을 묻지 않고 전부 바꾸면 브랜드 본래 성격까지 잃기 쉽습니다.',
          },
          {
            id: 'd2-insist',
            title: '"심플한 게 제일 좋습니다" 하고 그대로 발주하기',
            detail: '대표님의 아쉬움을 넘기고 깔끔해 보이는 초안대로 인쇄를 넘깁니다.',
            styleTag: '완성도 고집형',
            reaction: '상자는 단정했지만 대표님이 끝내 아쉬워해 홍보물을 급히 다시 수정했습니다.',
            roleTakeaway: '기준을 지키면서도 왜 그런 느낌을 원하는지 대화로 풀어야 합니다.',
          },
        ],
      },
      {
        id: 'design-scene-3',
        timeLabel: '오후 5:00',
        title: '서로 다른 팀 걱정을 한 번에 풀기',
        situation: '마케터는 할인 버튼 3개와 3줄 안내를, 개발자는 무거운 효과 때문에 오래된 폰에서 느려질 걸 걱정합니다.',
        quoteAuthor: '마케터 · 개발자 동료',
        quoteText: '할인 버튼도 놓치면 안 되고, 오래된 폰에서도 바로 열려야 해요!',
        image: DESIGNER_TRACKS.content.heroImage,
        question: '충돌이 겹칠 때 어떤 중재안을 낼까요?',
        choices: [
          {
            id: 'd3-balance',
            title: '무거운 효과는 빼고, 하단 고정 할인 버튼 1개로 통일하기',
            detail: '속도를 지키면서도 어디서든 버튼을 누를 수 있는 대안을 제시합니다.',
            styleTag: '사용자 배려형',
            reaction: '마케터도 "3개 안 넣어도 되겠네요!" 하고, 개발자도 제시간에 가볍게 열 수 있다며 반겼습니다.',
            roleTakeaway: '모든 요청을 우겨넣기보다 핵심 목적을 지키는 중재안이 실무 디자이너의 일입니다.',
          },
          {
            id: 'd3-all',
            title: '글씨를 줄여서 버튼 3개와 움직이는 효과 모두 넣기',
            detail: '요청받은 버튼 3개와 효과, 안내 문구 3줄을 빠짐없이 다 넣습니다.',
            styleTag: '전부 수용형',
            reaction: '화면이 느리게 열리고 글씨가 빼곡해져 오히려 손님들이 금방 이탈했습니다.',
            roleTakeaway: '요청을 전부 수용하면 결국 사용자가 불편해집니다. 근거로 덜어내야 합니다.',
          },
          {
            id: 'd3-delay',
            title: '요청이 겹쳐 못 맞출 것 같으니 오픈을 다음 주로 미루기',
            detail: '추가 조건과 속도 문제로 내일 오픈이 어렵다고 알리고 멈춥니다.',
            styleTag: '일정 연기형',
            reaction: '시안은 여유로웠지만 겨울 세일 첫날을 놓쳐 팀 목표를 맞추지 못했습니다.',
            roleTakeaway: '정해진 일정 안에서 우선순위를 정리해 제시간에 내는 힘도 중요합니다.',
          },
        ],
      },
    ],
  },
  sales: {
    id: 'sales',
    label: '영업 · 영업관리 직군 체험',
    shortLabel: '영업 · 영업관리',
    subtitle: '상대의 고민을 듣고 양쪽이 받아들일 해법을 찾는 하루',
    dailyGoal: '복잡한 숫자 대신, 고객과 매장 입장에서 먼저 듣고 대안을 찾는 감각을 체험합니다.',
    fitPoints: [
      '처음 만난 사람의 이야기도 자연스럽게 이끌어 낸다.',
      '불편함을 듣고 현실적인 해결책을 찾는 게 재미있다.',
      '거절당해도 이유를 물어 다음 제안을 다듬고 싶어진다.',
    ],
    scenes: [
      {
        id: 'sales-scene-1',
        timeLabel: '오전 10:00',
        title: '첫 미팅, 무슨 말부터 꺼낼까?',
        situation: '출퇴근 기록 서비스를 검토 중인 병원 원장님과 첫 미팅입니다. 바빠 보이고 경계하는 표정입니다.',
        quoteAuthor: '병원 원장님',
        quoteText: '요즘 비슷한 연락이 많아서요. 우리 병원 얘기랑 맞는지 빨리 알고 싶네요.',
        image: DESIGNER_TRACKS['sales-b2b'].heroImage,
        question: '자리에 앉자마자 어떤 말로 시작할까요?',
        choices: [
          {
            id: 's1-listen',
            title: '"요즘 직원 근태 관리에서 제일 번거로운 점이 뭐예요?" 묻기',
            detail: '제품 자랑 대신 원장님이 겪는 불편부터 꺼낼 수 있게 귀를 기울입니다.',
            styleTag: '경청·신뢰형',
            reaction: '원장님이 "야간 당직 시간 정리할 때마다 매달 이틀씩 걸려요"라며 속마음을 꺼냈습니다.',
            roleTakeaway: '영업은 상대의 불편을 듣는 데서 시작합니다. 설명은 그다음입니다.',
          },
          {
            id: 's1-pitch',
            title: '소개 자료 10장을 꺼내 서비스 장점부터 빠르게 설명하기',
            detail: '빠진 내용이 없도록 좋은 기능을 처음부터 끝까지 설명합니다.',
            styleTag: '성실 설명형',
            reaction: '설명 절반쯤 원장님이 시계를 보며 "자료는 두고 가시면 읽어볼게요"라며 대화를 끊었습니다.',
            roleTakeaway: '좋은 기능도 상대가 필요로 하는 순간이 아니면 스쳐 지나갑니다.',
          },
          {
            id: 's1-discount',
            title: '"오늘 결정하시면 반값으로 해드릴게요" 할인부터 꺼내기',
            detail: '가격 부담을 줄여 시선을 끄는 전략을 먼저 씁니다.',
            styleTag: '가격 승부형',
            reaction: '원장님이 "왜 이렇게 싸지? 부족한 게 있나?"라며 오히려 의심했습니다.',
            roleTakeaway: '필요성을 느끼기 전의 큰 할인은 오히려 제품 의심을 부릅니다.',
          },
        ],
      },
      {
        id: 'sales-scene-2',
        timeLabel: '오후 2:00',
        title: '매장 점장님이 "안 팔린다"고 하실 때',
        situation: '동네 생활용품 매장 점장님이 신상품이 안 나간다며 빼고 싶다고 하십니다. 현장에 가 보니 발밑 맨 아래 칸 구석에 있습니다.',
        quoteAuthor: '매장 점장님',
        quoteText: '좋은 물건인 건 아는데, 자리만 차지하고 잘 안 나가니 다른 걸 채워야겠어요.',
        image: DESIGNER_TRACKS['sales-retail'].heroImage,
        question: '점장님께 어떤 제안을 할까요?',
        choices: [
          {
            id: 's2-shelf',
            title: '"딱 1주일만 눈높이 칸으로 옮기고 한 줄 안내를 붙여볼까요?" 제안하기',
            detail: '진열 위치가 원인일 수 있다고 보고 짧게 테스트하자고 제안합니다.',
            styleTag: '현장 해결형',
            reaction: '점장님이 눈높이 진열을 허락했고 주말부터 반응이 살아났습니다.',
            roleTakeaway: '영업관리는 납품으로 끝내지 않고 매장 현장에서 원인을 함께 풉니다.',
          },
          {
            id: 's2-beg',
            title: '"본사에서 기대하는 상품이니 조금만 더 두어 주세요" 부탁하기',
            detail: '본사 사정을 솔직히 말씀드리며 배려를 구합니다.',
            styleTag: '관계 호소형',
            reaction: '점장님이 미안해하면서도 매장 매출을 이유로 철수를 결정했습니다.',
            roleTakeaway: '상대 매장에도 도움이 되는 현실적 이유가 있어야 함께 갈 수 있습니다.',
          },
          {
            id: 's2-pull',
            title: '"말씀이 맞네요, 이번 주 바로 회수하겠습니다" 수용하기',
            detail: '갈등 없이 요청을 받아들이고 다음 기회를 기약합니다.',
            styleTag: '신속 수용형',
            reaction: '분위기는 좋았지만 한 번 빠진 자리에 다시 들어가기까지 반년이 걸렸습니다.',
            roleTakeaway: '존중하되 현장에서 원인을 한 번 더 짚는 끈기가 차이를 만듭니다.',
          },
        ],
      },
      {
        id: 'sales-scene-3',
        timeLabel: '오후 5:00',
        title: '무리한 할인과 무료 배송 요구 대응',
        situation: '계약 직전 고객이 큰 폭의 할인과 1년 무료 배송을 요구합니다. 다 들어주면 회사가 손해를 보는 상황입니다.',
        quoteAuthor: '계약 담당자',
        quoteText: '조건 조금만 더 맞춰 주시면 오늘 바로 진행할 수 있을 것 같은데요.',
        image: DESIGNER_TRACKS['sales-b2b'].heroImage,
        question: '회사도 지키고 계약도 잡으려면 어떻게 답할까요?',
        choices: [
          {
            id: 's3-tradeoff',
            title: '"가격은 유지하고 첫 달 빠른 배송과 초기 세팅을 무료로 챙겨드릴게요" 대안 주기',
            detail: '무조건 할인 대신 고객이 반길 실용적 혜택을 제안합니다.',
            styleTag: '상생 협상형',
            reaction: '고객이 "초기 손가는 부분을 해결해 주니 더 편하네요. 계약합시다!"라며 합의했습니다.',
            roleTakeaway: '다 주거나 다 거절하기보다 감당 가능한 선에서 교환 조건을 내는 편이 성사에 가깝습니다.',
          },
          {
            id: 's3-givein',
            title: '계약이 아까우니 할인과 무료 배송 요구 전부 수용하기',
            detail: '성사를 위해 손해를 감수하고 요구를 모두 받아들입니다.',
            styleTag: '성과 직진형',
            reaction: '계약은 됐지만 팔수록 손해가 나 이후 운영에서 꼼꼼히 챙기기 어려워졌습니다.',
            roleTakeaway: '회사와 고객 모두에게 남는 것이 있어야 관계가 오래갑니다.',
          },
          {
            id: 's3-reject',
            title: '"규정상 1원도 어렵습니다" 단호히 거절하기',
            detail: '원칙을 강조하며 추가 여지를 남기지 않습니다.',
            styleTag: '원칙 고수형',
            reaction: '고객이 이야기가 안 통한다며 다른 회사와 계약해 버렸습니다.',
            roleTakeaway: '원칙을 지키면서도 대안을 열어주는 유연함이 협상을 성사시킵니다.',
          },
        ],
      },
    ],
  },
  admin: {
    id: 'admin',
    label: '경영 · 사무 직군 체험',
    shortLabel: '경영 · 사무',
    subtitle: '회사의 돈·사람·문서가 규칙대로 흐르게 지키는 하루',
    dailyGoal: '어려운 회계 용어 대신, 숫자와 서류를 확인하고 규칙을 지키면서 동료를 돕는 감각을 체험합니다.',
    fitPoints: [
      '숫자 하나, 날짜 하나가 틀린 걸 그냥 넘기지 못한다.',
      '정해진 규칙을 지키면서도 상대가 덜 곤란할 방법을 찾고 싶다.',
      '눈에 띄지 않아도 일이 제때 깔끔하게 끝나는 데서 보람을 느낀다.',
    ],
    scenes: [
      {
        id: 'admin-scene-1',
        timeLabel: '오전 9:30',
        title: '이상한 영수증 한 장',
        situation:
          '지난달 법인카드 영수증을 정리하다가, 일요일 밤 11시 20분에 호프집에서 18만 원을 결제한 건을 발견했습니다. "팀 회식비"라고만 적혀 있고 팀장님 서명이 있습니다.',
        quoteAuthor: '영수증을 낸 영업팀 과장',
        quoteText: '팀장님 서명도 받았는데 그냥 처리해 주시면 안 돼요?',
        image: DESIGNER_TRACKS['admin-ga'].heroImage,
        question: '이 영수증을 어떻게 처리할까요?',
        choices: [
          {
            id: 'a1-ask',
            title: '누가 왜 썼는지 적은 사유서와 참석자 명단을 부탁하기',
            detail: '업무로 쓴 게 맞다면 증빙을 받고, 개인 결제라면 회사로 돌려받는 방법을 안내합니다.',
            styleTag: '근거 확인형',
            reaction: '과장님이 참석자 명단과 사유서를 보내왔고, 나중에 감사에서도 문제없이 넘어갔습니다.',
            roleTakeaway: '서명보다 증빙이 먼저입니다. 경영·사무는 회사 돈이 바르게 쓰였는지 확인하는 일입니다.',
          },
          {
            id: 'a1-pass',
            title: '팀장님 서명이 있으니 그대로 처리하기',
            detail: '윗사람이 확인했으니 따로 묻지 않고 회식비로 정산합니다.',
            styleTag: '서명 신뢰형',
            reaction: '몇 달 뒤 세무 점검에서 "휴일 심야 술값은 개인 사용으로 본다"는 지적을 받아 다시 정리했습니다.',
            roleTakeaway: '서명은 확인했다는 표시일 뿐, 쓴 이유를 대신 증명해 주지는 않습니다.',
          },
          {
            id: 'a1-reject',
            title: '"규정 위반이에요" 한 줄만 적어 반려하기',
            detail: '어떤 서류가 있으면 되는지는 안내하지 않고 돌려보냅니다.',
            styleTag: '원칙 통보형',
            reaction: '과장님이 무엇을 더 내야 하는지 몰라 세 번이나 다시 물어 왔습니다.',
            roleTakeaway: '반려할 때는 무엇을 내면 되는지까지 알려 줘야 일이 끝납니다.',
          },
        ],
      },
      {
        id: 'admin-scene-2',
        timeLabel: '오후 2:00',
        title: '급하다는 결재 요청',
        situation:
          '다른 팀이 380만 원짜리 외부 업체 계약을 "급하니까 팀장님 선에서 끝내 달라"고 합니다. 회사 규칙상 팀장님은 100만 원 미만까지만 최종 결재할 수 있고, 계약은 법무팀 확인도 받아야 합니다.',
        quoteAuthor: '마케팅팀 과장',
        quoteText: '촬영이 다음 주라 오늘 꼭 결재가 나야 해요. 한 번만 봐주세요!',
        image: DESIGNER_TRACKS['admin-fpa'].heroImage,
        question: '이 요청에 어떻게 답할까요?',
        choices: [
          {
            id: 'a2-route',
            title: '규칙에 맞는 결재 순서를 알려 주고, 확인할 팀에 미리 연락해 두기',
            detail: '본부장님 결재와 법무·재무팀 확인이 필요하다고 설명하고, 오늘 안에 끝나도록 미리 서류를 보냅니다.',
            styleTag: '규정 안내형',
            reaction: '결재 단계는 늘었지만 한 번에 승인이 나서 촬영 일정도 지켰습니다.',
            roleTakeaway: '규칙을 지키면서도 빨리 끝날 길을 같이 찾아 주는 것이 사무 직무의 조율입니다.',
          },
          {
            id: 'a2-skip',
            title: '급하다니까 팀장님 결재로만 올려 주기',
            detail: '확인 단계를 건너뛰고 요청대로 처리합니다.',
            styleTag: '요청 수용형',
            reaction: '나중에 계약서 조항에 문제가 발견됐는데 법무 확인이 없어 책임 소재가 꼬였습니다.',
            roleTakeaway: '확인 단계는 회사를 지키는 장치입니다. 급하다고 건너뛰면 더 큰 일이 생깁니다.',
          },
          {
            id: 'a2-split',
            title: '190만 원씩 두 건으로 나눠 올리자고 제안하기',
            detail: '금액을 쪼개서 팀장님 선에서 끝낼 수 있게 맞춥니다.',
            styleTag: '편법 제안형',
            reaction: '감사에서 "결재 한도를 피하려고 쪼갰다"는 지적을 받아 담당자 모두 경위서를 썼습니다.',
            roleTakeaway: '규칙을 피해 가는 방법은 결국 기록에 남습니다.',
          },
        ],
      },
      {
        id: 'admin-scene-3',
        timeLabel: '오후 5:00',
        title: '창고 정리 지시',
        situation:
          '팀장님이 창고가 꽉 찼다며 "3년 지난 회계 서류랑 2년 전 퇴사자 계약서 박스는 오늘 다 버려 달라"고 합니다. 그런데 회계 서류는 5년, 근로계약서는 3년 동안 보관하도록 법으로 정해져 있습니다.',
        quoteAuthor: '총무팀장',
        quoteText: '어차피 다시 볼 일 없잖아요. 오늘 파쇄 업체 부를게요.',
        image: DESIGNER_TRACKS['admin-hr'].heroImage,
        question: '팀장님께 어떻게 말할까요?',
        choices: [
          {
            id: 'a3-propose',
            title: '보관 기간이 지난 박스만 골라 버리고, 나머지는 근거와 함께 다른 보관 방법을 제안하기',
            detail: '법으로 정한 보관 기간을 정리해 보여 드리고, 스캔 보관이나 외부 문서 창고를 대안으로 냅니다.',
            styleTag: '대안 제시형',
            reaction: '팀장님이 "몰랐네요, 덕분에 큰일 날 뻔했어요" 하며 스캔 보관을 바로 승인했습니다.',
            roleTakeaway: '지시를 그냥 거절하지 않고 근거와 대안을 함께 드리는 것이 좋은 보고입니다.',
          },
          {
            id: 'a3-obey',
            title: '팀장님 지시이니 오늘 전부 파쇄하기',
            detail: '보관 기간을 확인하지 않고 말씀대로 처리합니다.',
            styleTag: '지시 이행형',
            reaction: '다음 해 세무 조사에서 서류를 내지 못해 회사가 불이익을 받았습니다.',
            roleTakeaway: '서류마다 법으로 정한 보관 기간이 있습니다. 확인 없이 버리면 되돌릴 수 없습니다.',
          },
          {
            id: 'a3-keep',
            title: '"전부 보관해야 해요" 하고 아무것도 버리지 않기',
            detail: '보관 기간이 지난 서류까지 모두 그대로 둡니다.',
            styleTag: '전부 보관형',
            reaction: '창고 문제가 그대로 남아 팀장님이 같은 지시를 다음 주에 또 내렸습니다.',
            roleTakeaway: '버려도 되는 것과 지켜야 하는 것을 나눠야 문제가 실제로 풀립니다.',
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
        ? '빠진 조건을 먼저 묻고 균형을 맞추는 쪽이었어요.'
        : '시선과 분위기의 변화를 과감히 시도하는 쪽이었어요.',
      description: '조건을 먼저 묻고 모호한 요청을 선택지로 정리해 타협점을 찾는 일이 실무 디자이너의 하루입니다.',
      tags: uniqueTags,
    }
  }

  if (roleId === 'admin') {
    const hasCoreFlow =
      uniqueTags.includes('근거 확인형') || uniqueTags.includes('규정 안내형') || uniqueTags.includes('대안 제시형')
    return {
      headline: hasCoreFlow
        ? '규칙을 지키면서 상대가 덜 곤란할 길을 찾는 쪽이었어요.'
        : '요청을 빨리 끝내는 데 마음이 먼저 가는 쪽이었어요.',
      description: '숫자와 서류를 확인하고, 규칙을 안내하면서 대안을 함께 내는 일이 경영·사무의 하루입니다.',
      tags: uniqueTags,
    }
  }

  const hasBalancedSales =
    uniqueTags.includes('경청·신뢰형') ||
    uniqueTags.includes('현장 해결형') ||
    uniqueTags.includes('상생 협상형')
  return {
    headline: hasBalancedSales
      ? '상대 이야기를 듣고 양쪽이 받아들일 안을 찾는 쪽이었어요.'
      : '기회가 보이면 빠르게 밀어붙이는 쪽이었어요.',
    description: '상대가 망설이는 이유를 묻고 현장에서 함께 풀 대안을 찾는 일이 영업의 하루입니다.',
    tags: uniqueTags,
  }
}

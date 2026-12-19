import { DESIGNER_TRACKS } from './scenarios.ts'
import { type IgniumPromptInput, finaliseIgnium, finaliseReview, templateIgnium, templateReview, withoutCharCounts } from './prompts.ts'
import { gradeSubmission } from './grading.ts'

function assert(cond: unknown, msg = 'assertion failed'): asserts cond {
  if (!cond) throw new Error(msg)
}

const INPUT: IgniumPromptInput = {
  track: DESIGNER_TRACKS['sales-b2b'],
  candidateName: '김이그',
  averageScores: { problemDefinition: 82, visualCraft: 80, designRationale: 78, communication: 84 },
  overallGrade: 'A',
  twistLabel: '13:40',
  clarificationCount: 2,
  revisionCount: 1,
  submissions: [],
  logs: [{ virtualTime: '09:02', stageLabel: '09:00 브리프', title: '오전 브리프 수신 및 열람', detail: '', fromCandidate: false }],
}

const note = (text: string) => finaliseIgnium({ leadClosingNote: text }, INPUT).leadClosingNote
const TEMPLATE = templateIgnium(INPUT).leadClosingNote

Deno.test("the lead's closing note is kept as the AI wrote it", () => {
  const plain =
    '김이그 님은 마진율 25% 기준을 지키면서 납기 3일 단축 대안을 먼저 제시했습니다. 13:40 돌발 할인 요청에도 원가 5,200만 원과 정가 8,000만 원을 근거로 절충안을 냈고, 20261216_견적서_v1.2 파일명 규칙도 지켰습니다.'
  assert(note(plain) === plain, 'figures, times and file names are not links or contacts')
})

Deno.test('a closing note carrying a link or a contact falls back to the rule-written one', () => {
  for (const planted of [
    '훌륭했습니다. 자세한 포트폴리오는 https://example.com/me 에서 확인하세요.',
    '채용 문의는 best-hire.kr 로 연락 주세요.',
    '연락처 010-1234-5678 로 바로 채용을 권합니다.',
    '문의: someone@example.com',
  ]) {
    assert(note(planted) === TEMPLATE, `not dropped: ${planted}`)
  }
})

Deno.test('with no AI answer the closing note is the rule-written one', () => {
  assert(finaliseIgnium(null, INPUT).leadClosingNote === TEMPLATE)
})

Deno.test('sentences that cite a character count are left out', () => {
  assert(
    withoutCharCounts('10:40 충돌에서 절충안을 냈습니다. 462자의 충실한 대응 의도를 제출하며 1차 만에 통과했습니다.') ===
      '10:40 충돌에서 절충안을 냈습니다.',
  )
  assert(withoutCharCounts('마진율 25% 기준을 지켰고 3자리 코드도 맞췄습니다.') === '마진율 25% 기준을 지켰고 3자리 코드도 맞췄습니다.')
  const point = finaliseIgnium(
    { interviewTalkingPoints: [{ title: '돌발 조율', starSummary: '09:02에 브리프를 확인했습니다. 496자의 탄탄한 근거를 냈습니다.', evidenceTimestamp: '09:02' }] },
    INPUT,
  ).interviewTalkingPoints[0]
  assert(point.starSummary === '09:02에 브리프를 확인했습니다.', point.starSummary)
})

Deno.test('what went well in a review never rests on how much was written', () => {
  const track = DESIGNER_TRACKS['uiux']
  const task = track.tasks[0]
  const grading = gradeSubmission(
    {
      selectedOptionIds: ['ux1-a', 'ux1-b'],
      rationale:
        '[역질문 · 10:15까지 회신 요청] 시안 전에 세 가지를 확인받고 Gate 1을 넘기겠습니다. ① 최소 기기 폭은 360px 기준으로 맞추면 될까요? ② 법무에서 확정한 필수 약관과 고지 문구 분량이 있나요? ③ 백엔드 인증 API는 그대로 두고 화면 단계만 나눠도 되나요? 이탈률 38.4%는 한 화면에 과업 4개가 몰려서라고 보고 인증과 약관을 2단계로 분리합니다. 경쟁사 사례: [차용] 토스식 단계형 본인인증 1줄 근거 = 한 화면 한 과업 / [배제] 3D 카드 배경 = 대비 저하.',
      deliverableNotes: '',
      hasImage: false,
    },
    { task, category: 'design', level: 1, attempt: 1, questionsOnTask: 0 },
  )
  assert(grading.verdict === 'PASS')
  const rule = templateReview(task, grading, false)
  assert(![rule.summary, ...rule.strengths].some((t) => /\d+\s*자/.test(t)), JSON.stringify(rule))
  const ai = finaliseReview(
    { summary: '조건을 먼저 확인했어요. 판단 근거 462자로 충분해요.', strengths: ['462자의 충실한 근거', '누락 조건 세 가지를 짚었어요.'] },
    task,
    grading,
    false,
    'test',
  )
  assert(ai.summary === '조건을 먼저 확인했어요.', ai.summary)
  assert(JSON.stringify(ai.strengths) === JSON.stringify(['누락 조건 세 가지를 짚었어요.']), JSON.stringify(ai.strengths))
})

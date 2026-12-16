import { DESIGNER_TRACKS } from './scenarios.ts'
import { type IgniumPromptInput, finaliseIgnium, templateIgnium } from './prompts.ts'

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

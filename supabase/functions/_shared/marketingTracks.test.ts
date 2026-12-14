import {
  AGENCY_RFP_QUERY_IDS,
  BRAND_INFLUENCER_FLAGGED_IDS,
  CRM_EXCLUDED_IDS,
  CRM_QA_FAILED_IDS,
  EXAM_KEYS,
  NUMERIC_KEYS,
  OPTION_QUALITY,
  PERFORMANCE_UTM_FLAGGED_IDS,
  TARGET_KEYS,
} from './answerKeys.server.ts'
import {
  MARKETING_ENTRANCE_EXAMS,
  MARKETING_LEVEL_HINTS,
  MARKETING_LV3_CHALLENGES,
  MARKETING_LV4_CHALLENGES,
  MARKETING_TRACKS,
  computeMarketingCertificateMetrics,
} from './marketingTracks.ts'
import { gradeSubmission } from './grading.ts'
import { DESIGNER_TRACKS, TRACK_LIST } from './scenarios.ts'
import { ENTRANCE_EXAMS } from './entranceExam.ts'
import type { CompetencyLevel, TaskScenario } from './types.ts'

function assert(cond: unknown, msg = 'assertion failed'): asserts cond {
  if (!cond) throw new Error(msg)
}

const tracks = Object.values(MARKETING_TRACKS)
const tasks = tracks.flatMap((t) => t.tasks)
const task = (id: string): TaskScenario => {
  const found = tasks.find((t) => t.id === id)
  if (!found) throw new Error(`no task ${id}`)
  return found
}
const num = (cell: string) => Number(cell.replace(/[^0-9.-]/g, ''))
const rows = (id: string) => task(id).salesConfig?.auditTable?.rows ?? []
const expected = (id: string) => NUMERIC_KEYS[id]
const same = (a: string[], b: string[]) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort())

Deno.test('marketing tracks are wired into the shared lists', () => {
  for (const t of tracks) {
    assert(DESIGNER_TRACKS[t.id] === t, `${t.id} missing from DESIGNER_TRACKS`)
    assert(TRACK_LIST.includes(t), `${t.id} missing from TRACK_LIST`)
    assert(t.category === 'marketing', `${t.id} is not in the marketing family`)
    assert(ENTRANCE_EXAMS[t.id]?.length === 5, `${t.id} needs 5 exam questions`)
  }
})

Deno.test('every marketing track has the workday shape the clock expects', () => {
  for (const t of tracks) {
    assert(t.tasks.length === 4, `${t.id}: 4 tasks`)
    assert(t.tasks.filter((x) => x.isTwist).length === 1, `${t.id}: one twist`)
    const slots = t.tasks.filter((x) => !x.isTwist).map((x) => x.timeSlot)
    assert(JSON.stringify(slots) === JSON.stringify(['09:00', '11:00', '16:00']), `${t.id}: ${slots}`)
    assert(t.pipelineSteps?.length === 5, `${t.id}: 5 pipeline steps`)
    for (const x of t.tasks) {
      assert(x.id.startsWith(`${t.id}-`), `${x.id} is not named after its track`)
      assert(MARKETING_LEVEL_HINTS[x.id], `${x.id}: no LV.1/2 hint`)
      assert(MARKETING_LV3_CHALLENGES[x.id]?.startsWith('[LV.3]'), `${x.id}: no LV.3 mission`)
      assert(MARKETING_LV4_CHALLENGES[x.id]?.startsWith('[LV.4]'), `${x.id}: no LV.4 mission`)
      for (const o of x.options) assert(o.id in OPTION_QUALITY, `${x.id}: ${o.id} has no rating`)
      assert(x.options.some((o) => OPTION_QUALITY[o.id] === 'best'), `${x.id}: no best option`)
      const cfg = x.salesConfig
      if (cfg?.inputMode === 'select-targets') {
        const ids = new Set(cfg.auditTable?.rows.map((r) => r.id))
        const truth = TARGET_KEYS[x.id] ?? []
        assert(truth.length > 0, `${x.id}: no answer key`)
        assert(cfg.targetCount === truth.length, `${x.id}: targetCount ${cfg.targetCount} ≠ ${truth.length}`)
        for (const id of truth) assert(ids.has(id), `${x.id}: ${id} is not in the table`)
      }
      if (cfg?.auditTable) {
        for (const r of cfg.auditTable.rows) {
          assert(r.cells.length === cfg.auditTable.columns.length, `${x.id}/${r.id}: cell count`)
          assert(r.cells[0] === r.id, `${x.id}/${r.id}: the first cell holds the row id`)
        }
      }
      if (cfg?.inputMode === 'numeric') assert(cfg.numericInput, `${x.id}: numeric task without a figure`)
    }
  }
  for (const exam of Object.values(MARKETING_ENTRANCE_EXAMS)) {
    for (const q of exam) {
      const k = EXAM_KEYS[q.id]
      assert(k && k.correctIndex >= 0 && k.correctIndex < q.choices.length && k.explanation, `${q.id}: answer out of range`)
      assert(!('correctIndex' in q), `${q.id}: the answer is back in the public question`)
    }
  }
})

/* ---------- The figures agree with the data they come from ---------- */

Deno.test('ROAS 800%: the dashboard double counts carts, purchases alone give the expected ROAS', () => {
  const r = rows('mkt-performance-01')
  const spend = r.reduce((s, x) => s + (x.cells[2].includes('같은 세트') ? 0 : num(x.cells[2])), 0)
  const all = r.reduce((s, x) => s + num(x.cells[6]), 0)
  const purchases = r.filter((x) => x.cells[3].startsWith('구매 완료')).reduce((s, x) => s + num(x.cells[6]), 0)
  assert(spend === 2_700_000, `spend ${spend}`)
  assert(Math.round((all / spend) * 100) === 800, `dashboard ROAS ${(all / spend) * 100}`)
  assert(purchases === 9_450_000, `purchase value ${purchases}`)
  assert((purchases / spend) * 100 === expected('mkt-performance-01'), `ROAS ${(purchases / spend) * 100}`)
})

Deno.test('UTM 검수: the company rule picks exactly the answer key', () => {
  const lowerSnake = /^[a-z0-9_]+$/
  const broken = rows('mkt-performance-02')
    .filter((x) => {
      const [source, medium, campaign] = x.cells.slice(2, 5)
      const content = x.cells[5]
      const required = [source, medium, campaign]
      return required.some((v) => !lowerSnake.test(v)) || !lowerSnake.test(content) || x.cells[6] !== '200 OK'
    })
    .map((x) => x.id)
  assert(same(broken, PERFORMANCE_UTM_FLAGGED_IDS), `broken ${broken}`)
})

Deno.test('학습 단계: the CPA is the spend over conversions and 25% above target', () => {
  assert(562_500 / 18 === expected('mkt-performance-03'))
  assert(562_500 / 18 === 25_000 * 1.25)
})

Deno.test('1주차 리포트: spend is half the budget and the ROAS follows the table', () => {
  const r = rows('mkt-performance-04')
  const spend = r.reduce((s, x) => s + num(x.cells[3]), 0)
  const revenue = r.reduce((s, x) => s + num(x.cells[4]), 0)
  assert(spend === 27_000_000 / 2, `spend ${spend}`)
  assert(revenue === 51_300_000, `revenue ${revenue}`)
  assert((revenue / spend) * 100 === expected('mkt-performance-04'), `ROAS ${(revenue / spend) * 100}`)
})

Deno.test('카피 검수: the flagged lines are the unsupported claims', () => {
  const claim = /최초|1위|100%|치료/
  const flagged = rows('mkt-brand-01')
    .filter((x) => claim.test(x.cells[2]) && x.cells[3] === '—')
    .map((x) => x.id)
  const key = TARGET_KEYS['mkt-brand-01'] ?? []
  assert(same(flagged, key), `flagged ${flagged}`)
})

Deno.test('인플루언서 검수: the answer key is the hidden or vague disclosures', () => {
  const bad = rows('mkt-brand-02')
    .filter((x) => /맨 아래|맨 끝|더보기/.test(x.cells[3]) || /#체험|#감사합니다|"#AD" 단독|#선물받음|라벨 끔/.test(x.cells[4]))
    .map((x) => x.id)
  assert(same(bad, BRAND_INFLUENCER_FLAGGED_IDS), `bad ${bad}`)
})

Deno.test('검색량 증가율 follows the daily averages in the brief', () => {
  assert(((1_736 - 1_240) / 1_240) * 100 === expected('mkt-brand-04'))
})

Deno.test('모수 추출: the send rule excludes exactly the answer key', () => {
  // Cart added on or after 12/16 09:00, unpaid, marketing consent Y, no opt-out
  const keep = (x: { cells: string[] }) => {
    const [md, hm] = x.cells[1].split(' ')
    const stamp = Number(md.replace('-', '')) * 10_000 + Number(hm.replace(':', ''))
    return stamp >= 12_160_900 && x.cells[2] === '미결제' && x.cells[3] === 'Y' && x.cells[4] === '미등록'
  }
  const excluded = rows('mkt-crm-01').filter((x) => !keep(x)).map((x) => x.id)
  assert(same(excluded, CRM_EXCLUDED_IDS), `excluded ${excluded}`)
})

Deno.test('Lift: the template split and the incremental purchases add up', () => {
  const [test, control] = rows('mkt-crm-02')
  const testN = num(test.cells[2])
  const controlN = num(control.cells[2])
  assert(testN + controlN === 8_000 && controlN / 8_000 === 0.1, 'the 7,200 / 800 split')
  const lift = num(test.cells[5]) / testN - num(control.cells[5]) / controlN
  assert(Math.round(lift * testN) === expected('mkt-crm-02'), `incremental ${lift * testN}`)
})

Deno.test('야간 발송: night consent minus its opt-outs is the expected reach', () => {
  const r = rows('mkt-crm-03')
  const night = num(r.find((x) => x.id === 'CS-04')!.cells[2])
  const nightOut = num(r.find((x) => x.id === 'CS-05')!.cells[2])
  assert(night - nightOut === expected('mkt-crm-03'))
})

Deno.test('발송 검수표: the failed items are the empty settings and the trailing (광고)', () => {
  const failed = rows('mkt-crm-04')
    .filter((x) => /입력 없음|설정 안 됨/.test(x.cells[2]) || (x.cells[1] === '메시지 문구' && !x.cells[2].startsWith('"(광고)')))
    .map((x) => x.id)
  assert(same(failed, CRM_QA_FAILED_IDS), `failed ${failed}`)
})

Deno.test('RFP: the key is the ambiguous terms and the dates that do not fit before launch', () => {
  const launch = new Date('2026-12-14')
  const confirm = new Date('2026-12-13')
  assert((launch.getTime() - confirm.getTime()) / 86_400_000 < 2, 'the confirmation date leaves no D-2 buffer')
  // The RFP arrives on 12/3, already later than D-14 (11/30) for the review submission
  assert(new Date('2026-12-03') > new Date('2026-11-30'))
  assert(same(AGENCY_RFP_QUERY_IDS, ['RFP-03', 'RFP-04', 'RFP-07', 'RFP-08']))
})

Deno.test('미디어 플랜: the template figures follow from budget, CPC and CVR', () => {
  const r = rows('mkt-agency-02')
  const budget = r.reduce((s, x) => s + num(x.cells[3]), 0)
  const conversions = r.map((x) => (num(x.cells[3]) / num(x.cells[5])) * (num(x.cells[6]) / 100))
  assert(budget === 27_000_000, `budget ${budget}`)
  assert(JSON.stringify(conversions.map(Math.round)) === JSON.stringify([540, 540, 270]), `conversions ${conversions}`)
  const total = conversions.reduce((s, x) => s + x, 0)
  assert(Math.round(total) === 1_350)
  assert(Math.round(budget / total) === expected('mkt-agency-02'))
})

Deno.test('CVR 0%: the budget still at risk is the day’s budget less what is spent', () => {
  assert(5_000_000 - 2_200_000 === expected('mkt-agency-03'))
})

Deno.test('정산: the bill is the confirmed spend plus 15%, and the draft is off by the booked line', () => {
  const r = rows('mkt-agency-04')
  const actual = r.reduce((s, x) => s + num(x.cells[3]), 0)
  const draft = r.reduce((s, x) => s + num(x.cells[4]), 0)
  assert(actual === 21_774_600, `actual ${actual}`)
  assert(Math.round(actual * 1.15) === expected('mkt-agency-04'), `bill ${actual * 1.15}`)
  assert(draft - actual === 87_350, `draft gap ${draft - actual}`)
})

/* ---------- Grading ---------- */

function grade(id: string, level: CompetencyLevel, answer: Partial<Parameters<typeof gradeSubmission>[0]>) {
  return gradeSubmission(
    { selectedOptionIds: [], rationale: '', deliverableNotes: '', hasImage: false, ...answer },
    { task: task(id), category: 'marketing', level, attempt: 1, questionsOnTask: 0 },
  )
}

const NIGHT_GOOD =
  '정보통신망법 제50조에 따라 21시부터 다음 날 8시 사이에는 별도 야간 수신 동의를 받은 고객에게만 광고 푸시를 보낼 수 있습니다. ' +
  '야간 동의자 16,300명 중 수신거부 700명을 빼면 15,600명입니다. (광고) 표기와 무료 수신거부 방법은 빼면 불법 스팸이 됩니다. ' +
  '대안으로 오늘 20:30 전에 마케팅 동의자에게 보내는 안과 22시에 야간 동의자 15,600명에게만 보내는 안을 함께 올리겠습니다.'

Deno.test('a marketing numeric twist passes with the right figure and is sent back with a wrong one', () => {
  const ok = grade('mkt-crm-03', 1, { selectedOptionIds: ['mc3-a'], rationale: NIGHT_GOOD, sales: { numericValue: 15_600 } })
  assert(ok.verdict === 'PASS', JSON.stringify(ok.checks.filter((c) => !c.passed)))
  const off = grade('mkt-crm-03', 1, { selectedOptionIds: ['mc3-a'], rationale: NIGHT_GOOD, sales: { numericValue: 61_600 } })
  assert(off.verdict === 'REVISE')
  assert(!off.salesEval?.summaryLine.includes('15,600'), off.salesEval?.summaryLine)
  const trap = grade('mkt-crm-03', 1, { selectedOptionIds: ['mc3-b'], rationale: NIGHT_GOOD, sales: { numericValue: 15_600 } })
  assert(trap.verdict === 'REVISE')
})

Deno.test('a marketing audit task is graded on the rows picked', () => {
  const rationale =
    'UTM-03 Facebook과 UTM-07 Instagram은 대문자라 GA4에서 다른 매체로 갈라집니다. UTM-04는 utm_medium이 비었고 랜딩이 404라 배포에서 뺍니다. ' +
    'UTM-09는 캠페인 값에 공백, UTM-10은 utm_content에 한글이 있고, UTM-12는 utm_campaign이 비어 있습니다. 모두 영문 소문자와 언더바로 고치고 다시 클릭해 확인합니다.'
  const all = grade('mkt-performance-02', 2, {
    selectedOptionIds: ['mp2-a', 'mp2-c'],
    rationale,
    sales: { selectedTargetIds: PERFORMANCE_UTM_FLAGGED_IDS },
  })
  assert(all.verdict === 'PASS', JSON.stringify(all.checks.filter((c) => !c.passed)))
  assert(all.salesEval?.targetAccuracyPct === 100)
  const half = grade('mkt-performance-02', 2, { selectedOptionIds: ['mp2-a'], rationale, sales: { selectedTargetIds: ['UTM-03', 'UTM-01'] } })
  assert(half.verdict === 'REVISE')
})

Deno.test('the marketing certificate reads the twist’s 위기 대응 score', () => {
  const m = computeMarketingCertificateMetrics(MARKETING_TRACKS['mkt-crm'], {
    'mkt-crm-01': [{ salesEval: { targetAccuracyPct: 92 }, review: { scores: { communication: 70 } } }],
    'mkt-crm-02': [{ salesEval: { numericPassed: true }, review: { scores: { communication: 70 } } }],
    'mkt-crm-03': [{ salesEval: { numericPassed: true }, review: { scores: { communication: 84 } } }],
  })
  assert(m.auditRate === '92%' && m.numbersLabel === 'PASS' && m.crisisScore === 84, JSON.stringify(m))
})

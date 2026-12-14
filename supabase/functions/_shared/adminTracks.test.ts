import {
  ADMIN_ENTRANCE_EXAMS,
  ADMIN_LEVEL_HINTS,
  ADMIN_LV3_CHALLENGES,
  ADMIN_LV4_CHALLENGES,
  ADMIN_TRACKS,
  computeAdminCertificateMetrics,
} from './adminTracks.ts'
import {
  EXAM_KEYS,
  FPA_VARIANCE_IDS,
  GA_CARD_FLAGGED_IDS,
  GA_DISPOSABLE_BOX_IDS,
  NUMERIC_KEYS,
  OPTION_QUALITY,
  TARGET_KEYS,
} from './answerKeys.server.ts'
import { computeProgress, gradeSubmission } from './grading.ts'
import { DESIGNER_TRACKS, TRACK_LIST } from './scenarios.ts'
import { ENTRANCE_EXAMS } from './entranceExam.ts'
import type { CompetencyLevel, TaskScenario } from './types.ts'

function assert(cond: unknown, msg = 'assertion failed'): asserts cond {
  if (!cond) throw new Error(msg)
}

const tracks = Object.values(ADMIN_TRACKS)
const tasks = tracks.flatMap((t) => t.tasks)
const task = (id: string): TaskScenario => {
  const found = tasks.find((t) => t.id === id)
  if (!found) throw new Error(`no task ${id}`)
  return found
}
const num = (cell: string) => Number(cell.replace(/[^0-9.-]/g, ''))
const rows = (id: string) => task(id).salesConfig?.auditTable?.rows ?? []

Deno.test('admin tracks are wired into the shared lists', () => {
  for (const t of tracks) {
    assert(DESIGNER_TRACKS[t.id] === t, `${t.id} missing from DESIGNER_TRACKS`)
    assert(TRACK_LIST.includes(t), `${t.id} missing from TRACK_LIST`)
    assert(t.category === 'admin', `${t.id} is not in the admin family`)
    assert(ENTRANCE_EXAMS[t.id]?.length === 5, `${t.id} needs 5 exam questions`)
  }
})

Deno.test('every admin track has the workday shape the clock expects', () => {
  for (const t of tracks) {
    assert(t.tasks.length === 4, `${t.id}: 4 tasks`)
    assert(t.tasks.filter((x) => x.isTwist).length === 1, `${t.id}: one twist`)
    const slots = t.tasks.filter((x) => !x.isTwist).map((x) => x.timeSlot)
    assert(JSON.stringify(slots) === JSON.stringify(['09:00', '11:00', '16:00']), `${t.id}: ${slots}`)
    assert(t.pipelineSteps?.length === 5, `${t.id}: 5 pipeline steps`)
    for (const x of t.tasks) {
      assert(x.id.startsWith(`${t.id}-`), `${x.id} is not named after its track`)
      assert(ADMIN_LEVEL_HINTS[x.id], `${x.id}: no LV.1/2 hint`)
      assert(ADMIN_LV3_CHALLENGES[x.id]?.startsWith('[LV.3]'), `${x.id}: no LV.3 mission`)
      assert(ADMIN_LV4_CHALLENGES[x.id]?.startsWith('[LV.4]'), `${x.id}: no LV.4 mission`)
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
        }
      }
      if (cfg?.inputMode === 'numeric') {
        assert(cfg.numericInput, `${x.id}: numeric task without a figure`)
        assert(NUMERIC_KEYS[x.id] !== undefined, `${x.id}: no answer key`)
      }
    }
  }
  for (const exam of Object.values(ADMIN_ENTRANCE_EXAMS)) {
    for (const q of exam) {
      const k = EXAM_KEYS[q.id]
      assert(k && k.correctIndex >= 0 && k.correctIndex < q.choices.length && k.explanation, `${q.id}: answer out of range`)
      assert(!('correctIndex' in q), `${q.id}: the answer is back in the public question`)
    }
  }
})

/* ---------- The figures agree with the data they come from ---------- */

Deno.test('법인카드 대사: the expected gap is the ledger’s own gap', () => {
  const r = rows('admin-finance-02')
  const claimed = r.reduce((s, x) => s + num(x.cells[3]), 0)
  const booked = r.reduce((s, x) => s + (x.cells[4].includes('미기표') ? 0 : num(x.cells[4])), 0)
  assert(claimed === 1_102_820, `claimed total ${claimed}`)
  assert(claimed - booked === NUMERIC_KEYS['admin-finance-02'], `gap ${claimed - booked}`)
})

Deno.test('지연발급 가산세 is 1% of the supply value', () => {
  assert(NUMERIC_KEYS['admin-finance-03'] === 2_000_000 * 0.01)
})

Deno.test('P2P 검수: every flagged row has a reason in the data, the rest match', () => {
  const flagged = new Set(TARGET_KEYS['admin-finance-01'])
  const r = rows('admin-finance-01')
  const seen = new Map<string, string>()
  for (const x of r) {
    const [id, vendor, item, po, gr, iv, bizNo, supplied, issued] = x.cells
    const [registered, onInvoice] = bizNo.split(' / ')
    const supplyMonth = Number(supplied.slice(0, 2))
    const issuedMonth = Number(issued.slice(0, 2))
    const issuedDay = Number(issued.slice(3))
    const late = issuedMonth > supplyMonth + 1 || (issuedMonth === supplyMonth + 1 && issuedDay > 10)
    const key = [vendor, item, po, iv, supplied].join('|')
    const duplicate = seen.has(key)
    seen.set(key, id)
    const reason =
      num(po) !== num(iv) || /미입고/.test(gr) || registered !== onInvoice || late || /선물/.test(item) || duplicate
    assert(reason === flagged.has(id), `${id}: flagged ${flagged.has(id)}, reason in data ${reason}`)
  }
})

Deno.test('손익표: subtotals add up and the variance rule picks the answer key', () => {
  const r = rows('admin-fpa-01')
  const byName = Object.fromEntries(r.map((x) => [x.cells[1], x.cells.slice(2).map(Number)]))
  const sga = r.filter((x) => !['매출액', '매출원가', '영업이익'].includes(x.cells[1]))
  for (const col of [0, 1, 2]) {
    const sgaSum = sga.reduce((s, x) => s + Number(x.cells[2 + col]), 0)
    assert(col !== 0 || sgaSum === 310, `plan SG&A ${sgaSum}`)
    assert(col !== 1 || sgaSum === 288, `actual SG&A ${sgaSum}`)
    const op = byName['매출액'][col] - byName['매출원가'][col] - sgaSum
    assert(op === byName['영업이익'][col], `operating income column ${col}: ${op}`)
  }
  const picked = r
    .filter((x) => x.cells[1] !== '영업이익')
    .filter((x) => {
      const diff = Number(x.cells[3]) - Number(x.cells[2])
      return Math.abs(diff) >= 10 && Math.abs(diff / Number(x.cells[2])) >= 0.05
    })
    .map((x) => x.id)
  assert(JSON.stringify(picked) === JSON.stringify(FPA_VARIANCE_IDS), `picked ${picked}`)
  assert(NUMERIC_KEYS['admin-fpa-02'] === 638 - 680 + 35)
})

Deno.test('일할계산: the table’s correct rows follow the rule, and the expected figure does too', () => {
  const daysIn = (range: string) => {
    const [from, to] = range.split(' ~ ').map((d) => Number(d.slice(3)))
    return to - from + 1
  }
  for (const x of rows('admin-hr-02')) {
    if (x.cells[2] !== '11월분 소급') continue
    const due = Math.floor((num(x.cells[3]) * daysIn(x.cells[4])) / 30)
    const entered = num(x.cells[5])
    assert((due === entered) === (x.id !== 'PY-02'), `${x.id}: due ${due}, entered ${entered}`)
  }
  assert(NUMERIC_KEYS['admin-hr-02'] === (3_000_000 * 13) / 30)
  assert(NUMERIC_KEYS['admin-hr-03'] === (3_135_000 / 209) * 8 * 5)
})

Deno.test('복합기 품의: the yearly budget is the chosen vendor’s rent × 12', () => {
  const a = rows('admin-ga-02').find((x) => x.id === 'QT-A')
  assert(a && NUMERIC_KEYS['admin-ga-02'] === num(a.cells[1]) * 12)
})

Deno.test('법인카드 검수: weekdays match the 2026 calendar and the key catches every rule', () => {
  const names = ['일', '월', '화', '수', '목', '금', '토']
  for (const x of rows('admin-ga-01')) {
    const m = x.cells[1].match(/^(\d{2})-(\d{2}) \((.)\) (\d{2}):/)
    assert(m, `${x.id}: date format`)
    const weekday = names[new Date(Date.UTC(2026, Number(m[1]) - 1, Number(m[2]))).getUTCDay()]
    assert(weekday === m[3], `${x.id}: 2026-${m[1]}-${m[2]} is ${weekday}, not ${m[3]}`)
    const hour = Number(m[4])
    const weekend = weekday === '토' || weekday === '일'
    const excused = /사유서/.test(x.cells[6])
    const reason =
      ((weekend || hour >= 22) && !excused) ||
      /주점|상품권/.test(x.cells[3]) ||
      /미기재|개인/.test(x.cells[6])
    assert(reason === GA_CARD_FLAGGED_IDS.includes(x.id), `${x.id}: reason in data ${reason}`)
  }
})

Deno.test('보존연한: the boxes past their period are the answer key', () => {
  const now = 2026
  const disposable = rows('admin-ga-04')
    .filter((x) => {
      const [, doc, year] = x.cells
      const y = Number(year.slice(0, 4))
      const keep = /상업장부/.test(doc) ? 10 : /역외/.test(doc) ? 7 : /전표/.test(doc) ? 5 : /근로계약서/.test(doc) ? 3 : 1
      return y + keep < now
    })
    .map((x) => x.id)
  assert(JSON.stringify(disposable) === JSON.stringify(GA_DISPOSABLE_BOX_IDS), `disposable ${disposable}`)
})

/* ---------- Grading ---------- */

function grade(id: string, level: CompetencyLevel, answer: Partial<Parameters<typeof gradeSubmission>[0]>) {
  return gradeSubmission(
    { selectedOptionIds: [], rationale: '', deliverableNotes: '', hasImage: false, ...answer },
    { task: task(id), category: 'admin', level, attempt: 1, questionsOnTask: 0 },
  )
}

const TAX_GOOD =
  '감마디자인 건은 공급일이 11월 25일이라 발급 기한이 오늘 12월 10일입니다. 12일에 발행하면 기한을 이틀 넘겨 ' +
  '지연발급 가산세 1%가 붙고, 공급가액 200만 원 기준 2만 원입니다. 박소라 대리님께 오늘 안에 발급해 달라고 회신하고, ' +
  '오늘 발급이 어려우면 가산세 금액과 경위를 회계팀장님께 보고하겠습니다.'

Deno.test('a numeric task passes with the right figure and is sent back with a wrong one', () => {
  const ok = grade('admin-finance-03', 1, { selectedOptionIds: ['fa3-a'], rationale: TAX_GOOD, sales: { numericValue: 20_000 } })
  assert(ok.verdict === 'PASS', JSON.stringify(ok.checks.filter((c) => !c.passed)))
  assert(ok.salesEval?.numericPassed === true)
  assert(ok.scores.visualCraft >= 88, `figure score ${ok.scores.visualCraft}`)

  const off = grade('admin-finance-03', 1, { selectedOptionIds: ['fa3-a'], rationale: TAX_GOOD, sales: { numericValue: 40_000 } })
  assert(off.verdict === 'REVISE')
  assert(off.checks.find((c) => c.code === 'numeric')?.passed === false)
  // A wrong figure does not give the right one away
  assert(!off.salesEval?.formulaNote?.includes('20,000'), off.salesEval?.formulaNote)
  assert(!off.salesEval?.summaryLine.includes('20,000'), off.salesEval?.summaryLine)

  const none = grade('admin-finance-03', 1, { selectedOptionIds: ['fa3-a'], rationale: TAX_GOOD })
  assert(none.salesEval?.numericPassed === false)
})

Deno.test('an audit task is graded on the rows picked', () => {
  const rationale =
    'CD-03은 일요일 마트 결제인데 목적과 사유서가 없고, CD-04는 사전 품의 없는 상품권, CD-05는 심야 와인바에 거래처명 미기재, ' +
    'CD-09는 본인이 개인 구매라고 적어 환수 대상, CD-11은 참석자·목적 미기재, CD-12는 일요일 23시 호프집이라 반려하고 ' +
    '사유서·참석자 명단을 받거나 환수합니다. 사용 일시·업종·증빙을 건마다 확인했습니다.'
  const all = grade('admin-ga-01', 2, { selectedOptionIds: ['ga1-a', 'ga1-c'], rationale, sales: { selectedTargetIds: GA_CARD_FLAGGED_IDS } })
  assert(all.verdict === 'PASS', JSON.stringify(all.checks.filter((c) => !c.passed)))
  assert(all.salesEval?.targetAccuracyPct === 100)
  const half = grade('admin-ga-01', 2, { selectedOptionIds: ['ga1-a'], rationale, sales: { selectedTargetIds: ['CD-12', 'CD-01', 'CD-04'] } })
  assert(half.verdict === 'REVISE')
  assert(half.checks.find((c) => c.code === 'target-accuracy')?.passed === false)
})

Deno.test('a matched figure earns XP and the certificate counts it', () => {
  const p = computeProgress(1, 0, [
    { kind: 'pass', at: 't', taskId: 'admin-finance-03', attempt: 2, isTwist: false, salesEval: { numericPassed: true, summaryLine: '' } },
  ])
  assert(p.lastGain?.reason.includes('수치 정합성 PASS +30'), p.lastGain?.reason)
  const m = computeAdminCertificateMetrics(ADMIN_TRACKS['admin-finance'], {
    'admin-finance-01': [{ salesEval: { targetAccuracyPct: 83 }, review: { scores: { designRationale: 80 } } }],
    'admin-finance-02': [{ salesEval: { numericPassed: true }, review: { scores: { designRationale: 80 } } }],
    'admin-finance-03': [{ salesEval: { numericPassed: false }, review: { scores: { designRationale: 77 } } }],
  })
  assert(m.auditRate === '83%' && m.numbersLabel === 'FAIL' && m.crisisScore === 77, JSON.stringify(m))
})

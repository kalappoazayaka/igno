import { useMemo, useState } from 'react'
import { AlertTriangle, Calculator, Check, Filter, Mail, Search } from 'lucide-react'
import { GlossaryText } from '@/workstation/components/Glossary'
import { StatusChip } from '@/workstation/components/IgnoBrand'
import {
  CRM_LEADS_DIRTY,
  RETAIL_ACCOUNTS_DIRTY,
  calculateMarginPct,
  calculatePromoRoiPct,
  formatKrwShort,
} from '@/workstation/data/salesData'
import type {
  CrmLeadHelper,
  CrmLeadRow,
  RetailAccountHelper,
  RetailAccountRow,
  SalesTableHelpers,
} from '@/workstation/data/salesData'
import type {
  AuditTable,
  InboxEmailItem,
  SalesQuantitativeEval,
  TaskDraft,
  TaskScenario,
} from '@/workstation/types/simulation'

/**
 * 5-Step Compact Sales Pipeline Stepper
 */
export function SalesPipelineStepper({
  steps,
  activeTaskOrder,
  allTasksPassed,
}: {
  steps: string[]
  activeTaskOrder: number
  allTasksPassed: boolean
}) {
  const activeStepIndex = allTasksPassed ? steps.length - 1 : Math.min(Math.max(0, activeTaskOrder - 1), steps.length - 1)

  return (
    <div className="mb-5 border border-[var(--border)] bg-[var(--ivory)] px-4 py-3 sm:px-5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="igno-overline">영업 진행 단계</span>
        <span className="tabular-nums text-[11px] font-medium text-[var(--charcoal)]">
          STEP 0{activeStepIndex + 1} / 0{steps.length}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
        {steps.map((label, idx) => {
          const isDone = allTasksPassed || idx < activeStepIndex
          const isCurrent = !allTasksPassed && idx === activeStepIndex
          return (
            <div
              key={label}
              className={`flex items-center gap-2 border px-2.5 py-2 text-[12px] transition-colors ${
                isCurrent
                  ? 'border-[var(--charcoal)] bg-[var(--charcoal)] font-semibold text-[var(--ivory)]'
                  : isDone
                    ? 'border-[var(--pass-border)] bg-[var(--pass-bg)] text-[var(--pass)]'
                    : 'border-[var(--border)] bg-[var(--sand)]/50 text-[var(--muted)]'
              }`}
            >
              <span className="tabular-nums shrink-0 text-[10.5px] opacity-75">0{idx + 1}</span>
              <span className="truncate">{label}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/**
 * Tabbed Virtual Inbox Switcher (2 authentic internal/customer emails)
 */
export function SalesInboxSwitcher({ emails }: { emails: InboxEmailItem[] }) {
  const [selectedId, setSelectedId] = useState(emails[0]?.id ?? '')
  const active = emails.find((e) => e.id === selectedId) ?? emails[0]
  if (!active) return null

  return (
    <div className="mt-5 border border-[var(--border)] bg-[var(--sand)]/45">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--sand)] px-3.5 py-2">
        <div className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--charcoal)]">
          <Mail className="h-3.5 w-3.5" />
          <span>받은 메일 {emails.length}건</span>
        </div>
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="가상 메일함 전환">
          {emails.map((mail, idx) => {
            const isSelected = mail.id === active.id
            return (
              <button
                key={mail.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedId(mail.id)}
                className={`border px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                  isSelected
                    ? 'border-[var(--charcoal)] bg-[var(--charcoal)] text-[var(--ivory)]'
                    : 'border-[var(--border)] bg-[var(--ivory)] text-[var(--charcoal)] hover:border-[var(--charcoal)]'
                }`}
              >
                {idx + 1}. {mail.tag}
              </button>
            )
          })}
        </div>
      </div>

      <div className="p-3.5 sm:p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border)] pb-2.5">
          <div className="text-[12.5px] font-semibold text-[var(--charcoal)]">
            {active.senderName}{' '}
            <span className="font-normal text-[var(--muted)]">&lt;{active.senderEmail}&gt;</span>
          </div>
          <span className="tabular-nums text-[11px] text-[var(--muted)]">{active.time}</span>
        </div>
        <div className="mt-2.5 text-[13.5px] font-semibold text-[var(--charcoal)]">{active.subject}</div>
        <div className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-[var(--graphite)]">
          {active.bodyParagraphs.map((p, i) => (
            <p key={i}><GlossaryText text={p} /></p>
          ))}
        </div>
      </div>
    </div>
  )
}

/**
 * The task's data table: a raw ledger to audit (경영·사무), or the sales tracks' dirty CSVs.
 */
export function SalesDataSandbox({
  sandboxType,
  auditTable,
  bare = false,
  helpers,
  onLogAction,
}: {
  sandboxType: 'crm-leads' | 'retail-accounts' | 'audit'
  auditTable?: AuditTable
  /** 어려움: the raw export only, with no marked rows, worked-out figures or cleaned view. */
  bare?: boolean
  /** Each row's diagnosis, sent by the server below 어려움; without it the table is bare. */
  helpers?: SalesTableHelpers | null
  onLogAction: (title: string, detail: string) => void
}) {
  if (sandboxType === 'audit') return auditTable ? <AuditSandbox table={auditTable} /> : null
  return <DirtyDataSandbox sandboxType={sandboxType} bare={bare} helpers={helpers} onLogAction={onLogAction} />
}

type CrmView = CrmLeadRow & Partial<CrmLeadHelper>
type RetailView = RetailAccountRow & Partial<Omit<RetailAccountHelper, 'anomalyTypes'>> & Pick<RetailAccountHelper, 'anomalyTypes'>

/**
 * A ledger shown as it came out of the system (ERP·HRMS·카드 관리시스템): no row is marked,
 * finding what is wrong is the candidate's job. Search narrows it; nothing is changed.
 */
function AuditSandbox({ table }: { table: AuditTable }) {
  const [query, setQuery] = useState('')
  const numeric = new Set(table.numericColumns ?? [])
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return table.rows
    return table.rows.filter((row) => row.cells.some((cell) => cell.toLowerCase().includes(q)))
  }, [query, table.rows])

  return (
    <div className="border border-[var(--border)] bg-[var(--ivory)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--sand)] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Filter className="h-3.5 w-3.5 text-[var(--charcoal)]" />
          <span className="font-mono text-[11.5px] font-semibold text-[var(--charcoal)]">
            {table.fileName}
          </span>
        </div>
        <span className="tabular-nums text-[11px] text-[var(--muted)]">{table.rows.length}행 · 원본 그대로</span>
      </div>

      <div className="flex items-center gap-2 border-b border-[var(--border)] px-3.5 py-2">
        <Search className="h-3.5 w-3.5 text-[var(--muted)]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ID, 거래처, 이름, 금액 검색..."
          aria-label={`${table.fileName} 검색`}
          className="w-full bg-transparent text-[12px] text-[var(--charcoal)] placeholder:text-[var(--stone)] focus:outline-none"
        />
      </div>

      <div className="max-h-80 overflow-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-[11.5px]">
          <thead className="sticky top-0 bg-[var(--sand)] text-[10.5px] tracking-[0.04em] text-[var(--muted)]">
            <tr className="border-b border-[var(--border)]">
              {table.columns.map((col, i) => (
                <th key={col} className={`px-2.5 py-2 font-medium ${numeric.has(i) ? 'text-right' : ''}`}>
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {rows.map((row) => (
              <tr key={row.id}>
                {row.cells.map((cell, i) => (
                  <td
                    key={i}
                    className={`px-2.5 py-2 ${
                      i === 0
                        ? 'tabular-nums whitespace-nowrap font-semibold text-[var(--charcoal)]'
                        : numeric.has(i)
                          ? 'tabular-nums whitespace-nowrap text-right text-[var(--charcoal)]'
                          : 'text-[var(--graphite)]'
                    }`}
                  >
                    <GlossaryText text={cell} />
                  </td>
                ))}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={table.columns.length} className="px-2.5 py-4 text-center text-[var(--muted)]">
                  검색 결과가 없어요.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {table.note && (
        <p className="border-t border-[var(--border)] px-3.5 py-2 text-[11px] text-[var(--muted)]">{table.note}</p>
      )}
    </div>
  )
}

/**
 * Interactive Dirty Data Sandbox Table (crm_leads_dirty.csv / retail_accounts_dirty.csv)
 */
function DirtyDataSandbox({
  sandboxType,
  bare: bareMode,
  helpers,
  onLogAction,
}: {
  sandboxType: 'crm-leads' | 'retail-accounts'
  bare: boolean
  helpers?: SalesTableHelpers | null
  onLogAction: (title: string, detail: string) => void
}) {
  // The diagnosis of each row comes from the server; without it there is nothing to mark
  const crmHelp = helpers?.crm
  const retailHelp = helpers?.retail
  const bare = bareMode || !(sandboxType === 'crm-leads' ? crmHelp : retailHelp)
  const crmData = useMemo<CrmView[]>(
    () => CRM_LEADS_DIRTY.map((r) => ({ ...r, ...(crmHelp?.[r.rowKey] ?? {}) })),
    [crmHelp],
  )
  const retailData = useMemo<RetailView[]>(
    () => RETAIL_ACCOUNTS_DIRTY.map((r) => ({ ...r, anomalyTypes: [], ...(retailHelp?.[r.rowKey] ?? {}) })),
    [retailHelp],
  )
  // 어려움 shows the export as it came: no colour marks, no diagnosis, no worked-out figures
  const tone = (cls: string) => (bare ? '' : cls)
  const [filterMode, setFilterMode] = useState<'all' | 'anomalies' | 'cleaned'>('all')
  const viewMode = bare ? 'all' : filterMode
  const [searchQuery, setSearchQuery] = useState('')
  const [cleanedApplied, setCleanedApplied] = useState(false)

  const handleToggleCleaned = (mode: 'all' | 'anomalies' | 'cleaned') => {
    setFilterMode(mode)
    if (mode === 'cleaned' && !cleanedApplied) {
      setCleanedApplied(true)
      onLogAction(
        sandboxType === 'crm-leads'
          ? 'CRM 더티 데이터(crm_leads_dirty.csv) 단위 정규화 및 결측·중복 제거 적용'
          : '유통 거래처 로그(retail_accounts_dirty.csv) 오타·음수 반품·중복 정제 적용',
        sandboxType === 'crm-leads'
          ? '만원/숫자 단위 원화 통일, 중복 LD-110 제거, 결측 3건 분리 완료'
          : '코드 대소문자/공백 통일, 음수 반품 절대값 보정, 중복 빈 로그 2행 제거 완료',
      )
    }
  }

  const crmRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return crmData.filter((row) => {
      if (viewMode === 'anomalies' && !row.anomalyType) return false
      if (
        viewMode === 'cleaned' &&
        (row.anomalyType === 'duplicate' || row.anomalyType === 'missing')
      ) {
        return false
      }
      if (!q) return true
      return (
        row.lead_id.toLowerCase().includes(q) ||
        row.company_name.toLowerCase().includes(q) ||
        row.decision_maker.toLowerCase().includes(q)
      )
    })
  }, [crmData, viewMode, searchQuery])

  const retailRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return retailData.filter((row) => {
      if (viewMode === 'anomalies' && row.anomalyTypes.length === 0) return false
      if (viewMode === 'cleaned' && row.isDuplicate) return false
      if (!q) return true
      return (
        row.account_id.toLowerCase().includes(q) ||
        row.raw_account_id.toLowerCase().includes(q) ||
        row.account_name.toLowerCase().includes(q)
      )
    })
  }, [retailData, viewMode, searchQuery])

  const fileName = sandboxType === 'crm-leads' ? 'crm_leads_dirty.csv' : 'retail_accounts_dirty.csv'

  return (
    <div className="border border-[var(--border)] bg-[var(--ivory)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--sand)] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Filter className="h-3.5 w-3.5 text-[var(--charcoal)]" />
          <span className="font-mono text-[11.5px] font-semibold text-[var(--charcoal)]">
            DATA SANDBOX · {fileName}
          </span>
          {cleanedApplied && <StatusChip status="PASS" label="정제 규칙 확인됨" />}
        </div>

        {!bare && (
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: '전체 원본' },
              { id: 'anomalies', label: '오류·빈칸만 보기' },
              { id: 'cleaned', label: '정리된 표 보기' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleToggleCleaned(tab.id)}
              className={`border px-2 py-1 text-[11px] font-medium transition-colors ${
                filterMode === tab.id
                  ? 'border-[var(--charcoal)] bg-[var(--charcoal)] text-[var(--ivory)]'
                  : 'border-[var(--border)] bg-[var(--ivory)] text-[var(--charcoal)] hover:border-[var(--charcoal)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        )}
      </div>

      {/* Search bar */}
      <div className="flex items-center gap-2 border-b border-[var(--border)] px-3.5 py-2">
        <Search className="h-3.5 w-3.5 text-[var(--muted)]" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={
            sandboxType === 'crm-leads'
              ? '리드 ID, 기업명, 담당자 검색...'
              : '거래처 코드, 거래처명 검색...'
          }
          className="w-full bg-transparent text-[12px] text-[var(--charcoal)] placeholder:text-[var(--stone)] focus:outline-none"
        />
      </div>

      {/* Data Table */}
      <div className="max-h-72 overflow-auto">
        {sandboxType === 'crm-leads' ? (
          <table className="w-full min-w-[660px] border-collapse text-left text-[11.5px]">
            <thead className="sticky top-0 bg-[var(--sand)] text-[10.5px] tracking-[0.04em] text-[var(--muted)]">
              <tr className="border-b border-[var(--border)]">
                <th className="px-2.5 py-2 font-medium">고객 ID</th>
                <th className="px-2.5 py-2 font-medium">기업명</th>
                <th className="px-2.5 py-2 font-medium">예산</th>
                <th className="px-2.5 py-2 font-medium">담당자(결정권)</th>
                <th className="px-2.5 py-2 font-medium">필요도</th>
                <th className="px-2.5 py-2 font-medium">도입시기</th>
                <th className="px-2.5 py-2 font-medium">예상 원가(이익률)</th>
                {!bare && <th className="px-2.5 py-2 font-medium">상태 진단</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {crmRows.map((row) => {
                const isSevere =
                  row.anomalyType === 'missing' || row.anomalyType === 'duplicate'
                const isUnit = row.anomalyType === 'unit'
                const showClean = viewMode === 'cleaned'
                const rowBg = isSevere
                  ? 'bg-[var(--revise-bg)]'
                  : isUnit
                    ? 'bg-[var(--pending-bg)]'
                    : ''
                const estMargin =
                  row.normalized_budget && row.normalized_budget > 0
                    ? Math.round(calculateMarginPct(row.normalized_budget, row.estimated_cost))
                    : null

                return (
                  <tr key={row.rowKey} className={bare ? '' : rowBg} title={bare ? undefined : row.anomalyNote || ''}>
                    <td className="tabular-nums px-2.5 py-2 font-semibold text-[var(--charcoal)]">
                      {row.lead_id}
                    </td>
                    <td className="px-2.5 py-2 font-medium text-[var(--charcoal)]">
                      {row.company_name}
                    </td>
                    <td className="tabular-nums px-2.5 py-2">
                      {showClean && row.normalized_budget != null ? (
                        <span className={`font-semibold ${tone('text-[var(--pass)]')}`}>
                          {formatKrwShort(row.normalized_budget)}
                        </span>
                      ) : row.budget_krw === 'NaN' || row.budget_krw === '' ? (
                        <span className={`font-mono ${bare ? '' : 'font-semibold '}${tone('text-[var(--revise)]')}`}>
                          {row.budget_krw === 'NaN' ? 'NaN' : '(빈값)'}
                        </span>
                      ) : isUnit ? (
                        <span className={`font-mono ${bare ? '' : 'font-semibold '}${tone('text-[var(--pending)]')}`}>
                          {row.budget_krw}
                        </span>
                      ) : (
                        <span className="text-[var(--graphite)]">{row.budget_krw}</span>
                      )}
                    </td>
                    <td className="px-2.5 py-2">
                      {row.decision_maker ? (
                        <span className="text-[var(--graphite)]">{row.decision_maker}</span>
                      ) : (
                        <span className={`font-mono ${bare ? '' : 'font-semibold '}${tone('text-[var(--revise)]')}`}>(누락)</span>
                      )}
                    </td>
                    <td className="tabular-nums px-2.5 py-2 text-[var(--charcoal)]">
                      {row.need_score}
                    </td>
                    <td className="px-2.5 py-2 text-[var(--graphite)]">{row.timeline}</td>
                    <td className="tabular-nums px-2.5 py-2 text-[var(--muted)]">
                      {formatKrwShort(row.estimated_cost)}
                      {!bare && estMargin !== null && (
                        <span className="ml-1 text-[10px] opacity-75">({estMargin}%)</span>
                      )}
                    </td>
                    {!bare && (
                    <td className="px-2.5 py-2">
                      {row.anomalyType === 'duplicate' ? (
                        <span className={`text-[10.5px] font-semibold ${tone('text-[var(--revise)]')}`}>중복</span>
                      ) : row.anomalyType === 'missing' ? (
                        <span className={`text-[10.5px] font-semibold ${tone('text-[var(--revise)]')}`}>빈칸</span>
                      ) : row.anomalyType === 'unit' ? (
                        <span className={`text-[10.5px] font-semibold ${tone('text-[var(--pending)]')}`}>
                          {showClean ? '단위맞춤' : '단위오류'}
                        </span>
                      ) : row.anomalyType === 'low-bant' ? (
                        <span className="text-[10.5px] text-[var(--muted)]">조건미달</span>
                      ) : (
                        <span className={`text-[10.5px] font-semibold ${tone('text-[var(--pass)]')}`}>정상</span>
                      )}
                    </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[660px] border-collapse text-left text-[11.5px]">
            <thead className="sticky top-0 bg-[var(--sand)] text-[10.5px] tracking-[0.04em] text-[var(--muted)]">
              <tr className="border-b border-[var(--border)]">
                <th className="px-2.5 py-2 font-medium">거래처 ID</th>
                <th className="px-2.5 py-2 font-medium">거래처명</th>
                <th className="px-2.5 py-2 font-medium">월 매출</th>
                <th className="px-2.5 py-2 font-medium">반품 수량</th>
                <th className="px-2.5 py-2 font-medium">품절률</th>
                <th className="px-2.5 py-2 font-medium">행사비</th>
                <th className="px-2.5 py-2 font-medium">행사 매출 (ROI)</th>
                {!bare && <th className="px-2.5 py-2 font-medium">상태 진단</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {retailRows.map((row) => {
                const showClean = viewMode === 'cleaned'
                const roi =
                  row.promo_cost > 0 ? calculatePromoRoiPct(row.promo_revenue, row.promo_cost) : 0
                const isCritical =
                  row.anomalyTypes.includes('churn-risk') ||
                  row.anomalyTypes.includes('negative-roi') ||
                  row.anomalyTypes.includes('duplicate')
                const isWarn =
                  !isCritical && row.anomalyTypes.length > 0
                const rowBg = isCritical
                  ? 'bg-[var(--revise-bg)]'
                  : isWarn
                    ? 'bg-[var(--pending-bg)]'
                    : ''

                return (
                  <tr key={row.rowKey} className={bare ? '' : rowBg} title={bare ? undefined : row.anomalyNote || ''}>
                    <td className="tabular-nums px-2.5 py-2 font-mono font-semibold text-[var(--charcoal)]">
                      {showClean ? (
                        <span className="text-[var(--charcoal)]">{row.account_id}</span>
                      ) : row.raw_account_id !== row.account_id ? (
                        <span className={`${tone('text-[var(--pending)]')}`}>"{row.raw_account_id}"</span>
                      ) : (
                        row.account_id
                      )}
                    </td>
                    <td className="px-2.5 py-2 font-medium text-[var(--charcoal)]">
                      {row.account_name}
                    </td>
                    <td className="tabular-nums px-2.5 py-2 text-[var(--graphite)]">
                      {formatKrwShort(row.monthly_sales)}
                    </td>
                    <td className="tabular-nums px-2.5 py-2">
                      {showClean ? (
                        <span>{row.clean_return_qty}</span>
                      ) : !bare && row.return_qty < 0 ? (
                        <span className={`font-semibold ${tone('text-[var(--revise)]')}`}>{row.return_qty}</span>
                      ) : (
                        row.return_qty
                      )}
                    </td>
                    <td className="tabular-nums px-2.5 py-2">
                      {row.stockout_rate === 'NaN' ? (
                        <span className={`font-mono ${bare ? '' : 'font-semibold '}${tone('text-[var(--pending)]')}`}>NaN</span>
                      ) : !bare && (row.numeric_stockout ?? 0) >= 15 ? (
                        <span className={`font-semibold ${tone('text-[var(--revise)]')}`}>{row.stockout_rate}</span>
                      ) : (
                        row.stockout_rate
                      )}
                    </td>
                    <td className="tabular-nums px-2.5 py-2 text-[var(--graphite)]">
                      {formatKrwShort(row.promo_cost)}
                    </td>
                    <td className="tabular-nums px-2.5 py-2">
                      {formatKrwShort(row.promo_revenue)}{' '}
                      {!bare && row.promo_cost > 0 && (
                        <span
                          className={`font-semibold ${tone(roi < 0 ? 'text-[var(--revise)]' : 'text-[var(--pass)]')}`}
                        >
                          ({roi >= 0 ? `+${roi.toFixed(0)}%` : `${roi.toFixed(0)}%`})
                        </span>
                      )}
                    </td>
                    {!bare && (
                    <td className="px-2.5 py-2 text-[10.5px]">
                      {row.anomalyTypes.length === 0 ? (
                        <span className={`font-semibold ${tone('text-[var(--pass)]')}`}>정상</span>
                      ) : (
                        <span className={`font-medium ${tone('text-[var(--revise)]')}`}>
                          {row.anomalyTypes
                            .map((t) =>
                              t === 'churn-risk'
                                ? '이탈위험'
                                : t === 'negative-roi'
                                  ? '적자행사'
                                  : t === 'negative-return'
                                    ? '마이너스반품'
                                    : t === 'missing-stockout'
                                      ? '빈칸NaN'
                                      : t === 'duplicate'
                                        ? '중복기록'
                                        : '코드오타',
                            )
                            .join('·')}
                        </span>
                      )}
                    </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

/**
 * Compact Mini Calculator Bar for Sales Tracks (Margin Simulator or Promo ROI Calculator)
 */
export function SalesMiniCalculator({
  type,
  defaultQuotePrice = 76_000_000,
  defaultCost = 52_000_000,
  targetMarginPct = 25,
  onApplyMargin,
  onApplyRoi,
}: {
  type: 'margin' | 'promo-roi'
  defaultQuotePrice?: number
  defaultCost?: number
  targetMarginPct?: number
  onApplyMargin?: (proposedPrice: number, discountRate: number) => void
  onApplyRoi?: (roiPct: number) => void
}) {
  const BASE_LIST_PRICE = 80_000_000
  const [discountPct, setDiscountPct] = useState(() =>
    Number((((BASE_LIST_PRICE - defaultQuotePrice) / BASE_LIST_PRICE) * 100).toFixed(1)),
  )
  const [proposedPrice, setProposedPrice] = useState(defaultQuotePrice)
  const [cost, setCost] = useState(defaultCost)

  const [promoRevenue, setPromoRevenue] = useState(10_000_000)
  const [promoCost, setPromoCost] = useState(8_000_000)

  if (type === 'margin') {
    const marginPct = calculateMarginPct(proposedPrice, cost)
    const marginAmount = proposedPrice - cost
    const passed = marginPct >= targetMarginPct

    const handlePriceChange = (val: number) => {
      const safe = Math.max(0, val)
      setProposedPrice(safe)
      setDiscountPct(Number((((BASE_LIST_PRICE - safe) / BASE_LIST_PRICE) * 100).toFixed(1)))
    }

    const handleDiscountChange = (pct: number) => {
      const clamped = Math.max(0, Math.min(50, pct))
      setDiscountPct(clamped)
      setProposedPrice(Math.round(BASE_LIST_PRICE * (1 - clamped / 100)))
    }

    return (
      <div className="border border-[var(--charcoal)] bg-[var(--sand)]/65 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-[var(--charcoal)]">
            <Calculator className="h-3.5 w-3.5" />
            <span>견적 · 목표 마진율({targetMarginPct}%) 시뮬레이터</span>
          </div>
          <StatusChip
            status={passed ? 'PASS' : 'REVISE'}
            label={
              passed
                ? `마진율 ${marginPct.toFixed(1)}% · PASS`
                : `마진율 ${marginPct.toFixed(1)}% · 기준(${targetMarginPct}%) 미달 FAIL`
            }
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-[11px] text-[var(--muted)]">할인율 % (정가 8,000만)</label>
            <input
              type="number"
              step="0.5"
              value={discountPct}
              onChange={(e) => handleDiscountChange(Number(e.target.value))}
              className="igno-input mt-1 h-9 text-[12.5px]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[var(--muted)]">제안 견적가 (원)</label>
            <input
              type="number"
              step={1_000_000}
              value={proposedPrice}
              onChange={(e) => handlePriceChange(Number(e.target.value))}
              className="igno-input mt-1 h-9 text-[12.5px]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[var(--muted)]">추정 원가 (원)</label>
            <input
              type="number"
              step={1_000_000}
              value={cost}
              onChange={(e) => setCost(Math.max(0, Number(e.target.value)))}
              className="igno-input mt-1 h-9 text-[12.5px]"
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5 text-[12px]">
          <div className="tabular-nums text-[var(--graphite)]">
            마진액 <strong className="text-[var(--charcoal)]">{formatKrwShort(marginAmount)}</strong> · 공식{' '}
            <code className="bg-[var(--ivory)] px-1 py-0.5 text-[11px]">(제안가-원가)/제안가×100</code>
          </div>
          {onApplyMargin && (
            <button
              type="button"
              onClick={() => onApplyMargin(proposedPrice, discountPct)}
              className="igno-btn igno-btn--secondary igno-btn--sm"
            >
              <span>제출 폼에 반영</span>
            </button>
          )}
        </div>
      </div>
    )
  }

  const roiPct = calculatePromoRoiPct(promoRevenue, promoCost)
  const netProfit = promoRevenue - promoCost
  const roiPositive = roiPct >= 0

  return (
    <div className="border border-[var(--charcoal)] bg-[var(--sand)]/65 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[12px] font-semibold text-[var(--charcoal)]">
          <Calculator className="h-3.5 w-3.5" />
          <span>판촉 ROI 계산기</span>
        </div>
        <StatusChip
          status={roiPositive ? 'PASS' : 'REVISE'}
          label={`순 ROI ${roiPct >= 0 ? `+${roiPct.toFixed(1)}%` : `${roiPct.toFixed(1)}%`}`}
        />
      </div>

      <p className="mb-3 text-[11.5px] text-[var(--muted)]">
        정리한 표에서 합계를 직접 더해 넣으세요. 계산기는 공식만 대신 계산해요.
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-[11px] text-[var(--muted)]">총 판촉 매출 (원)</label>
          <input
            type="number"
            step={1_000_000}
            value={promoRevenue}
            onChange={(e) => setPromoRevenue(Math.max(0, Number(e.target.value)))}
            className="igno-input mt-1 h-9 text-[12.5px]"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)]">총 판촉비 (원)</label>
          <input
            type="number"
            step={1_000_000}
            value={promoCost}
            onChange={(e) => setPromoCost(Math.max(1, Number(e.target.value)))}
            className="igno-input mt-1 h-9 text-[12.5px]"
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5 text-[12px]">
        <div className="tabular-nums text-[var(--graphite)]">
          순 판촉이익{' '}
          <strong className={netProfit >= 0 ? 'text-[var(--pass)]' : 'text-[var(--revise)]'}>
            {formatKrwShort(netProfit)}
          </strong>{' '}
          · 공식 <code className="bg-[var(--ivory)] px-1 py-0.5 text-[11px]">(매출-비용)/비용×100</code>
        </div>
        {onApplyRoi && (
          <button
            type="button"
            onClick={() => onApplyRoi(Number(roiPct.toFixed(1)))}
            className="igno-btn igno-btn--secondary igno-btn--sm"
          >
            <span>제출 폼에 반영</span>
          </button>
        )}
      </div>
    </div>
  )
}

/**
 * Quantitative Report Inputs inside the Submission Form for Sales Tasks
 */
export function SalesReportInputs({
  task,
  draft,
  onUpdateDraft,
  overrideTargetMarginPct,
  overrideRoiTolerancePct,
}: {
  task: TaskScenario
  draft: TaskDraft
  onUpdateDraft: (patch: Partial<TaskDraft>) => void
  overrideTargetMarginPct?: number
  overrideRoiTolerancePct?: number
}) {
  const cfg = task.salesConfig
  if (!cfg?.inputMode || cfg.inputMode === 'negotiation-report') return null
  // 어려움: no worked-out figures, live pass marks or formula next to the inputs
  const hard = task.difficultyGuide?.mode === 'hard'

  if (cfg.inputMode === 'select-targets') {
    const selected = draft.selectedTargetIds ?? []
    const audit = cfg.sandboxType === 'audit' ? cfg.auditTable : undefined
    const items = audit
      ? audit.rows.map((r) => ({
          id: r.id,
          title: `${r.id} · ${r.cells[1] ?? ''}`,
          sub: r.cells.slice(2, 4).filter((c) => c && c !== '—').join(' · '),
        }))
      : cfg.sandboxType === 'retail-accounts'
        ? RETAIL_ACCOUNTS_DIRTY.filter((r) => !r.isDuplicate).map((r) => ({
            id: r.account_id,
            title: `${r.account_id} · ${r.account_name}`,
            sub: hard
              ? `결품 ${r.stockout_rate}`
              : `결품 ${r.stockout_rate} · ROI ${((r.promo_revenue - r.promo_cost) / r.promo_cost * 100).toFixed(0)}%`,
          }))
        : CRM_LEADS_DIRTY.map((r) => ({
            id: r.lead_id,
            title: `${r.lead_id} · ${r.company_name}`,
            sub: `${r.budget_krw || '(빈값)'} · need ${r.need_score}`,
          }))

    const targetCount = cfg.targetCount ?? 3
    const toggleId = (id: string) => {
      const exists = selected.includes(id)
      const next = exists ? selected.filter((x) => x !== id) : [...selected, id]
      onUpdateDraft({ selectedTargetIds: next })
    }

    return (
      <div className="mt-5 border border-[var(--border)] bg-[var(--sand)]/40 p-4">
        <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-[13px] font-semibold text-[var(--charcoal)]">
            정량 검증 · {cfg.targetLabel || '대상 ID 선택'} <span className="text-[var(--revise)]">*</span>
          </span>
          {audit ? (
            <span className="tabular-nums text-[11.5px] font-semibold text-[var(--charcoal)]">
              {selected.length}건 선택됨
            </span>
          ) : (
          <span
            className={`tabular-nums text-[11.5px] font-semibold ${
              selected.length === targetCount
                ? 'text-[var(--pass)]'
                : selected.length > targetCount
                  ? 'text-[var(--revise)]'
                  : 'text-[var(--charcoal)]'
            }`}
          >
            {selected.length} / {targetCount}곳 선택됨
            {selected.length > targetCount ? ' (초과 선택 시 정확도 감점)' : ''}
          </span>
          )}
        </div>

        {audit ? (
          <p className="mb-3 border-l-2 border-[var(--charcoal)]/40 bg-[var(--ivory)] px-2.5 py-1.5 text-[11.5px] leading-relaxed text-[var(--muted)]">
            <strong className="font-semibold text-[var(--charcoal)]">적출률 계산 방식:</strong>{' '}
            <code className="bg-[var(--sand)] px-1 py-0.5 text-[11px] text-[var(--charcoal)]">
              맞게 고른 수 ÷ max(내가 고른 수, 정답 수) × 100
            </code>{' '}
            · 정답이 몇 건인지는 알려 주지 않아요. 놓친 건도, 잘못 고른 건도 감점이에요.
          </p>
        ) : (
        <p className="mb-3 border-l-2 border-[var(--charcoal)]/40 bg-[var(--ivory)] px-2.5 py-1.5 text-[11.5px] leading-relaxed text-[var(--muted)]">
          <strong className="font-semibold text-[var(--charcoal)]">정확도 계산 방식:</strong>{' '}
          <code className="bg-[var(--sand)] px-1 py-0.5 text-[11px] text-[var(--charcoal)]">
            정답 적중 수 ÷ max(내가 고른 수, 정답 {targetCount}개) × 100
          </code>{' '}
          (예: {targetCount}개 중 {targetCount - 1}개 정답 · 1개 오답 시{' '}
          {Math.round(((targetCount - 1) / targetCount) * 100)}%)
        </p>
        )}

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {items.map((item) => {
            const isChecked = selected.includes(item.id)
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={isChecked}
                onClick={() => toggleId(item.id)}
                className={`flex items-start gap-2.5 border p-2.5 text-left transition-colors ${
                  isChecked
                    ? 'border-[var(--charcoal)] bg-[var(--sand)]'
                    : 'border-[var(--border)] bg-[var(--ivory)] hover:border-[var(--graphite)]'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border ${
                    isChecked
                      ? 'border-[var(--charcoal)] bg-[var(--charcoal)] text-[var(--ivory)]'
                      : 'border-[var(--border)] bg-[var(--ivory)]'
                  }`}
                >
                  {isChecked && <Check className="h-3 w-3" />}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[12px] font-semibold text-[var(--charcoal)]">
                    {item.title}
                  </div>
                  <div className="truncate text-[11px] text-[var(--muted)]">{item.sub}</div>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  if (cfg.inputMode === 'quote-margin') {
    const cost = cfg.defaultCost ?? 52_000_000
    const list = cfg.listPrice ?? 80_000_000
    const targetMargin = overrideTargetMarginPct ?? cfg.targetMarginPct ?? 25
    const price = draft.proposedPrice ?? cfg.defaultQuotePrice ?? 76_000_000
    const discount = draft.discountRate ?? Number((((list - price) / list) * 100).toFixed(1))
    const maxDiscount = Number((((list - cost) / list) * 100).toFixed(1))
    const marginPct = calculateMarginPct(price, cost)
    const passed = marginPct >= targetMargin
    // The server takes a quote only between the cost and the list price
    const outOfRange = !Number.isFinite(price) || price < cost || price > list

    return (
      <div className="mt-5 border border-[var(--border)] bg-[var(--sand)]/40 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-[var(--charcoal)]">
            정량 검증 · 최종 제안 견적가 및 할인율 입력 <span className="text-[var(--revise)]">*</span>
          </span>
          {hard ? (
            <span className="text-[11.5px] text-[var(--muted)]">어려움 · 이익률은 직접 계산해 근거에 적으세요</span>
          ) : (
            <StatusChip
              status={passed ? 'PASS' : 'REVISE'}
              label={`마진율 ${marginPct.toFixed(1)}% · ${passed ? `${targetMargin}% 이상 PASS` : `${targetMargin}% 미달 FAIL`}`}
            />
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="sales-proposed-price" className="block text-[12px] font-medium text-[var(--charcoal)]">
              최종 제안 견적가 (원 · 원가 {formatKrwShort(cost)})
            </label>
            <input
              id="sales-proposed-price"
              type="number"
              step={500_000}
              min={cost}
              max={list}
              value={price}
              aria-invalid={outOfRange}
              aria-describedby="sales-price-range"
              onChange={(e) => {
                const nextPrice = Math.max(0, Math.round(Number(e.target.value)))
                const nextDisc = Number((((list - nextPrice) / list) * 100).toFixed(1))
                onUpdateDraft({ proposedPrice: nextPrice, discountRate: nextDisc })
              }}
              className="igno-input mt-1.5"
            />
            <p
              id="sales-price-range"
              className={`mt-1 text-[11.5px] ${outOfRange ? 'text-[var(--revise)]' : 'text-[var(--muted)]'}`}
            >
              원가 {formatKrwShort(cost)}부터 정가 {formatKrwShort(list)}까지만 낼 수 있어요
            </p>
          </div>
          <div>
            <label htmlFor="sales-discount-rate" className="block text-[12px] font-medium text-[var(--charcoal)]">
              적용 할인율 (% · 정가 {formatKrwShort(list)} 대비)
            </label>
            <input
              id="sales-discount-rate"
              type="number"
              step="0.5"
              min={0}
              max={maxDiscount}
              value={discount}
              onChange={(e) => {
                const nextDisc = Math.max(0, Math.min(maxDiscount, Number(e.target.value)))
                const nextPrice = Math.round(list * (1 - nextDisc / 100))
                onUpdateDraft({ discountRate: nextDisc, proposedPrice: nextPrice })
              }}
              className="igno-input mt-1.5"
            />
          </div>
        </div>
      </div>
    )
  }

  if (cfg.inputMode === 'numeric' && cfg.numericInput) {
    const ni = cfg.numericInput
    const value = draft.numericValue
    return (
      <div className="mt-5 border border-[var(--border)] bg-[var(--sand)]/40 p-4">
        <label htmlFor="admin-numeric-value" className="block text-[13px] font-semibold text-[var(--charcoal)]">
          정량 검증 · {ni.label} ({ni.unit}) <span className="text-[var(--revise)]">*</span>
        </label>
        <p className="mt-1 text-[11.5px] text-[var(--muted)]">
          {hard ? (
            '어려움 · 계산식은 스스로 세우세요. '
          ) : (
            <>
              계산식: <code className="bg-[var(--ivory)] px-1 py-0.5"><GlossaryText text={ni.formula} /></code>{' '}
            </>
          )}
          ({ni.tolerance ? `±${ni.tolerance.toLocaleString('ko-KR')}${ni.unit}까지 인정` : '오차 없이 맞아야 해요'})
        </p>
        <div className="mt-2.5 flex items-center gap-2">
          <input
            id="admin-numeric-value"
            type="number"
            inputMode="decimal"
            step={ni.step ?? 1}
            placeholder={ni.placeholder}
            value={value ?? ''}
            onChange={(e) =>
              onUpdateDraft({ numericValue: e.target.value === '' ? null : Number(e.target.value) })
            }
            className="igno-input max-w-[220px] tabular-nums"
          />
          <span className="text-[13px] font-semibold text-[var(--charcoal)]">{ni.unit}</span>
          {typeof value === 'number' && Number.isFinite(value) && (
            <span className="tabular-nums text-[11.5px] text-[var(--muted)]">
              = {value.toLocaleString('ko-KR')}
              {ni.unit}
            </span>
          )}
        </div>
      </div>
    )
  }

  if (cfg.inputMode === 'promo-roi') {
    const roiVal = draft.submittedRoiPct ?? ''
    const tol = overrideRoiTolerancePct ?? cfg.roiTolerancePct ?? 2.0
    return (
      <div className="mt-5 border border-[var(--border)] bg-[var(--sand)]/40 p-4">
        <label htmlFor="sales-promo-roi" className="block text-[13px] font-semibold text-[var(--charcoal)]">
          정량 검증 · 정제 후 10개 거래처 순 판촉 ROI (%) 입력 <span className="text-[var(--revise)]">*</span>
        </label>
        <p className="mt-1 text-[11.5px] text-[var(--muted)]">
          공식: <code className="bg-[var(--ivory)] px-1 py-0.5">(총 판촉 매출 - 총 판촉비) / 총 판촉비 × 100</code> (현재 레벨 허용 오차 ±{tol}%p)
        </p>
        <div className="mt-2.5 flex items-center gap-2">
          <input
            id="sales-promo-roi"
            type="number"
            step="0.1"
            placeholder="예: 12.5"
            value={roiVal}
            onChange={(e) =>
              onUpdateDraft({
                submittedRoiPct: e.target.value === '' ? null : Number(e.target.value),
              })
            }
            className="igno-input max-w-[200px]"
          />
          <span className="text-[13px] font-semibold text-[var(--charcoal)]">%</span>
        </div>
      </div>
    )
  }

  return null
}

/**
 * Right-Pane Quantitative Ground-Truth Auto-Grading Summary Card
 */
export function SalesEvalSummaryCard({ salesEval }: { salesEval: SalesQuantitativeEval }) {
  const hasTargetEval = typeof salesEval.targetAccuracyPct === 'number'
  const selectedIds = salesEval.selectedTargetIds ?? []
  // The rows themselves come back only once the task passes; a sent-back attempt gets counts
  const truthIds = salesEval.groundTruthTargetIds
  const truthSet = new Set(truthIds ?? [])
  const hitCount = salesEval.targetHits?.length ?? salesEval.targetHitCount ?? 0
  const missedIds = salesEval.targetMissed ?? []
  const missedCount = salesEval.targetMissed?.length ?? salesEval.targetMissedCount ?? 0
  const falseCount = salesEval.targetFalsePositives?.length ?? salesEval.targetFalsePositiveCount ?? 0
  const denom = salesEval.targetDenominator ?? Math.max(selectedIds.length, hitCount + missedCount)

  return (
    <div className="border border-[var(--charcoal)] bg-[var(--sand)] px-3.5 py-3">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--charcoal)]">
          <Calculator className="h-3.5 w-3.5" />
          <span>정량 자동 채점 결과</span>
        </div>
        {hasTargetEval && (
          <StatusChip
            status={(salesEval.targetAccuracyPct ?? 0) >= 100 ? 'PASS' : 'PENDING'}
            label={`정확도 ${salesEval.targetAccuracyPct}% (${hitCount}/${denom})`}
          />
        )}
        {typeof salesEval.marginPassed === 'boolean' && (
          <StatusChip
            status={salesEval.marginPassed ? 'PASS' : 'REVISE'}
            label={salesEval.marginPassed ? '마진 25% PASS' : '마진 기준 미달'}
          />
        )}
        {typeof salesEval.numericPassed === 'boolean' && (
          <StatusChip
            status={salesEval.numericPassed ? 'PASS' : 'REVISE'}
            label={salesEval.numericPassed ? '수치 일치 PASS' : '수치 불일치'}
          />
        )}
        {typeof salesEval.roiPassed === 'boolean' && (
          <StatusChip
            status={salesEval.roiPassed ? 'PASS' : 'REVISE'}
            label={salesEval.roiPassed ? 'ROI 검증 PASS' : 'ROI 오차 초과'}
          />
        )}
      </div>

      <p className="text-[12.5px] font-semibold text-[var(--charcoal)]">{salesEval.summaryLine}</p>

      {salesEval.formulaNote && (
        <div className="mt-1.5 border border-[var(--border)] bg-[var(--ivory)] px-2.5 py-1.5 text-[11px] text-[var(--graphite)]">
          <span className="font-semibold text-[var(--charcoal)]">계산식: </span>
          <span className="tabular-nums">{salesEval.formulaNote}</span>
        </div>
      )}

      {hasTargetEval && (
        <div className="mt-2.5 space-y-2">
          <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
            <div className="border border-[var(--pass-border)] bg-[var(--pass-bg)] px-2 py-1.5">
              <div className="text-[10px] text-[var(--pass)]">정답 적중</div>
              <div className="tabular-nums mt-0.5 text-[13px] font-bold text-[var(--pass)]">
                {hitCount}건
              </div>
            </div>
            <div className="border border-[var(--border)] bg-[var(--ivory)] px-2 py-1.5">
              <div className="text-[10px] text-[var(--muted)]">놓친 정답</div>
              <div className="tabular-nums mt-0.5 text-[13px] font-bold text-[var(--charcoal)]">
                {missedCount}건
              </div>
            </div>
            <div className="border border-[var(--revise-border)] bg-[var(--revise-bg)] px-2 py-1.5">
              <div className="text-[10px] text-[var(--revise)]">오답 선택</div>
              <div className="tabular-nums mt-0.5 text-[13px] font-bold text-[var(--revise)]">
                {falseCount}건
              </div>
            </div>
          </div>

          <div className="space-y-1 text-[11px] text-[var(--graphite)]">
            <div className="flex flex-wrap items-center gap-1">
              <span className="font-medium text-[var(--charcoal)]">내 선택:</span>
              {selectedIds.length === 0 ? (
                <span className="text-[var(--muted)]">없음</span>
              ) : (
                selectedIds.map((id) => {
                  const ok = truthSet.has(id)
                  return (
                    <span
                      key={id}
                      className={`tabular-nums border px-1.5 py-0.5 text-[10.5px] font-semibold ${
                        !truthIds
                          ? 'border-[var(--border)] bg-[var(--ivory)] text-[var(--charcoal)]'
                          : ok
                            ? 'border-[var(--pass-border)] bg-[var(--pass-bg)] text-[var(--pass)]'
                            : 'border-[var(--revise-border)] bg-[var(--revise-bg)] text-[var(--revise)]'
                      }`}
                    >
                      {id}
                      {truthIds ? (ok ? ' ✓' : ' ✕') : ''}
                    </span>
                  )
                })
              )}
            </div>
            {missedIds.length > 0 && (
              <div className="text-[var(--muted)]">
                놓친 정답: <span className="tabular-nums font-medium text-[var(--charcoal)]">{missedIds.join(', ')}</span>
              </div>
            )}
            {!truthIds && (
              <div className="text-[var(--muted)]">어느 행이 맞고 틀렸는지는 승인되면 알려 드려요.</div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Dynamic Event Trigger Button (Allows testing Sales random twist immediately)
 */
export function SalesTwistTriggerControl({ onTrigger }: { onTrigger: () => void }) {
  return (
    <div className="border border-dashed border-[var(--revise-border)] bg-[var(--revise-bg)] p-3.5">
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--revise)]" />
        <div className="min-w-0">
          <div className="text-[11.5px] font-semibold text-[var(--revise)]">
            돌발 협상·클레임 이벤트 대기 중
          </div>
          <p className="mt-0.5 text-[11.5px] leading-snug text-[var(--graphite)]">
            단계 진행 시 랜덤 시각에 자동 발생하며, 지금 바로 테스트 발동할 수 있습니다.
          </p>
          <button
            type="button"
            onClick={onTrigger}
            className="igno-btn igno-btn--secondary igno-btn--sm mt-2.5 w-full bg-[var(--ivory)]"
          >
            <span>돌발 이벤트 즉시 발동</span>
          </button>
        </div>
      </div>
    </div>
  )
}

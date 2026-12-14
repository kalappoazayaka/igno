import { useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, SearchCheck, ShieldAlert, ShieldCheck } from 'lucide-react'
import { IgnoLockup } from '@/workstation/components/IgnoBrand'
import { getDifficultyMode } from '@/workstation/data/entranceExam'
import { ApiClientError, lookupCertificate } from '@/workstation/services/api'
import type { CertificateLookup } from '@/workstation/types/simulation'
import { SplitText } from '@/workstation/components/SplitText'

/*
 * Public certificate check (`?workstation&verify=IGN-XXXX-XXXX-XXXX-XXXX`). Anyone holding a
 * code, such as a recruiter, can see what it certifies. The answer comes from the server's
 * records, so a printed or edited certificate cannot pass for a real one.
 */

type LookupState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'found'; cert: CertificateLookup }
  | { status: 'missing'; code: string }
  | { status: 'error'; message: string }

const SCORE_LABELS: Array<[keyof CertificateLookup['averageScores'], string]> = [
  ['problemDefinition', '문제 해석'],
  ['visualCraft', '완성도'],
  ['designRationale', '논리·핸드오프'],
  ['communication', '소통·대응'],
]

export function VerifyCertificateView({ initialCode }: { initialCode: string }) {
  const [code, setCode] = useState(initialCode)
  const [state, setState] = useState<LookupState>({ status: 'idle' })

  const run = async (value: string) => {
    const trimmed = value.trim()
    if (!trimmed) return
    setState({ status: 'loading' })
    try {
      const cert = await lookupCertificate(trimmed)
      setState(cert ? { status: 'found', cert } : { status: 'missing', code: trimmed })
      const url = new URL(window.location.href)
      url.searchParams.set('verify', cert?.code ?? trimmed)
      window.history.replaceState(null, '', url.toString())
    } catch (err) {
      setState({
        status: 'error',
        message: err instanceof ApiClientError ? err.message : '조회하지 못했어요. 잠시 후 다시 시도해 주세요.',
      })
    }
  }

  useEffect(() => {
    if (initialCode.trim()) void run(initialCode)
    // Look up the code from the link once, on arrival
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    void run(code)
  }

  const startUrl = (() => {
    const url = new URL(window.location.href)
    url.search = '?workstation'
    url.hash = ''
    return url.toString()
  })()

  return (
    <div className="igno-enter ws-shell pb-24 pt-10 md:pt-16">
      <div className="mx-auto max-w-[720px]">
        <span className="igno-overline">IGNIUM 인증서 확인</span>
        <h1 className="ws-display mt-4 text-[34px] md:text-[44px]">
          <SplitText text="이 인증서, 진짜일까요?" />
        </h1>
        <p className="mt-4 text-[14px] leading-relaxed text-[var(--graphite)]">
          인증서에 적힌 번호를 넣으면 IGNO 서버에 남은 근무 기록과 맞춰 봅니다. 번호는 근무 하루에 하나만 발급되고,
          서버 기록에 없는 번호는 확인되지 않아요.
        </p>

        <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-2.5 sm:flex-row">
          <label htmlFor="verify-code" className="sr-only">
            인증서 번호
          </label>
          <input
            id="verify-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="IGN-XXXX-XXXX-XXXX-XXXX"
            autoComplete="off"
            spellCheck={false}
            className="igno-input tabular-nums flex-1 uppercase tracking-[0.08em]"
          />
          <button
            type="submit"
            className="igno-btn igno-btn--primary sm:w-auto"
            disabled={state.status === 'loading'}
            aria-busy={state.status === 'loading'}
          >
            <SearchCheck className="h-4 w-4" />
            <span>{state.status === 'loading' ? '확인 중…' : '확인하기'}</span>
          </button>
        </form>

        <div className="mt-8" aria-live="polite">
          {state.status === 'found' && (
            <section className="overflow-hidden rounded-[var(--radius-card)] bg-[var(--charcoal)] p-6 text-[var(--ivory)] sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--line-light)] pb-5">
                <IgnoLockup reverse size="sm" />
                <span className="inline-flex items-center gap-1.5 text-[12.5px] text-[var(--pass-dark)]">
                  <ShieldCheck className="h-4 w-4" />
                  서버 기록과 일치
                </span>
              </div>
              <div className="mt-5 text-[12px] text-[var(--ivory)]/55">인증 대상</div>
              <div className="font-serif-editorial mt-2 text-[28px] font-bold">{state.cert.candidateName}</div>
              <div className="mt-1 text-[13.5px] text-[var(--ivory)]/80">
                {state.cert.trackTitle} · {state.cert.company}
              </div>
              <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <dt className="text-[11px] text-[var(--ivory)]/55">종합 등급</dt>
                  <dd className="ws-num mt-1 text-[28px] leading-none">{state.cert.overallGrade}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[var(--ivory)]/55">승인 과제</dt>
                  <dd className="ws-num mt-1 text-[28px] leading-none">
                    {state.cert.tasksPassed}
                    {state.cert.tasksSkipped ? (
                      <span className="ml-1.5 align-middle font-sans text-[11.5px] text-[var(--ivory)]/60">
                        건너뜀 {state.cert.tasksSkipped}
                      </span>
                    ) : null}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[var(--ivory)]/55">재제출</dt>
                  <dd className="ws-num mt-1 text-[28px] leading-none">{state.cert.revisions}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[var(--ivory)]/55">팀장 질의</dt>
                  <dd className="ws-num mt-1 text-[28px] leading-none">{state.cert.questions}</dd>
                </div>
              </dl>
              <dl className="mt-6 grid grid-cols-2 gap-3 border-t border-[var(--line-light)] pt-5 sm:grid-cols-4">
                {SCORE_LABELS.map(([key, label]) => (
                  <div key={key}>
                    <dt className="text-[11px] text-[var(--ivory)]/55">{label}</dt>
                    <dd className="tabular-nums mt-1 text-[16px]">{state.cert.averageScores[key]}</dd>
                  </div>
                ))}
              </dl>
              {state.cert.leadClosingNote && (
                <p className="mt-6 border-t border-[var(--line-light)] pt-5 text-[13.5px] leading-relaxed text-[var(--ivory)]/85">
                  {state.cert.leadClosingNote}
                </p>
              )}
              <div className="tabular-nums mt-6 flex flex-wrap justify-between gap-2 text-[12px] text-[var(--ivory)]/60">
                <span>
                  {state.cert.code}
                  {state.cert.difficulty ? ` · 채점 난이도 ${getDifficultyMode(state.cert.difficulty).label}` : ''}
                </span>
                <span>
                  발급{' '}
                  {new Date(state.cert.issuedAt).toLocaleDateString('ko-KR', {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                  })}
                </span>
              </div>
            </section>
          )}

          {state.status === 'missing' && (
            <p className="ws-note ws-note--pending">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>
                <strong className="tabular-nums">{state.code}</strong>는 IGNO 서버에 없는 번호예요. 번호를 다시 확인해
                주세요.
              </span>
            </p>
          )}

          {state.status === 'error' && (
            <p className="ws-note ws-note--pending">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>{state.message}</span>
            </p>
          )}
        </div>

        <a href={startUrl} className="igno-btn igno-btn--ghost mt-10 inline-flex text-[13px]">
          <span>나도 모의근무 해 보기</span>
          <ArrowRight className="h-4 w-4" />
        </a>
      </div>
    </div>
  )
}

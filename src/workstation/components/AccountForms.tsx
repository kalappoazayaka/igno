import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { ArrowRight, Check, Eye, EyeOff } from 'lucide-react'
import {
  AuthError,
  checkPassword,
  passwordStrength,
  requestPasswordReset,
  resendConfirmation,
  signIn,
  signUp,
  validateEmail,
} from '@/workstation/services/auth'
import { AGREEMENT_DOCS, type AgreementDoc } from '@/workstation/data/legal'
import { GlassBtn } from '@/workstation/components/GlassBtn'

const HAS_ACCOUNT_FLAG = 'igno_has_account_v1'

export type AccountTab = 'signup' | 'login' | 'guest'

export function getDefaultAccountTab(): AccountTab {
  try {
    return window.localStorage.getItem(HAS_ACCOUNT_FLAG) ? 'login' : 'signup'
  } catch {
    return 'signup'
  }
}

function markHasAccount() {
  try {
    window.localStorage.setItem(HAS_ACCOUNT_FLAG, '1')
  } catch {
    // Ignore
  }
}

const errorText = (error: unknown) =>
  error instanceof AuthError ? error.message : '처리하지 못했어요. 잠시 뒤에 다시 시도해 주세요.'

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */

function FieldError({ id, message }: { id: string; message?: string | null }) {
  if (!message) return null
  return (
    <p id={id} className="mt-1.5 text-[12px] text-[var(--revise)]">
      {message}
    </p>
  )
}

function FormAlert({ tone, children }: { tone: 'error' | 'info'; children: React.ReactNode }) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`mt-4 rounded-[var(--radius-sm)] border px-3.5 py-3 text-[12.5px] leading-relaxed ${
        tone === 'error'
          ? 'border-[var(--revise)]/40 bg-[var(--revise)]/[0.06] text-[var(--revise)]'
          : 'border-[var(--border)] bg-[var(--sand)] text-[var(--graphite)]'
      }`}
    >
      {children}
    </div>
  )
}

function PasswordInput({
  id,
  value,
  onChange,
  autoComplete,
  invalid,
  describedBy,
  inputRef,
}: {
  id: string
  value: string
  onChange: (v: string) => void
  autoComplete: 'new-password' | 'current-password'
  invalid?: boolean
  describedBy?: string
  inputRef?: React.RefObject<HTMLInputElement | null>
}) {
  const [visible, setVisible] = useState(false)
  const [capsOn, setCapsOn] = useState(false)
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => setCapsOn(e.getModifierState?.('CapsLock') ?? false)
  return (
    <>
      <div className="relative mt-1.5">
        <input
          ref={inputRef}
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyUp={onKey}
          onKeyDown={onKey}
          onBlur={() => setCapsOn(false)}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          maxLength={64}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={`igno-input pr-11 ${invalid ? 'igno-input--error' : ''}`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[var(--radius-sm)] text-[var(--muted)] hover:text-[var(--charcoal)]"
          aria-label={visible ? '비밀번호 숨기기' : '비밀번호 보기'}
          aria-pressed={visible}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {capsOn && <p className="mt-1.5 text-[12px] text-[var(--pending-dark,var(--graphite))]">Caps Lock이 켜져 있어요.</p>}
    </>
  )
}

function Box({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`mt-[1px] inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[4px] border transition-colors ${
        checked ? 'border-[var(--charcoal)] bg-[var(--charcoal)] text-[var(--ivory)]' : 'border-[var(--stone)] bg-[var(--ivory)]'
      }`}
    >
      {checked && <Check className="h-3 w-3" strokeWidth={3} />}
    </span>
  )
}

function AgreementRow({
  doc,
  checked,
  onToggle,
  invalid,
}: {
  doc: AgreementDoc
  checked: boolean
  onToggle: () => void
  invalid: boolean
}) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const hasDetail = Boolean(doc.sections || doc.points)
  return (
    <li className="py-2.5">
      <div className="flex items-start justify-between gap-3">
        <label className="flex min-w-0 cursor-pointer items-start gap-2.5 text-[13px] text-[var(--charcoal)]">
          <input type="checkbox" className="sr-only" checked={checked} onChange={onToggle} aria-invalid={invalid || undefined} />
          <Box checked={checked} />
          <span className="min-w-0">
            <span className={doc.required ? 'text-[var(--charcoal)]' : 'text-[var(--muted)]'}>
              [{doc.required ? '필수' : '선택'}]
            </span>{' '}
            {doc.label}
            {doc.summary && <span className="mt-0.5 block text-[11.5px] text-[var(--muted)]">{doc.summary}</span>}
          </span>
        </label>
        {hasDetail && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls={panelId}
            className="shrink-0 text-[12px] text-[var(--muted)] underline underline-offset-4 hover:text-[var(--charcoal)]"
          >
            {open ? '접기' : '보기'}
          </button>
        )}
      </div>
      {hasDetail && open && (
        <div
          id={panelId}
          tabIndex={0}
          className="mt-2.5 max-h-56 overflow-y-auto rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--sand)] px-3.5 py-3 text-[12px] leading-relaxed text-[var(--graphite)]"
        >
          {doc.sections?.map((section) => (
            <div key={section.heading} className="mb-3 last:mb-0">
              <div className="font-medium text-[var(--charcoal)]">{section.heading}</div>
              {section.body.map((line) => (
                <p key={line} className="mt-1">
                  {line}
                </p>
              ))}
            </div>
          ))}
          {doc.points && (
            <ol className="space-y-2">
              {doc.points.map((point, i) => (
                <li key={point} className="flex gap-2.5">
                  <span className="ws-num w-4 shrink-0 text-[13px] text-[var(--charcoal)]">{i + 1}</span>
                  <span>{point}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </li>
  )
}

/* ------------------------------------------------------------------ */
/* Sign-up                                                             */
/* ------------------------------------------------------------------ */

type AgreementState = Record<AgreementDoc['id'], boolean>
const EMPTY_AGREEMENTS: AgreementState = { terms: false, privacy: false, age14: false, security: false, marketing: false }

export function SignUpForm({
  name,
  onNameChange,
  onSwitchTab,
}: {
  name: string
  onNameChange: (v: string) => void
  onSwitchTab: (tab: AccountTab) => void
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [agreements, setAgreements] = useState<AgreementState>(EMPTY_AGREEMENTS)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [sentTo, setSentTo] = useState('')
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const confirmRef = useRef<HTMLInputElement>(null)
  const agreeRef = useRef<HTMLDivElement>(null)

  const checks = checkPassword(password, email, name)
  const strength = passwordStrength(password, checks)
  const requiredDocs = AGREEMENT_DOCS.filter((d) => d.required)
  const allChecked = AGREEMENT_DOCS.every((d) => agreements[d.id])
  const requiredChecked = requiredDocs.every((d) => agreements[d.id])

  const clearError = (key: string) => {
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    const next: Record<string, string> = {}
    if (name.trim().length < 2) next.name = '이름을 두 글자 이상 적어 주세요.'
    const emailError = validateEmail(email)
    if (emailError) next.email = emailError
    if (!checks.every((c) => c.ok)) next.password = '아래 조건을 모두 맞춰 주세요.'
    if (!next.password && confirm !== password) next.confirm = '비밀번호가 서로 달라요.'
    if (!requiredChecked) next.agreements = '필수 항목에 모두 동의해야 가입할 수 있어요.'
    setErrors(next)
    setFormError('')
    const first = next.name ? nameRef : next.email ? emailRef : next.password ? passwordRef : next.confirm ? confirmRef : null
    if (first) {
      first.current?.focus()
      return
    }
    if (next.agreements) {
      agreeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }

    setBusy(true)
    try {
      const result = await signUp({
        name: name.trim(),
        email: email.trim(),
        password,
        agreements: {
          terms: agreements.terms,
          privacy: agreements.privacy,
          age14: agreements.age14,
          security: agreements.security,
          marketing: agreements.marketing,
        },
      })
      markHasAccount()
      setPassword('')
      setConfirm('')
      if (result.status === 'check_email') setSentTo(result.email)
    } catch (error) {
      setFormError(errorText(error))
    } finally {
      setBusy(false)
    }
  }

  if (sentTo) return <CheckEmailNotice email={sentTo} onSwitchTab={onSwitchTab} />

  return (
    <form onSubmit={handleSubmit} noValidate aria-label="회원가입">
      <label htmlFor="signup-name" className="ws-label block">
        이름
      </label>
      <input
        ref={nameRef}
        id="signup-name"
        type="text"
        value={name}
        onChange={(e) => {
          onNameChange(e.target.value)
          clearError('name')
        }}
        placeholder="예: 김서아"
        maxLength={24}
        autoComplete="name"
        aria-invalid={Boolean(errors.name) || undefined}
        aria-describedby="signup-name-msg"
        className={`igno-input mt-1.5 ${errors.name ? 'igno-input--error' : ''}`}
      />
      {errors.name ? (
        <FieldError id="signup-name-msg" message={errors.name} />
      ) : (
        <p id="signup-name-msg" className="ws-caption mt-1.5">
          계정에 표시되는 이름이에요. 사원증 이름은 출근 준비에서 따로 적어요.
        </p>
      )}

      <label htmlFor="signup-email" className="ws-label mt-4 block">
        이메일
      </label>
      <input
        ref={emailRef}
        id="signup-email"
        type="email"
        inputMode="email"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value)
          clearError('email')
        }}
        placeholder="name@school.ac.kr"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={254}
        aria-invalid={Boolean(errors.email) || undefined}
        aria-describedby="signup-email-msg"
        className={`igno-input mt-1.5 ${errors.email ? 'igno-input--error' : ''}`}
      />
      <FieldError id="signup-email-msg" message={errors.email} />

      <label htmlFor="signup-password" className="ws-label mt-4 block">
        비밀번호
      </label>
      <PasswordInput
        id="signup-password"
        inputRef={passwordRef}
        value={password}
        onChange={(v) => {
          setPassword(v)
          clearError('password')
        }}
        autoComplete="new-password"
        invalid={Boolean(errors.password)}
        describedBy="signup-password-rules"
      />
      <div className="mt-2 flex gap-1" aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <span
            key={n}
            className={`h-[3px] flex-1 rounded-full transition-colors ${
              strength >= n ? (strength === 1 ? 'bg-[var(--revise)]' : 'bg-[var(--charcoal)]') : 'bg-[var(--mist)]'
            }`}
          />
        ))}
      </div>
      <ul id="signup-password-rules" className="mt-2 space-y-1 text-[12px]" aria-live="polite">
        {checks.map((c) => (
          <li key={c.id} className={`flex items-center gap-2 ${c.ok ? 'text-[var(--charcoal)]' : 'text-[var(--muted)]'}`}>
            <span
              className={`inline-flex h-3.5 w-3.5 items-center justify-center rounded-full ${c.ok ? 'bg-[var(--pass)] text-[var(--ivory)]' : 'border border-[var(--stone)]'}`}
              aria-hidden="true"
            >
              {c.ok && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
            </span>
            {c.label}
            <span className="sr-only">{c.ok ? ' 충족' : ' 미충족'}</span>
          </li>
        ))}
      </ul>
      {strength === 3 && <p className="mt-1.5 text-[12px] text-[var(--muted)]">충분히 강한 비밀번호예요.</p>}
      <FieldError id="signup-password-msg" message={errors.password} />

      <label htmlFor="signup-confirm" className="ws-label mt-4 block">
        비밀번호 확인
      </label>
      <PasswordInput
        id="signup-confirm"
        inputRef={confirmRef}
        value={confirm}
        onChange={(v) => {
          setConfirm(v)
          clearError('confirm')
        }}
        autoComplete="new-password"
        invalid={Boolean(errors.confirm)}
        describedBy="signup-confirm-msg"
      />
      {errors.confirm ? (
        <FieldError id="signup-confirm-msg" message={errors.confirm} />
      ) : (
        confirm &&
        confirm === password && (
          <p id="signup-confirm-msg" className="mt-1.5 text-[12px] text-[var(--muted)]">
            두 비밀번호가 같아요.
          </p>
        )
      )}

      <div ref={agreeRef} className="mt-6 border-t border-[var(--border)] pt-4" role="group" aria-label="약관 동의">
        <label className="flex cursor-pointer items-start gap-2.5 text-[13.5px] font-medium text-[var(--charcoal)]">
          <input
            type="checkbox"
            className="sr-only"
            checked={allChecked}
            onChange={() => {
              const value = !allChecked
              setAgreements({ terms: value, privacy: value, age14: value, security: value, marketing: value })
              clearError('agreements')
            }}
          />
          <Box checked={allChecked} />
          <span>
            전체 동의
            <span className="mt-0.5 block text-[11.5px] font-normal text-[var(--muted)]">
              선택 항목까지 한 번에 동의해요. 내용은 각 항목의 '보기'에서 확인할 수 있어요.
            </span>
          </span>
        </label>
        <ul className="mt-2 divide-y divide-[var(--border)] border-t border-[var(--border)]">
          {AGREEMENT_DOCS.map((doc) => (
            <AgreementRow
              key={doc.id}
              doc={doc}
              checked={agreements[doc.id]}
              invalid={Boolean(errors.agreements) && doc.required && !agreements[doc.id]}
              onToggle={() => {
                setAgreements((prev) => ({ ...prev, [doc.id]: !prev[doc.id] }))
                clearError('agreements')
              }}
            />
          ))}
        </ul>
        <FieldError id="signup-agreements-msg" message={errors.agreements} />
      </div>

      {formError && <FormAlert tone="error">{formError}</FormAlert>}

      <GlassBtn type="submit" className="igno-btn igno-btn--primary mt-5 w-full" disabled={busy} aria-busy={busy}>
        <span>{busy ? '가입하는 중…' : '가입하고 출근 준비'}</span>
        {!busy && <ArrowRight className="h-4 w-4" />}
      </GlassBtn>
      <p className="mt-3 text-center text-[12.5px] text-[var(--muted)]">
        이미 계정이 있나요?{' '}
        <button
          type="button"
          onClick={() => onSwitchTab('login')}
          className="font-medium text-[var(--charcoal)] underline underline-offset-4"
        >
          로그인
        </button>
      </p>
    </form>
  )
}

/* ------------------------------------------------------------------ */
/* "Check your inbox" after sign-up                                    */
/* ------------------------------------------------------------------ */

function useCooldown(seconds: number) {
  const [left, setLeft] = useState(0)
  useEffect(() => {
    if (left <= 0) return
    const t = window.setTimeout(() => setLeft((v) => v - 1), 1000)
    return () => window.clearTimeout(t)
  }, [left])
  return { left, start: () => setLeft(seconds) }
}

function CheckEmailNotice({ email, onSwitchTab }: { email: string; onSwitchTab: (tab: AccountTab) => void }) {
  const cooldown = useCooldown(60)
  const [message, setMessage] = useState<{ tone: 'error' | 'info'; text: string } | null>(null)
  useEffect(() => cooldown.start(), []) // eslint-disable-line react-hooks/exhaustive-deps

  const resend = async () => {
    try {
      await resendConfirmation(email)
      setMessage({ tone: 'info', text: '확인 메일을 다시 보냈어요.' })
      cooldown.start()
    } catch (error) {
      setMessage({ tone: 'error', text: errorText(error) })
    }
  }

  return (
    <div role="status">
      <span className="ws-num text-[28px] text-[var(--charcoal)]">i</span>
      <h3 className="font-serif-editorial mt-2 text-[19px] font-bold leading-snug tracking-[-0.02em]">
        받은편지함을 확인해 주세요
      </h3>
      <p className="mt-2 text-[13px] leading-relaxed text-[var(--graphite)]">
        <span className="font-medium text-[var(--charcoal)] [overflow-wrap:anywhere]">{email}</span>로 확인 메일을 보냈어요. 메일의
        링크를 누르면 이 화면으로 돌아와 바로 로그인돼요.
      </p>
      <p className="mt-2 text-[12px] text-[var(--muted)]">
        메일이 안 보이면 스팸함도 확인해 주세요. 이미 가입한 이메일이라면 메일이 오지 않을 수 있어요. 그때는 로그인하거나
        비밀번호를 재설정하세요.
      </p>
      {message && <FormAlert tone={message.tone}>{message.text}</FormAlert>}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <GlassBtn type="button" onClick={() => onSwitchTab('login')} className="igno-btn igno-btn--primary igno-btn--sm">
          로그인하러 가기
        </GlassBtn>
        <button
          type="button"
          onClick={() => void resend()}
          disabled={cooldown.left > 0}
          className="igno-btn igno-btn--ghost text-[12.5px] disabled:opacity-50"
        >
          {cooldown.left > 0 ? `메일 다시 보내기 (${cooldown.left}초)` : '메일 다시 보내기'}
        </button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Login + password reset request                                      */
/* ------------------------------------------------------------------ */

export function LoginForm({ onSwitchTab }: { onSwitchTab: (tab: AccountTab) => void }) {
  const [mode, setMode] = useState<'login' | 'reset'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [busy, setBusy] = useState(false)
  const [alert, setAlert] = useState<{ tone: 'error' | 'info'; text: string; code?: string } | null>(null)
  const [failCount, setFailCount] = useState(0)
  const [lockedUntil, setLockedUntil] = useState(0)
  const [now, setNow] = useState(Date.now())
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const cooldown = useCooldown(60)

  // Client-side slow-down after repeated failures (the server rate-limits too).
  useEffect(() => {
    if (lockedUntil <= Date.now()) return
    const t = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [lockedUntil])
  const lockLeft = Math.max(0, Math.ceil((lockedUntil - now) / 1000))

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault()
    if (busy || lockLeft > 0) return
    const emailError = validateEmail(email)
    if (emailError) {
      setAlert({ tone: 'error', text: emailError })
      emailRef.current?.focus()
      return
    }
    if (!password) {
      setAlert({ tone: 'error', text: '비밀번호를 적어 주세요.' })
      passwordRef.current?.focus()
      return
    }
    setBusy(true)
    setAlert(null)
    try {
      await signIn(email.trim(), password, remember)
      markHasAccount()
      setPassword('')
    } catch (error) {
      const code = error instanceof AuthError ? error.code : 'unknown'
      setAlert({ tone: 'error', text: errorText(error), code })
      if (code === 'invalid_credentials') {
        const fails = failCount + 1
        setFailCount(fails)
        if (fails >= 5) {
          setLockedUntil(Date.now() + 30_000)
          setNow(Date.now())
          setFailCount(0)
        }
        setPassword('')
        passwordRef.current?.focus()
      }
    } finally {
      setBusy(false)
    }
  }

  const handleReset = async (event: FormEvent) => {
    event.preventDefault()
    if (busy || cooldown.left > 0) return
    const emailError = validateEmail(email)
    if (emailError) {
      setAlert({ tone: 'error', text: emailError })
      emailRef.current?.focus()
      return
    }
    setBusy(true)
    try {
      await requestPasswordReset(email.trim())
      // Same message whether or not the address exists.
      setAlert({
        tone: 'info',
        text: '가입된 이메일이라면 비밀번호 재설정 메일이 곧 도착해요. 링크는 한 번만 쓸 수 있어요.',
      })
      cooldown.start()
    } catch (error) {
      setAlert({ tone: 'error', text: errorText(error) })
    } finally {
      setBusy(false)
    }
  }

  const resend = async () => {
    try {
      await resendConfirmation(email.trim())
      setAlert({ tone: 'info', text: '확인 메일을 다시 보냈어요.' })
      cooldown.start()
    } catch (error) {
      setAlert({ tone: 'error', text: errorText(error) })
    }
  }

  const emailField = (
    <>
      <label htmlFor="login-email" className="ws-label block">
        이메일
      </label>
      <input
        ref={emailRef}
        id="login-email"
        type="email"
        inputMode="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="name@school.ac.kr"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={254}
        className="igno-input mt-1.5"
      />
    </>
  )

  if (mode === 'reset') {
    return (
      <form onSubmit={handleReset} noValidate aria-label="비밀번호 재설정">
        <p className="mb-4 text-[13px] leading-relaxed text-[var(--graphite)]">
          가입한 이메일을 적으면 비밀번호를 새로 정하는 링크를 보내 드려요.
        </p>
        {emailField}
        {alert && <FormAlert tone={alert.tone}>{alert.text}</FormAlert>}
        <GlassBtn
          type="submit"
          className="igno-btn igno-btn--primary mt-5 w-full"
          disabled={busy || cooldown.left > 0}
          aria-busy={busy}
        >
          {cooldown.left > 0 ? `다시 보내기 (${cooldown.left}초)` : busy ? '보내는 중…' : '재설정 메일 보내기'}
        </GlassBtn>
        <div className="mt-3 text-center">
          <button
            type="button"
            onClick={() => {
              setMode('login')
              setAlert(null)
            }}
            className="igno-btn igno-btn--ghost inline-flex text-[12.5px] text-[var(--muted)]"
          >
            로그인으로 돌아가기
          </button>
        </div>
      </form>
    )
  }

  return (
    <form onSubmit={handleLogin} noValidate aria-label="로그인">
      {emailField}
      <div className="mt-4 flex items-baseline justify-between">
        <label htmlFor="login-password" className="ws-label block">
          비밀번호
        </label>
        <button
          type="button"
          onClick={() => {
            setMode('reset')
            setAlert(null)
          }}
          className="text-[12px] text-[var(--muted)] underline underline-offset-4 hover:text-[var(--charcoal)]"
        >
          비밀번호를 잊었어요
        </button>
      </div>
      <PasswordInput
        id="login-password"
        inputRef={passwordRef}
        value={password}
        onChange={setPassword}
        autoComplete="current-password"
      />

      <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-[13px] text-[var(--charcoal)]">
        <input type="checkbox" className="sr-only" checked={remember} onChange={() => setRemember((v) => !v)} />
        <Box checked={remember} />
        <span>
          로그인 상태 유지
          <span className="mt-0.5 block text-[11.5px] text-[var(--muted)]">공용 컴퓨터라면 끄세요. 창을 닫으면 로그아웃돼요.</span>
        </span>
      </label>

      {alert && (
        <FormAlert tone={alert.tone}>
          {alert.text}
          {alert.code === 'email_not_confirmed' && (
            <button
              type="button"
              onClick={() => void resend()}
              disabled={cooldown.left > 0}
              className="mt-1.5 block font-medium text-[var(--charcoal)] underline underline-offset-4 disabled:opacity-50"
            >
              {cooldown.left > 0 ? `확인 메일 다시 보내기 (${cooldown.left}초)` : '확인 메일 다시 보내기'}
            </button>
          )}
        </FormAlert>
      )}
      {lockLeft > 0 && (
        <FormAlert tone="error">여러 번 틀려서 잠시 막았어요. {lockLeft}초 뒤에 다시 시도해 주세요.</FormAlert>
      )}

      <GlassBtn
        type="submit"
        className="igno-btn igno-btn--primary mt-5 w-full"
        disabled={busy || lockLeft > 0}
        aria-busy={busy}
      >
        <span>{busy ? '확인하는 중…' : '로그인'}</span>
        {!busy && <ArrowRight className="h-4 w-4" />}
      </GlassBtn>
      <p className="mt-3 text-center text-[12.5px] text-[var(--muted)]">
        처음이라면{' '}
        <button
          type="button"
          onClick={() => onSwitchTab('signup')}
          className="font-medium text-[var(--charcoal)] underline underline-offset-4"
        >
          회원가입
        </button>
      </p>
    </form>
  )
}

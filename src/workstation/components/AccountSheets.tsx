import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Check, Eye, EyeOff, X } from 'lucide-react'
import { AuthError, checkPassword, updatePassword, type AuthSession } from '@/workstation/services/auth'
import { GlassBtn } from '@/workstation/components/GlassBtn'

export function Sheet({ label, onClose, children }: { label: string; onClose?: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  // Run once per open: focus the first field, close on Escape, restore focus afterwards.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    ref.current?.querySelector<HTMLElement>('input:not(.sr-only), button')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current?.()
    }
    window.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      previous?.focus?.()
    }
  }, [])
  // Portal to <body>: an animated (transformed) ancestor would otherwise trap `position: fixed`.
  return createPortal(
    <div
      className="no-print fixed inset-0 z-50 overflow-y-auto bg-[#141414]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={label}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && onClose) onClose()
      }}
    >
      <div
        className="flex min-h-full items-start justify-center p-4 sm:items-center sm:py-10"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget && onClose) onClose()
        }}
      >
        <div ref={ref} className="ws-sheet w-full max-w-md p-6 sm:p-7">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function SheetHead({ overline, title, onClose }: { overline: string; title: string; onClose?: () => void }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
      <div>
        <span className="igno-overline">{overline}</span>
        <h2 className="font-serif-editorial mt-2 text-[22px] font-bold tracking-[-0.02em] text-[var(--charcoal)]">
          {title}
        </h2>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-[var(--muted)] hover:text-[var(--charcoal)]"
          aria-label="닫기"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */

export function SignOutSheet({
  session,
  hasProgress,
  onCancel,
  onConfirm,
}: {
  session: AuthSession
  hasProgress: boolean
  onCancel: () => void
  onConfirm: (clearProgress: boolean) => void
}) {
  const [clearProgress, setClearProgress] = useState(false)
  return (
    <Sheet label="로그아웃" onClose={onCancel}>
      <SheetHead overline="계정" title="로그아웃할까요?" onClose={onCancel} />
      <p className="mt-4 text-[13px] leading-relaxed text-[var(--graphite)]">
        <span className="font-medium text-[var(--charcoal)] [overflow-wrap:anywhere]">{session.user.email}</span>{' '}
        계정에서 로그아웃합니다.
      </p>
      {hasProgress && (
        <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--sand)] px-3.5 py-3 text-[13px] text-[var(--charcoal)]">
          <input
            type="checkbox"
            className="sr-only"
            checked={clearProgress}
            onChange={() => setClearProgress((v) => !v)}
          />
          <span
            aria-hidden="true"
            className={`mt-[1px] inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[4px] border ${
              clearProgress
                ? 'border-[var(--charcoal)] bg-[var(--charcoal)] text-[var(--ivory)]'
                : 'border-[var(--stone)] bg-[var(--ivory)]'
            }`}
          >
            {clearProgress && <Check className="h-3 w-3" strokeWidth={3} />}
          </span>
          <span>
            이 브라우저에 남은 진행 기록도 지우기
            <span className="mt-0.5 block text-[11.5px] text-[var(--muted)]">
              공용 컴퓨터라면 체크하세요. 지운 기록은 되살릴 수 없어요.
            </span>
          </span>
        </label>
      )}
      <div className="mt-6 flex items-center justify-end gap-2 border-t border-[var(--border)] pt-4">
        <GlassBtn type="button" onClick={onCancel} className="igno-btn igno-btn--secondary igno-btn--sm">
          취소
        </GlassBtn>
        <GlassBtn
          type="button"
          onClick={() => onConfirm(clearProgress)}
          className="igno-btn igno-btn--primary igno-btn--sm"
        >
          로그아웃
        </GlassBtn>
      </div>
    </Sheet>
  )
}

/* ------------------------------------------------------------------ */

/** Shown after the user opens a password-reset link from their inbox. */
export function NewPasswordSheet({ session, onDone }: { session: AuthSession; onDone: (changed: boolean) => void }) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const checks = checkPassword(password, session.user.email, session.user.name)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    if (!checks.every((c) => c.ok)) return setError('비밀번호 조건을 모두 맞춰 주세요.')
    if (password !== confirm) return setError('비밀번호가 서로 달라요.')
    setBusy(true)
    setError('')
    try {
      await updatePassword(password)
      onDone(true)
    } catch (e) {
      setError(e instanceof AuthError ? e.message : '바꾸지 못했어요. 잠시 뒤에 다시 시도해 주세요.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet label="새 비밀번호 정하기">
      <form onSubmit={submit} noValidate>
        <SheetHead overline="비밀번호 재설정" title="새 비밀번호 정하기" />
        <p className="mt-4 text-[13px] text-[var(--graphite)]">
          <span className="font-medium text-[var(--charcoal)] [overflow-wrap:anywhere]">{session.user.email}</span>{' '}
          계정의 새 비밀번호를 적어 주세요.
        </p>
        <label htmlFor="new-password" className="ws-label mt-4 block">
          새 비밀번호
        </label>
        <div className="relative mt-1.5">
          <input
            id="new-password"
            type={visible ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            maxLength={64}
            aria-describedby="new-password-rules"
            className="igno-input pr-11"
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center text-[var(--muted)] hover:text-[var(--charcoal)]"
            aria-label={visible ? '비밀번호 숨기기' : '비밀번호 보기'}
          >
            {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <ul id="new-password-rules" className="mt-2 space-y-1 text-[12px]">
          {checks.map((c) => (
            <li key={c.id} className={c.ok ? 'text-[var(--charcoal)]' : 'text-[var(--muted)]'}>
              {c.ok ? '✓' : '·'} {c.label}
            </li>
          ))}
        </ul>
        <label htmlFor="new-password-confirm" className="ws-label mt-4 block">
          새 비밀번호 확인
        </label>
        <input
          id="new-password-confirm"
          type={visible ? 'text' : 'password'}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
          maxLength={64}
          className="igno-input mt-1.5"
        />
        {error && (
          <p role="alert" className="mt-3 text-[12.5px] text-[var(--revise)]">
            {error}
          </p>
        )}
        <div className="mt-6 flex items-center justify-end gap-2 border-t border-[var(--border)] pt-4">
          <GlassBtn type="button" onClick={() => onDone(false)} className="igno-btn igno-btn--secondary igno-btn--sm">
            나중에
          </GlassBtn>
          <GlassBtn type="submit" disabled={busy} className="igno-btn igno-btn--primary igno-btn--sm">
            {busy ? '바꾸는 중…' : '비밀번호 바꾸기'}
          </GlassBtn>
        </div>
      </form>
    </Sheet>
  )
}

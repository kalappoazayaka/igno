/**
 * IGNO account service: a thin client for Supabase Auth (GoTrue REST API).
 *
 * - Uses the same project as the igno-ai Edge Function; the auth base URL is
 *   derived from VITE_SUPABASE_FUNCTION_URL unless VITE_SUPABASE_URL is set.
 * - Only the publishable key is sent as `apikey`; it is safe to ship in the bundle.
 * - Passwords never touch our storage. Supabase stores a bcrypt hash.
 * - The session (access + refresh token) lives in localStorage when the user
 *   asks to stay signed in, otherwise in sessionStorage (cleared with the tab).
 */

import { AGREEMENT_VERSION } from '@/workstation/data/legal'

const PUBLISHABLE_KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim()

function resolveAuthBase(): string {
  const explicit = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '')
  if (explicit) return explicit
  const fn = (import.meta.env.VITE_SUPABASE_FUNCTION_URL || '').trim()
  const match = fn.match(/^(https:\/\/[^/]+)\/functions\/v1\//)
  return match ? match[1] : ''
}

const AUTH_BASE = resolveAuthBase()
const SESSION_KEY = 'igno_auth_session_v1'

export const isAuthAvailable = Boolean(AUTH_BASE && PUBLISHABLE_KEY)

export interface AccountAgreements {
  version: string
  terms: boolean
  privacy: boolean
  age14: boolean
  security: boolean
  marketing: boolean
  agreedAt: string
}

export interface AccountUser {
  id: string
  email: string
  name: string
  emailConfirmed: boolean
  agreements?: AccountAgreements
}

export interface AuthSession {
  accessToken: string
  refreshToken: string
  /** epoch ms */
  expiresAt: number
  user: AccountUser
}

export class AuthError extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
  }
}

/* ------------------------------------------------------------------ */
/* Storage + subscription                                              */
/* ------------------------------------------------------------------ */

type Listener = (session: AuthSession | null) => void
const listeners = new Set<Listener>()

export function onAuthChange(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function emit(session: AuthSession | null) {
  listeners.forEach((l) => l(session))
}

function readStored(): { session: AuthSession; persistent: boolean } | null {
  for (const [store, persistent] of [
    [window.localStorage, true],
    [window.sessionStorage, false],
  ] as const) {
    try {
      const raw = store.getItem(SESSION_KEY)
      if (raw) {
        const session = JSON.parse(raw) as AuthSession
        if (session?.accessToken && session?.refreshToken && session?.user?.id) return { session, persistent }
      }
    } catch {
      // Corrupt entry: ignore, it is cleared on the next write.
    }
  }
  return null
}

function writeStored(session: AuthSession | null, persistent: boolean) {
  try {
    window.localStorage.removeItem(SESSION_KEY)
    window.sessionStorage.removeItem(SESSION_KEY)
    if (session) (persistent ? window.localStorage : window.sessionStorage).setItem(SESSION_KEY, JSON.stringify(session))
  } catch {
    // Storage blocked (private mode): the session lives in memory for this page only.
  }
  emit(session)
}

/* ------------------------------------------------------------------ */
/* HTTP                                                                */
/* ------------------------------------------------------------------ */

interface RawUser {
  id: string
  email?: string
  email_confirmed_at?: string | null
  // user_metadata is editable by the user: never keep roles, admin flags or payment state here.
  user_metadata?: { name?: string; agreements?: AccountAgreements }
  identities?: unknown[]
}

interface RawSession {
  access_token: string
  refresh_token: string
  expires_in: number
  expires_at?: number
  user: RawUser
}

function toUser(raw: RawUser): AccountUser {
  return {
    id: raw.id,
    email: raw.email ?? '',
    name: raw.user_metadata?.name?.trim() || (raw.email ?? '').split('@')[0],
    emailConfirmed: Boolean(raw.email_confirmed_at),
    agreements: raw.user_metadata?.agreements,
  }
}

function toSession(raw: RawSession): AuthSession {
  const expiresAt = raw.expires_at ? raw.expires_at * 1000 : Date.now() + raw.expires_in * 1000
  return { accessToken: raw.access_token, refreshToken: raw.refresh_token, expiresAt, user: toUser(raw.user) }
}

/** Map GoTrue errors to short Korean messages. Login failures stay generic on purpose. */
function mapError(status: number, body: Record<string, unknown>): AuthError {
  const code = String(body.error_code ?? body.code ?? body.error ?? '')
  const msg = String(body.msg ?? body.message ?? body.error_description ?? '')
  if (status === 429 || code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit')
    return new AuthError('rate_limit', '요청이 너무 많아요. 잠시 뒤에 다시 시도해 주세요.')
  if (code === 'email_not_confirmed' || /email not confirmed/i.test(msg))
    return new AuthError('email_not_confirmed', '메일 인증이 아직 안 됐어요. 받은편지함의 확인 메일을 눌러 주세요.')
  if (code === 'invalid_credentials' || code === 'invalid_grant' || /invalid login credentials/i.test(msg))
    return new AuthError('invalid_credentials', '이메일 또는 비밀번호가 맞지 않아요.')
  if (code === 'weak_password' || (/password/i.test(msg) && /weak|short|least/i.test(msg)))
    return new AuthError('weak_password', '비밀번호가 너무 약해요. 더 길고 예측하기 어렵게 바꿔 주세요.')
  if (code === 'same_password')
    return new AuthError('same_password', '이전과 다른 비밀번호를 써 주세요.')
  if (code === 'signup_disabled')
    return new AuthError('signup_disabled', '지금은 회원가입을 받지 않고 있어요.')
  if (code === 'email_address_invalid' || /invalid.*email|email.*invalid/i.test(msg))
    return new AuthError('email_invalid', '이메일 주소를 다시 확인해 주세요.')
  if (status === 401 || code === 'session_expired' || code === 'refresh_token_not_found' || code === 'bad_jwt')
    return new AuthError('session_expired', '로그인이 만료됐어요. 다시 로그인해 주세요.')
  return new AuthError(code || 'unknown', '처리하지 못했어요. 잠시 뒤에 다시 시도해 주세요.')
}

async function call<T>(path: string, init: { method?: string; body?: unknown; token?: string } = {}): Promise<T> {
  if (!isAuthAvailable) throw new AuthError('unavailable', '지금은 계정 기능을 쓸 수 없어요.')
  let response: Response
  try {
    response = await fetch(`${AUTH_BASE}/auth/v1${path}`, {
      method: init.method ?? 'POST',
      headers: {
        apikey: PUBLISHABLE_KEY,
        'Content-Type': 'application/json',
        ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      credentials: 'omit',
    })
  } catch {
    throw new AuthError('network', '서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.')
  }
  const text = await response.text()
  let data: Record<string, unknown> = {}
  try {
    data = text ? JSON.parse(text) : {}
  } catch {
    // Non-JSON body
  }
  if (!response.ok) throw mapError(response.status, data)
  return data as T
}

/** Where confirmation / reset links should land: the workstation view of this deployment. */
function redirectUrl(): string {
  const url = new URL(window.location.href)
  url.hash = ''
  url.search = '?workstation'
  return url.toString()
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

let persistentPref = true

export function getSession(): AuthSession | null {
  const stored = readStored()
  if (stored) persistentPref = stored.persistent
  return stored?.session ?? null
}

/** Returns a valid session, refreshing the access token when it is about to expire. */
export async function ensureFreshSession(): Promise<AuthSession | null> {
  const session = getSession()
  if (!session) return null
  if (session.expiresAt - Date.now() > 60_000) return session
  try {
    const raw = await call<RawSession>('/token?grant_type=refresh_token', {
      body: { refresh_token: session.refreshToken },
    })
    const next = toSession(raw)
    writeStored(next, persistentPref)
    return next
  } catch (error) {
    if (error instanceof AuthError && error.code === 'network') return session
    writeStored(null, persistentPref)
    return null
  }
}

/* ------------------------------------------------------------------ */
/* Guest sign-in                                                       */
/* ------------------------------------------------------------------ */
/*
 * People can try a workday without an account. They still get a sign-in of their own:
 * Supabase anonymous sign-in, so the server records the workday under that user and nobody
 * else can read or change it. It is kept apart from the account session and never shows in
 * the account UI. Clearing site data ends it, and the workday with it.
 */

const GUEST_KEY = 'igno_guest_session_v1'

interface GuestSession {
  accessToken: string
  refreshToken: string
  expiresAt: number
}

function readGuest(): GuestSession | null {
  try {
    const raw = window.localStorage.getItem(GUEST_KEY)
    const parsed = raw ? (JSON.parse(raw) as GuestSession) : null
    return parsed?.accessToken && parsed.refreshToken ? parsed : null
  } catch {
    return null
  }
}

function writeGuest(guest: GuestSession | null) {
  try {
    if (guest) window.localStorage.setItem(GUEST_KEY, JSON.stringify(guest))
    else window.localStorage.removeItem(GUEST_KEY)
  } catch {
    // Storage blocked: the guest lasts for this page only
  }
}

let guestInFlight: Promise<string> | null = null

/** A valid guest access token: the stored one, refreshed when needed, or a new guest sign-in. */
export function ensureGuestToken(): Promise<string> {
  guestInFlight ??= (async () => {
    const stored = readGuest()
    if (stored && stored.expiresAt - Date.now() > 60_000) return stored.accessToken
    if (stored) {
      try {
        const raw = await call<RawSession>('/token?grant_type=refresh_token', { body: { refresh_token: stored.refreshToken } })
        const next = toSession(raw)
        writeGuest({ accessToken: next.accessToken, refreshToken: next.refreshToken, expiresAt: next.expiresAt })
        return next.accessToken
      } catch (error) {
        if (error instanceof AuthError && error.code === 'network') throw error
        writeGuest(null)
      }
    }
    const raw = await call<RawSession>('/signup', { body: {} })
    const fresh = toSession(raw)
    writeGuest({ accessToken: fresh.accessToken, refreshToken: fresh.refreshToken, expiresAt: fresh.expiresAt })
    return fresh.accessToken
  })().finally(() => {
    guestInFlight = null
  })
  return guestInFlight
}

/** Drop the guest sign-in (its workday can no longer be reached). */
export function forgetGuestSession() {
  writeGuest(null)
}

export interface SignUpInput {
  name: string
  email: string
  password: string
  agreements: Omit<AccountAgreements, 'version' | 'agreedAt'>
}

export type SignUpResult = { status: 'signed_in'; session: AuthSession } | { status: 'check_email'; email: string }

export async function signUp(input: SignUpInput): Promise<SignUpResult> {
  const agreements: AccountAgreements = {
    ...input.agreements,
    version: AGREEMENT_VERSION,
    agreedAt: new Date().toISOString(),
  }
  const raw = await call<RawSession | RawUser>(`/signup?redirect_to=${encodeURIComponent(redirectUrl())}`, {
    body: {
      email: input.email,
      password: input.password,
      data: { name: input.name, agreements },
    },
  })
  if ('access_token' in raw && raw.access_token) {
    const session = toSession(raw)
    writeStored(session, true)
    return { status: 'signed_in', session }
  }
  // Email confirmation is on (or the address is already registered: GoTrue answers
  // the same way on purpose, so we do not reveal which).
  return { status: 'check_email', email: input.email }
}

export async function signIn(email: string, password: string, remember: boolean): Promise<AuthSession> {
  const raw = await call<RawSession>('/token?grant_type=password', { body: { email, password } })
  const session = toSession(raw)
  persistentPref = remember
  writeStored(session, remember)
  return session
}

export async function signOut(): Promise<void> {
  const session = getSession()
  writeStored(null, persistentPref)
  if (session) {
    try {
      await call('/logout?scope=local', { token: session.accessToken })
    } catch {
      // The local session is already gone; a failed revoke only leaves the refresh token to expire.
    }
  }
}

export async function resendConfirmation(email: string): Promise<void> {
  await call(`/resend?redirect_to=${encodeURIComponent(redirectUrl())}`, { body: { type: 'signup', email } })
}

export async function requestPasswordReset(email: string): Promise<void> {
  await call(`/recover?redirect_to=${encodeURIComponent(redirectUrl())}`, { body: { email } })
}

export async function updatePassword(password: string): Promise<void> {
  const session = await ensureFreshSession()
  if (!session) throw new AuthError('session_expired', '로그인이 만료됐어요. 다시 로그인해 주세요.')
  const raw = await call<RawUser>('/user', { method: 'PUT', token: session.accessToken, body: { password } })
  writeStored({ ...session, user: toUser(raw) }, persistentPref)
}

/**
 * Supabase email links come back as `#access_token=…&refresh_token=…&type=signup|recovery`
 * (or `#error=…`). Consume the fragment once, store the session and strip it from the URL.
 */
export async function consumeAuthRedirect(): Promise<
  { type: 'signup' | 'recovery' | 'magiclink' | 'other'; session: AuthSession } | { type: 'error'; message: string } | null
> {
  const hash = window.location.hash.replace(/^#/, '')
  if (!/(^|&)(access_token|error)=/.test(hash)) return null
  const params = new URLSearchParams(hash)
  const clean = () => window.history.replaceState(null, '', window.location.pathname + window.location.search)

  if (params.get('error')) {
    clean()
    const expired = params.get('error_code') === 'otp_expired'
    return {
      type: 'error',
      message: expired ? '메일 링크가 만료됐어요. 다시 요청해 주세요.' : '메일 링크를 처리하지 못했어요. 다시 요청해 주세요.',
    }
  }

  const accessToken = params.get('access_token') ?? ''
  const refreshToken = params.get('refresh_token') ?? ''
  const expiresIn = Number(params.get('expires_in') ?? '3600')
  const type = (params.get('type') ?? 'other') as 'signup' | 'recovery' | 'magiclink' | 'other'
  clean()
  if (!accessToken || !refreshToken) return { type: 'error', message: '메일 링크를 처리하지 못했어요.' }

  try {
    const rawUser = await call<RawUser>('/user', { method: 'GET', token: accessToken })
    const session: AuthSession = {
      accessToken,
      refreshToken,
      expiresAt: Date.now() + expiresIn * 1000,
      user: toUser(rawUser),
    }
    writeStored(session, true)
    return { type, session }
  } catch (error) {
    return { type: 'error', message: error instanceof AuthError ? error.message : '메일 링크를 처리하지 못했어요.' }
  }
}

/* ------------------------------------------------------------------ */
/* Client-side checks (the server enforces its own policy as well)     */
/* ------------------------------------------------------------------ */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function validateEmail(email: string): string | null {
  if (!email.trim()) return '이메일을 적어 주세요.'
  if (!EMAIL_RE.test(email.trim())) return '이메일 형식이 맞지 않아요. 예: name@school.ac.kr'
  return null
}

const COMMON_PASSWORDS = new Set([
  'password',
  'password1',
  'password123',
  'qwerty123',
  'qwer1234',
  'asdf1234',
  'abcd1234',
  'a1234567',
  '12345678',
  '123456789',
  '1q2w3e4r',
  '1q2w3e4r!',
  'iloveyou1',
  'igno1234',
])

export interface PasswordCheck {
  id: 'length' | 'mix' | 'personal' | 'common'
  label: string
  ok: boolean
}

export function checkPassword(password: string, email: string, name: string): PasswordCheck[] {
  const local = email.split('@')[0]?.toLowerCase() ?? ''
  const lower = password.toLowerCase()
  const kinds = [/[a-z]/i, /\d/, /[^a-z\d]/i].filter((re) => re.test(password)).length
  return [
    { id: 'length', label: '8자 이상 64자 이하', ok: password.length >= 8 && password.length <= 64 },
    { id: 'mix', label: '영문, 숫자, 특수문자 중 2가지 이상', ok: kinds >= 2 },
    {
      id: 'personal',
      label: '이메일 아이디나 이름이 들어가지 않음',
      ok:
        password.length > 0 &&
        !(local.length >= 3 && lower.includes(local)) &&
        !(name.trim().length >= 2 && lower.includes(name.trim().toLowerCase())),
    },
    {
      id: 'common',
      label: '같은 문자 반복이나 흔한 비밀번호가 아님',
      ok: password.length > 0 && !COMMON_PASSWORDS.has(lower) && !/(.)\1{3,}/.test(password),
    },
  ]
}

export function passwordStrength(password: string, checks: PasswordCheck[]): 0 | 1 | 2 | 3 {
  if (!password) return 0
  if (!checks.every((c) => c.ok)) return 1
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^a-z\d]/i].filter((re) => re.test(password)).length
  return password.length >= 12 && kinds >= 3 ? 3 : 2
}

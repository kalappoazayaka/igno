import { useEffect, useSyncExternalStore } from 'react'
import { ensureFreshSession, getSession, onAuthChange, type AuthSession } from '@/workstation/services/auth'

let snapshot: AuthSession | null = getSession()

function subscribe(onChange: () => void) {
  return onAuthChange((next) => {
    snapshot = next
    onChange()
  })
}

/** Current signed-in session (or null). Re-renders on sign-in, sign-out and token refresh. */
export function useAccount(): AuthSession | null {
  const session = useSyncExternalStore(subscribe, () => snapshot)

  // Refresh the access token on mount and every 10 minutes while the page is open.
  useEffect(() => {
    void ensureFreshSession()
    const timer = window.setInterval(() => void ensureFreshSession(), 10 * 60_000)
    // Another tab signed in or out: pick up the change.
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === 'igno_auth_session_v1') {
        snapshot = getSession()
        void ensureFreshSession()
      }
    }
    window.addEventListener('storage', onStorage)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  return session
}

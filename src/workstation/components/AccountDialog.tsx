import { useEffect, useState } from 'react'
import { LoginForm, SignUpForm, type AccountTab } from '@/workstation/components/AccountForms'
import { Sheet, SheetHead } from '@/workstation/components/AccountSheets'
import { useAccount } from '@/workstation/services/useAccount'

/** Sign-up / login window opened from the account card next to the clock-in pass. */
export function AccountDialog({
  initialTab,
  initialName,
  onNameChange,
  onClose,
}: {
  initialTab: Exclude<AccountTab, 'guest'>
  initialName: string
  onNameChange: (name: string) => void
  onClose: () => void
}) {
  const [tab, setTab] = useState<Exclude<AccountTab, 'guest'>>(initialTab)
  const [name, setName] = useState(initialName)
  const account = useAccount()

  // Signed in (login, or sign-up without email confirmation): the window has done its job.
  useEffect(() => {
    if (account) onClose()
  }, [account, onClose])

  const switchTab = (next: AccountTab) => {
    if (next !== 'guest') setTab(next)
    else onClose()
  }

  return (
    <Sheet label={tab === 'signup' ? '회원가입' : '로그인'} onClose={onClose}>
      <SheetHead overline="IGNO 계정" title={tab === 'signup' ? '회원가입' : '로그인'} onClose={onClose} />
      <div className="ws-filter mt-5" role="tablist" aria-label="계정">
        <button type="button" role="tab" aria-selected={tab === 'login'} onClick={() => setTab('login')}>
          로그인
        </button>
        <button type="button" role="tab" aria-selected={tab === 'signup'} onClick={() => setTab('signup')}>
          회원가입
        </button>
      </div>
      <div className="mt-6" role="tabpanel">
        {tab === 'signup' ? (
          <SignUpForm
            name={name}
            onNameChange={(v) => {
              setName(v)
              onNameChange(v)
            }}
            onSwitchTab={switchTab}
          />
        ) : (
          <LoginForm onSwitchTab={switchTab} />
        )}
      </div>
    </Sheet>
  )
}

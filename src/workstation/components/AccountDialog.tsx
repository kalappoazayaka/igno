import { useEffect, useState } from 'react'
import { LoginForm, SignUpForm, type AccountTab } from '@/workstation/components/AccountForms'
import { Sheet, SheetHead } from '@/workstation/components/AccountSheets'
import { useAccount } from '@/workstation/services/useAccount'
import { GlassTabs } from '@/components/liquid-glass'

/** Sign-up / login window opened from the account card next to the clock-in pass. */
export function AccountDialog({
  initialTab,
  onClose,
}: {
  initialTab: Exclude<AccountTab, 'guest'>
  onClose: () => void
}) {
  const [tab, setTab] = useState<Exclude<AccountTab, 'guest'>>(initialTab)
  const [name, setName] = useState('')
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
      <GlassTabs
        aria-label="계정"
        size="lg"
        className="ws-glass-tabs mt-5"
        value={tab}
        onValueChange={setTab}
        options={[
          { value: 'login', label: '로그인' },
          { value: 'signup', label: '회원가입' },
        ]}
      />
      <div className="mt-6">
        {tab === 'signup' ? (
          <SignUpForm name={name} onNameChange={setName} onSwitchTab={switchTab} />
        ) : (
          <LoginForm onSwitchTab={switchTab} />
        )}
      </div>
    </Sheet>
  )
}

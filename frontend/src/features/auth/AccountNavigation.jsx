import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { useAuth } from './AuthProvider.jsx'

const accountLink = 'inline-flex min-h-11 items-center text-sm font-bold whitespace-nowrap text-muted no-underline underline-offset-8 hover:text-brand aria-[current=page]:text-brand aria-[current=page]:underline'

export default function AccountNavigation({ onNavigate }) {
  const { user, status, logout } = useAuth()
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const accountPath = user?.role === 'admin' ? '/admin' : '/my-orders'

  if (status === 'loading') return null

  async function signOut() {
    setLogoutError('')
    setIsSigningOut(true)
    try {
      await logout()
      onNavigate?.()
    } catch {
      setLogoutError('Couldn’t sign out. Please try again.')
    } finally {
      setIsSigningOut(false)
    }
  }

  return (
    <div className="relative">
      <nav className="flex items-center gap-x-4 max-[1040px]:flex-wrap min-[1152px]:gap-x-5" aria-label="Account navigation">
        {user ? (
          <>
            <NavLink className={accountLink} to={accountPath} onClick={() => onNavigate?.(accountPath)}>
              {user.role === 'admin' ? 'Staff' : 'My orders'}
            </NavLink>
            {user.role === 'customer' && <NavLink className={accountLink} to="/account" onClick={() => onNavigate?.('/account')}>Account</NavLink>}
            <button
              className={`${accountLink} cursor-pointer disabled:cursor-default disabled:opacity-60`}
              type="button"
              disabled={isSigningOut}
              onClick={signOut}
            >
              {isSigningOut ? 'Signing out…' : 'Sign out'}
            </button>
          </>
        ) : (
          <NavLink className={accountLink} to="/login" onClick={() => onNavigate?.('/login')}>Sign in</NavLink>
        )}
      </nav>
      {logoutError && (
        <p className="pb-2 text-sm text-brand min-[851px]:absolute min-[851px]:right-0 min-[851px]:z-10 min-[851px]:w-max min-[851px]:rounded min-[851px]:border min-[851px]:border-rule min-[851px]:bg-paper min-[851px]:p-2 min-[851px]:shadow" role="alert">
          {logoutError}
        </p>
      )}
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { ChevronDown, LayoutDashboard, LogOut, ReceiptText, UserRound } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAuth } from './AuthProvider.jsx'

const menuItem = 'flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-sm font-bold text-ink no-underline hover:bg-paper focus-visible:bg-paper aria-[current=page]:bg-paper aria-[current=page]:text-brand'

export default function AccountNavigation({ inDrawer = false, onNavigate }) {
  const { user, status, logout } = useAuth()
  if (status === 'loading') return null
  if (user) return inDrawer ? null : <ProfileMenu isStaff={user.role === 'admin'} logout={logout} />

  return (
    <nav className={inDrawer ? 'border-t border-rule pt-2' : 'hidden min-[1040px]:block'} aria-label="Account navigation">
      <NavLink className="inline-flex min-h-11 items-center text-sm font-bold whitespace-nowrap text-muted no-underline underline-offset-8 hover:text-brand aria-[current=page]:text-brand aria-[current=page]:underline" to="/login" onClick={onNavigate}>
        Sign in
      </NavLink>
    </nav>
  )
}

function ProfileMenu({ isStaff, logout }) {
  const container = useRef(null)
  const trigger = useRef(null)
  const [open, setOpen] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  function close() {
    setOpen(false)
  }

  useEffect(() => {
    if (!open) return

    function closeOutside(event) {
      if (!container.current?.contains(event.target)) setOpen(false)
    }

    function closeOnEscape(event) {
      if (event.key !== 'Escape') return
      setOpen(false)
      trigger.current?.focus({ preventScroll: true })
    }

    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('focusin', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  async function signOut() {
    setLogoutError('')
    setIsSigningOut(true)
    try {
      await logout()
    } catch {
      setLogoutError('Couldn’t sign out. Please try again.')
    } finally {
      setIsSigningOut(false)
    }
  }

  return (
    <div ref={container} className="min-[1040px]:relative">
      <button
        ref={trigger}
        type="button"
        aria-label="Profile menu"
        aria-controls="profile-navigation"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="group flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-full text-ink hover:text-brand aria-expanded:text-brand"
      >
        <span className="grid size-10 place-items-center rounded-full bg-[#ede6d7] group-hover:bg-[#e7ddca] group-aria-expanded:bg-brand group-aria-expanded:text-white motion-safe:transition-colors">
          <UserRound size={21} aria-hidden="true" />
        </span>
        <ChevronDown className="hidden group-aria-expanded:rotate-180 motion-safe:transition-transform min-[1040px]:block" size={16} aria-hidden="true" />
      </button>
      <nav
        id="profile-navigation"
        aria-label="Account navigation"
        hidden={!open}
        className="absolute top-full right-0 z-10 mt-3 max-h-[calc(100dvh-6rem)] w-56 overflow-y-auto rounded-xl border border-rule bg-white p-1.5 shadow-lg motion-safe:animate-[hero-enter_150ms_ease-out]"
      >
        {isStaff ? (
          <NavLink className={menuItem} to="/admin" onClick={close}>
            <LayoutDashboard size={18} aria-hidden="true" /> Staff
          </NavLink>
        ) : (
          <>
            <NavLink className={menuItem} to="/my-orders" onClick={close}>
              <ReceiptText size={18} aria-hidden="true" /> My orders
            </NavLink>
            <NavLink className={menuItem} to="/account" onClick={close}>
              <UserRound size={18} aria-hidden="true" /> Account
            </NavLink>
          </>
        )}
        <div className="mt-1 border-t border-rule pt-1">
          <button
            className={`${menuItem} cursor-pointer hover:text-brand disabled:cursor-default disabled:opacity-60`}
            type="button"
            disabled={isSigningOut}
            onClick={signOut}
          >
            <LogOut size={18} aria-hidden="true" /> {isSigningOut ? 'Signing out…' : 'Sign out'}
          </button>
          {logoutError && <p className="px-3 pb-2 text-sm text-brand" role="alert">{logoutError}</p>}
        </div>
      </nav>
    </div>
  )
}

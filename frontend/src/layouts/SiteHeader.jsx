import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronRight, CircleHelp, Heart, Leaf, Menu, ShoppingBag, Utensils, X } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import AccountNavigation from '../features/auth/AccountNavigation.jsx'
import { useOrderingFlow } from '../features/ordering/OrderingProvider.jsx'
import { publicNavigation } from './publicNavigation.js'
import Wordmark from './Wordmark.jsx'

const shortcutIcons = { '/cart': ShoppingBag, '/favorites': Heart, '/faq': CircleHelp, '/meal-builder': Utensils, '/nutrition': Leaf }
const navigation = publicNavigation.filter(({ path }) => path !== '/order' && path !== '/checkout' && !shortcutIcons[path])
const shortcuts = publicNavigation.filter(({ path }) => shortcutIcons[path])
const desktopMedia = '(min-width: 1040px)'
const iconButton = 'inline-grid size-11 shrink-0 cursor-pointer place-items-center rounded-[0.48rem] border border-ink text-ink hover:bg-ink hover:text-paper'

function OrderNow({ onClick }) {
  return (
    <NavLink
      className="inline-flex min-h-14 w-full shrink-0 items-center justify-between gap-3 rounded-[0.48rem] bg-black px-5 py-3 text-base font-bold whitespace-nowrap text-white no-underline hover:underline hover:underline-offset-4 min-[1040px]:w-auto"
      to="/order"
      onClick={onClick}
    >
      Order now <ArrowRight className="shrink-0" size={19} aria-hidden="true" />
    </NavLink>
  )
}

function CartLink() {
  const { summary: { itemCount } } = useOrderingFlow()

  return (
    <NavLink
      className="relative inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-[0.48rem] border border-ink text-sm font-bold text-ink no-underline hover:bg-ink hover:text-paper aria-[current=page]:bg-ink aria-[current=page]:text-paper min-[1152px]:px-3"
      to="/cart"
      title="Cart"
      aria-label="Cart"
      aria-describedby="header-cart-count"
    >
      <ShoppingBag size={21} aria-hidden="true" />
      <span className="hidden min-[1152px]:inline" aria-hidden="true">Cart</span>
      <span className="absolute -top-1.5 -right-1.5 grid min-h-5 min-w-5 place-items-center rounded-full border border-paper bg-gold px-1 text-[0.68rem] leading-none font-bold text-ink tabular-nums" aria-hidden="true">
        {itemCount > 99 ? '99+' : itemCount}
      </span>
      <span id="header-cart-count" className="sr-only">{itemCount} {itemCount === 1 ? 'item' : 'items'} in cart</span>
    </NavLink>
  )
}

function DrawerNavigation({ close }) {
  return (
    <nav className="grid gap-5" aria-label="Main navigation">
      <ul className="divide-y divide-rule border-y border-rule" role="list">
        {navigation.map(({ label, path }) => (
          <li key={path}>
            <NavLink className="flex min-h-11 items-center justify-between gap-2 px-2 text-base font-bold no-underline hover:bg-[#eee6d3] aria-[current=page]:bg-[#eee6d3] aria-[current=page]:text-brand" to={path} end onClick={close}>
              {label}<ChevronRight className="shrink-0 text-brand" size={17} aria-hidden="true" />
            </NavLink>
          </li>
        ))}
      </ul>
      <ul className="grid grid-cols-3 gap-2" role="list">
        {shortcuts.map(({ label, path }) => {
          const Icon = shortcutIcons[path]

          return (
            <li key={path}>
              <NavLink className="grid min-h-16 justify-items-center content-center gap-1 rounded-[0.48rem] border border-rule px-1 text-center text-xs leading-tight font-bold no-underline hover:border-brand hover:text-brand aria-[current=page]:border-brand aria-[current=page]:text-brand" to={path} end onClick={close}>
                <Icon size={21} aria-hidden="true" /> {label}
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export default function SiteHeader({ pathname }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const toggleRef = useRef(null)
  const drawerRef = useRef(null)

  const closeMenu = useCallback(() => {
    const drawer = drawerRef.current
    if (!drawer?.open) return
    drawer.close()
    setMenuOpen(false)
    const toggle = toggleRef.current
    if (toggle?.getClientRects().length) toggle.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    closeMenu()
  }, [pathname, closeMenu])

  useEffect(() => {
    if (!menuOpen) return
    const desktop = window.matchMedia(desktopMedia)
    function closeOnDesktop(event) {
      if (event.matches) closeMenu()
    }
    desktop.addEventListener('change', closeOnDesktop)
    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [menuOpen, closeMenu])

  function openMenu() {
    const drawer = drawerRef.current
    if (drawer.open) return
    drawer.showModal()
    setMenuOpen(true)
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      drawer.firstElementChild?.animate([{ transform: 'translateY(0.5rem)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], {
        duration: 180, easing: 'ease-out',
      })
    }
  }

  return (
    <header className="relative z-10 border-b border-rule bg-paper leading-[normal]">
      <div className="site-container grid min-h-[4.25rem] grid-cols-[minmax(0,1fr)_auto] items-center gap-2 min-[1040px]:min-h-20 min-[1040px]:grid-cols-[auto_1fr_auto] min-[1040px]:gap-4">
        <Wordmark label="Campus Bites home" compact />
        <nav className="hidden items-center justify-self-center gap-5 min-[1040px]:flex min-[1240px]:gap-8" aria-label="Main navigation">
          {navigation.map(({ label, path }) => (
            <NavLink className="flex min-h-11 items-center rounded-sm text-sm font-bold text-muted underline-offset-8 hover:text-brand aria-[current=page]:text-brand aria-[current=page]:underline" key={path} to={path} end>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-2.5 justify-self-end min-[1040px]:gap-3 min-[1152px]:gap-5">
          <div className="hidden min-[1040px]:block"><AccountNavigation /></div>
          <CartLink />
          <div className="hidden min-[1040px]:block"><OrderNow /></div>
          <button
            className={`${iconButton} min-[1040px]:hidden`}
            type="button"
            ref={toggleRef}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls="site-navigation"
            onClick={openMenu}
          >
            <Menu size={23} aria-hidden="true" />
          </button>
        </div>
      </div>
      <dialog
        id="site-navigation"
        ref={drawerRef}
        aria-labelledby="drawer-title"
        className="fixed inset-0 m-0 h-dvh max-h-dvh w-full max-w-none overflow-y-auto overscroll-contain bg-paper text-ink"
        onCancel={(event) => { event.preventDefault(); closeMenu() }}
        onClose={() => { if (!drawerRef.current?.open) setMenuOpen(false) }}
      >
        <div className="mx-auto grid min-h-full w-full max-w-xl content-start gap-5 px-[clamp(1rem,5vw,1.75rem)] pt-5 pb-7">
          <div className="flex items-center justify-between gap-4">
            <h2 id="drawer-title" className="font-heading text-4xl leading-none font-extrabold">Menu</h2>
            <button className={iconButton} type="button" aria-label="Close menu" onClick={closeMenu}>
              <X size={22} aria-hidden="true" />
            </button>
          </div>
          <OrderNow onClick={closeMenu} />
          <DrawerNavigation close={closeMenu} />
          <div className="border-t border-rule pt-2">
            <AccountNavigation onNavigate={closeMenu} />
          </div>
        </div>
      </dialog>
    </header>
  )
}

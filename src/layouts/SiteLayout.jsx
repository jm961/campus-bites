import { useEffect, useRef } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import AccountNavigation from '../features/auth/AccountNavigation.jsx'

const navigation = [
  { label: 'Home', path: '/' },
  { label: 'About', path: '/about' },
  { label: 'Features', path: '/features' },
  { label: 'Contact', path: '/contact' },
]

function Wordmark({ label }) {
  return (
    <Link
      className="inline-flex items-center justify-self-start gap-[0.6rem] font-heading text-[1.85rem] font-extrabold leading-none tracking-[-0.02em] whitespace-nowrap no-underline
        [@media(max-width:720px)]:text-[1.7rem]"
      to="/"
      aria-label={label}
    >
      <img className="size-9 flex-none object-contain" src={`${import.meta.env.BASE_URL}campus-bites-mark.png`} alt="" width="36" height="36" />
      <span>Campus Bites<span className="text-brand">.</span></span>
    </Link>
  )
}

export default function SiteLayout({ pathname, title }) {
  const mainRef = useRef(null)
  const previousPath = useRef(pathname)

  useEffect(() => {
    document.title = title
    if (previousPath.current !== pathname) {
      window.scrollTo(0, 0)
      mainRef.current?.focus({ preventScroll: true })
      previousPath.current = pathname
    }
  }, [pathname, title])

  function skipToMain(event) {
    event.preventDefault()
    const main = mainRef.current
    main?.focus()
    main?.scrollIntoView()
  }

  return (
    <>
      <a
        className="absolute top-3 left-3 z-3 -translate-y-[150%] bg-paper px-4 py-3 underline focus:translate-y-0"
        href="#main-content"
        onClick={skipToMain}
      >
        Skip to content
      </a>
      <header className="border-b border-rule bg-paper leading-[normal]">
        <div className="site-container grid min-h-[4.75rem] grid-cols-[1fr_auto_1fr] items-center gap-4
          [@media(max-width:850px)]:grid-cols-[1fr_auto] [@media(max-width:850px)]:gap-x-[0.65rem] [@media(max-width:850px)]:gap-y-0 [@media(max-width:850px)]:pt-3">
          <Wordmark label="Campus Bites home" />
          <nav
            className="flex items-center gap-[clamp(0.6rem,2.4vw,2.25rem)]
              [@media(max-width:850px)]:col-span-full [@media(max-width:850px)]:mt-[0.2rem] [@media(max-width:850px)]:max-w-[26rem] [@media(max-width:850px)]:justify-between"
            aria-label="Main navigation"
          >
            {navigation.map(({ label, path }) => (
              <NavLink
                className="relative px-[0.15rem] py-3 text-[0.88rem] font-bold text-muted no-underline hover:text-brand
                  after:absolute after:inset-x-[0.1rem] after:bottom-[0.38rem] after:hidden after:h-0.5 after:bg-current
                  aria-[current=page]:text-brand aria-[current=page]:after:block [@media(max-width:850px)]:py-[0.85rem]"
                key={path}
                to={path}
                end
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center justify-self-end gap-4 [@media(max-width:850px)]:contents">
            <AccountNavigation />
            <NavLink
              className="inline-flex min-h-[2.7rem] items-center justify-self-end gap-2 rounded-[0.38rem] border border-ink px-[0.85rem] py-2 text-[0.9rem] font-bold whitespace-nowrap no-underline
                transition-colors duration-150 ease-[ease] hover:bg-ink hover:text-paper aria-[current=page]:bg-ink aria-[current=page]:text-paper motion-reduce:transition-none
                [@media(max-width:850px)]:col-start-2 [@media(max-width:850px)]:row-start-1"
              to="/order"
            >
              Order now <ArrowRight size={15} aria-hidden="true" />
            </NavLink>
          </div>
        </div>
      </header>
      <main className="focus:outline-none" id="main-content" ref={mainRef} tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="border-t border-rule leading-[normal]">
        <div className="site-container flex flex-wrap items-center gap-x-5 gap-y-[0.55rem] py-[1.35rem]">
          <Wordmark />
          <p className="text-[0.85rem] text-muted [@media(max-width:520px)]:order-1 [@media(max-width:520px)]:basis-full">
            A CSCI426 restaurant ordering project.
          </p>
          <Link className="text-link ml-auto text-[0.9rem]" to="/order">See the menu <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      </footer>
    </>
  )
}

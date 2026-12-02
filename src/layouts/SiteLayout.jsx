import { useEffect, useRef } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

const navigation = [
  { label: 'Home', path: '/' },
  { label: 'About', path: '/about' },
  { label: 'Features', path: '/features' },
  { label: 'Contact', path: '/contact' },
]

function Wordmark({ label }) {
  return (
    <Link className="wordmark" to="/" aria-label={label}>
      <img className="wordmark-mark" src={`${import.meta.env.BASE_URL}campus-bites-mark.png`} alt="" width="36" height="36" />
      <span>Campus Bites<span className="wordmark-dot">.</span></span>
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
      <a className="skip-link" href="#main-content" onClick={skipToMain}>Skip to content</a>
      <header className="site-header">
        <div className="container header-inner">
          <Wordmark label="Campus Bites home" />
          <nav className="site-nav" aria-label="Main navigation">
            {navigation.map(({ label, path }) => (
              <NavLink key={path} to={path} end>{label}</NavLink>
            ))}
          </nav>
          <NavLink className="header-order" to="/order">
            Order now <ArrowRight size={15} aria-hidden="true" />
          </NavLink>
        </div>
      </header>
      <main id="main-content" ref={mainRef} tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="container footer-inner">
          <Wordmark />
          <p>A CSCI426 restaurant ordering demo.</p>
          <Link className="text-link" to="/order">See the menu <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      </footer>
    </>
  )
}

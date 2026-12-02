import { StrictMode, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { ArrowRight, Utensils } from 'lucide-react'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-800.css'
import '@fontsource/dm-sans/latin-400.css'
import '@fontsource/dm-sans/latin-700.css'
import { About, Contact, Features, Home } from './pages/SitePages.jsx'
import Order from './pages/Order.jsx'
import './styles.css'

const pageTitles = {
  '/': 'Campus Bites | Campus Café',
  '/about': 'About | Campus Bites',
  '/features': 'Features | Campus Bites',
  '/contact': 'Contact | Campus Bites',
  '/order': 'Order Lunch | Campus Bites',
}

const navigation = [
  { label: 'Home', path: '/' },
  { label: 'About', path: '/about' },
  { label: 'Features', path: '/features' },
  { label: 'Contact', path: '/contact' },
]

function App() {
  const { pathname } = useLocation()
  const previousPath = useRef(pathname)

  useEffect(() => {
    document.title = pageTitles[pathname] ?? 'Page Unavailable | Campus Bites'
    if (previousPath.current !== pathname) {
      window.scrollTo(0, 0)
      document.getElementById('main-content')?.focus({ preventScroll: true })
      previousPath.current = pathname
    }
  }, [pathname])

  function skipToMain(event) {
    event.preventDefault()
    const main = document.getElementById('main-content')
    main?.focus()
    main?.scrollIntoView()
  }

  return (
    <>
      <a className="skip-link" href="#main-content" onClick={skipToMain}>Skip to content</a>
      <header className="site-header">
        <div className="container header-inner">
          <Link className="wordmark" to="/" aria-label="Campus Bites home">
            <span className="wordmark-icon"><Utensils size={18} aria-hidden="true" /></span>
            <span>Campus Bites<span className="wordmark-dot">.</span></span>
          </Link>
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
      <main id="main-content" tabIndex={-1}>
        <Routes>
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />
          <Route path="features" element={<Features />} />
          <Route path="contact" element={<Contact />} />
          <Route path="order" element={<Order />} />
          <Route path="*" element={<PageUnavailable />} />
        </Routes>
      </main>
      <footer className="site-footer">
        <div className="container footer-inner">
          <Link className="wordmark" to="/">
            <span className="wordmark-icon"><Utensils size={18} aria-hidden="true" /></span>
            <span>Campus Bites<span className="wordmark-dot">.</span></span>
          </Link>
          <p>A CSCI426 restaurant ordering demo.</p>
          <Link className="text-link" to="/order">See the menu <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      </footer>
    </>
  )
}

function PageUnavailable() {
  return (
    <section className="container content-page">
      <h1>Page unavailable</h1>
      <p>Return home to find the café menu and ordering information.</p>
      <Link className="button" to="/">Back to home <ArrowRight size={18} aria-hidden="true" /></Link>
    </section>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)

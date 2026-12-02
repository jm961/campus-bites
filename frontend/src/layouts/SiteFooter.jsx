import { useEffect, useRef } from 'react'
import { MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PICKUP_LOCATION } from '../data/cafe.js'
import { useAuth } from '../features/auth/AuthProvider.jsx'
import { customerLinks } from '../features/auth/customerLinks.js'
import { publicNavigation } from './publicNavigation.js'
import SocialShareIcon from './SocialShareIcon.jsx'
import Wordmark from './Wordmark.jsx'

const publicProjectUrl = 'https://jm961.github.io/campus-bites/'
const shareUrl = encodeURIComponent(publicProjectUrl)
const shareLinks = [
  { label: 'WhatsApp', href: `https://wa.me/?text=${shareUrl}` },
  { label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${shareUrl}` },
]

const footerLink = 'inline-flex max-w-full items-center gap-1.5 rounded-sm leading-snug underline-offset-4 focus-visible:outline-gold'
const plainLink = `${footerLink} min-h-11 text-sm text-paper hover:text-gold hover:underline`
const heading = 'mb-1 font-heading text-[1.35rem] leading-tight font-bold text-gold'

function FooterOutline() {
  const outline = useRef(null)

  useEffect(() => {
    const graphic = outline.current
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reduceMotion.matches || !graphic?.animate || !window.IntersectionObserver) return

    let reveal
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      if (reduceMotion.matches) return

      reveal = graphic.animate([
        { opacity: 0.04, transform: 'translateY(12px)' },
        { opacity: 0.17, transform: 'translateY(0)' },
      ], { duration: 650, easing: 'cubic-bezier(0.2, 0.65, 0.3, 1)' })
    }, { threshold: 0.12 })

    observer.observe(graphic)
    return () => {
      observer.disconnect()
      reveal?.cancel()
    }
  }, [])

  return (
    <img
      className="pointer-events-none absolute -right-20 -bottom-18 size-[22rem] max-w-none opacity-[0.17] select-none sm:-right-12 sm:-bottom-28 sm:size-[28rem] min-[1000px]:right-0 min-[1000px]:-bottom-45 min-[1000px]:size-[34rem]"
      src={`${import.meta.env.BASE_URL}campus-bites-outline.svg`}
      alt=""
      aria-hidden="true"
      width="192"
      height="192"
      ref={outline}
    />
  )
}

function FooterAccount() {
  const { user, status } = useAuth()
  const loading = status === 'loading'

  return (
    <nav aria-label="Footer account" aria-busy={loading}>
      <h2 className={heading}>Account</h2>
      {!loading && (
        <ul role="list">
          {user ? (
            user.role === 'admin' ? <li><Link className={plainLink} to="/admin">Staff</Link></li> : (
              <>
                <li><Link className={plainLink} to="/account">Student account</Link></li>
                {customerLinks.map(({ label, path }) => <li key={path}><Link className={plainLink} to={path}>{label}</Link></li>)}
              </>
            )
          ) : (
            <>
              <li><Link className={plainLink} to="/login">Sign in</Link></li>
              <li><Link className={plainLink} to="/signup">Create account</Link></li>
            </>
          )}
        </ul>
      )}
    </nav>
  )
}

export default function SiteFooter() {
  return (
    <footer className="relative isolate overflow-hidden border-t border-paper/15 bg-ink text-paper">
      <FooterOutline />
      <div className="site-container relative grid items-start gap-6 py-6 sm:gap-8 sm:py-8 min-[851px]:grid-cols-[minmax(12rem,1.1fr)_minmax(0,2.2fr)] min-[851px]:py-10">
        <div className="grid min-w-0 justify-items-start gap-3">
          <Wordmark inverse />
          <div className="flex gap-2.5 text-sm leading-normal">
            <MapPin className="mt-0.5 shrink-0 text-gold" size={17} aria-hidden="true" />
            <div>
              <p className="font-bold">Pick up at the café</p>
              <p className="text-[#d6d0c0]">{PICKUP_LOCATION.building}, {PICKUP_LOCATION.floor.toLowerCase()}</p>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 items-start gap-x-4 gap-y-5 border-t border-paper/20 pt-5 sm:grid-cols-[1.35fr_1fr_1.1fr] sm:gap-x-6 min-[851px]:border-0 min-[851px]:pt-0">
          <nav className="col-span-full sm:col-span-1" aria-label="Footer navigation">
            <h2 className={heading}>Pages</h2>
            <ul className="grid grid-cols-2 items-center gap-x-3" role="list">
              {publicNavigation.map(({ label, path }) => (
                <li key={path}>
                  <Link className={plainLink} to={path}>{label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <FooterAccount />
          <nav aria-label="Share Campus Bites">
            <h2 className={heading}>Share Campus Bites</h2>
            <ul role="list">
              {shareLinks.map(({ label, href }) => (
                <li key={label}>
                  <a className={plainLink} href={href} target="_blank" rel="noopener noreferrer" aria-label={`Share on ${label}`}>
                    <SocialShareIcon platform={label} /> {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  )
}

import { useEffect, useRef } from 'react'
import { Outlet } from 'react-router-dom'
import SiteFooter from './SiteFooter.jsx'
import SiteHeader from './SiteHeader.jsx'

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
    <div className="flex min-h-svh flex-col">
      <a
        className="absolute top-3 left-3 z-20 -translate-y-[150%] bg-paper px-4 py-3 underline focus:translate-y-0"
        href="#main-content"
        onClick={skipToMain}
      >
        Skip to content
      </a>
      <SiteHeader pathname={pathname} />
      <main className="flex-1 focus:outline-none" id="main-content" ref={mainRef} tabIndex={-1}>
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  )
}

import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

export default function PageUnavailable() {
  return (
    <section className="site-container content-page">
      <h1 className="page-title">Page unavailable</h1>
      <p className="page-copy">Return home to find the café menu and ordering information.</p>
      <Link className="button mt-[1.65rem]" to="/">Back to home <ArrowRight size={18} aria-hidden="true" /></Link>
    </section>
  )
}

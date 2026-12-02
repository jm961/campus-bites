import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

export default function PageUnavailable() {
  return (
    <section className="container content-page">
      <h1>Page unavailable</h1>
      <p>Return home to find the café menu and ordering information.</p>
      <Link className="button" to="/">Back to home <ArrowRight size={18} aria-hidden="true" /></Link>
    </section>
  )
}

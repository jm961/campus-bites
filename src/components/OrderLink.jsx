import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function OrderLink({ children = 'Browse the menu' }) {
  return <Link className="button" to="/order">{children} <ArrowRight size={19} aria-hidden="true" /></Link>
}

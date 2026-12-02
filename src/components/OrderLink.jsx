import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function OrderLink({ children = 'Browse the menu', className = '' }) {
  return <Link className={`button ${className}`.trimEnd()} to="/order">{children} <ArrowRight size={19} aria-hidden="true" /></Link>
}

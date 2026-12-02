import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './AuthProvider.jsx'
import { getAuthDestination } from './authDestination.js'

export default function RequireAuth({ role, children }) {
  const { user, status, retrySession } = useAuth()
  const { pathname } = useLocation()

  if (status === 'anonymous') {
    return <Navigate to="/login" replace state={{ returnTo: pathname }} />
  }

  if (status === 'loading') {
    return <p className="site-container content-page text-muted" role="status">Checking your session…</p>
  }

  if (status === 'error') {
    return (
      <section className="site-container content-page">
        <h1 className="page-title">Account unavailable</h1>
        <p role="alert" className="page-copy">We couldn’t check your session. Please try again.</p>
        <button className="button mt-5" type="button" onClick={() => void retrySession()}>Try again</button>
      </section>
    )
  }

  if (user.role !== role) {
    return (
      <section className="site-container content-page">
        <h1 className="page-title">Access unavailable</h1>
        <p className="page-copy">This page is for {role === 'admin' ? 'café staff' : 'customers'}.</p>
        <Link className="button mt-5" to={getAuthDestination(user.role)}>
          {user.role === 'admin' ? 'Go to staff' : 'View my orders'}
        </Link>
      </section>
    )
  }

  return children
}

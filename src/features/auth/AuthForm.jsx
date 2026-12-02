import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './AuthProvider.jsx'
import { getAuthDestination } from './authDestination.js'

const inputClasses = 'min-h-11 w-full rounded-[0.38rem] border border-rule bg-[#fffdf7] px-3 py-2 text-ink'

function AuthField({ name, label, error, hint, ...inputProps }) {
  const id = `auth-${name}`
  const description = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ')

  return (
    <div className="grid gap-1.5">
      <label className="font-bold" htmlFor={id}>{label}</label>
      <input
        {...inputProps}
        className={inputClasses}
        id={id}
        name={name}
        aria-describedby={description || undefined}
        aria-invalid={error ? true : undefined}
        required
      />
      {hint && <p id={`${id}-hint`} className="text-[0.85rem] text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="text-[0.85rem] text-brand">{error}</p>}
    </div>
  )
}

export default function AuthForm({ isSignup = false }) {
  const { status, user, login, signup } = useAuth()
  const location = useLocation()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState(null)
  const title = isSignup ? 'Create an account' : 'Sign in'
  const returnTo = location.state?.returnTo

  if (status === 'authenticated') {
    return <Navigate to={getAuthDestination(user.role, returnTo)} replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting) return

    const formData = new FormData(event.currentTarget)
    const credentials = {
      email: String(formData.get('email')).trim(),
      password: String(formData.get('password')),
    }

    setFormError(null)
    setIsSubmitting(true)
    try {
      if (isSignup) {
        await signup({ name: String(formData.get('name')).trim(), ...credentials })
      } else {
        await login(credentials)
      }
    } catch (error) {
      setFormError({
        message: error.status && error.status < 500
          ? error.message
          : 'Campus Bites could not complete the request. Please try again.',
        details: Array.isArray(error.details) ? error.details : [],
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  function fieldError(name) {
    return formError?.details.find(({ path }) => path === name)?.message
  }

  return (
    <section className="site-container content-page" aria-labelledby="auth-title">
      <div className="mx-auto max-w-[28rem]">
        <h1 id="auth-title" className="page-title">{title}</h1>
        {status === 'loading' ? (
          <p role="status" className="text-muted">Checking your session…</p>
        ) : (
          <>
            <form className="grid gap-5" onSubmit={handleSubmit} aria-busy={isSubmitting}>
              {isSignup && (
                <AuthField name="name" label="Name" autoComplete="name" minLength={2} maxLength={80} error={fieldError('name')} />
              )}
              <AuthField name="email" label="Email" type="email" autoComplete="email" maxLength={254} error={fieldError('email')} />
              <AuthField
                name="password"
                label="Password"
                type="password"
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                minLength={isSignup ? 12 : undefined}
                maxLength={128}
                hint={isSignup ? 'Use at least 12 characters.' : undefined}
                error={fieldError('password')}
              />
              {formError && <p role="alert" className="rounded-[0.38rem] border border-brand bg-[#fffdf7] px-3 py-2 text-brand">{formError.message}</p>}
              <button className="button justify-self-start" type="submit" disabled={isSubmitting}>
                {isSubmitting ? (isSignup ? 'Creating account…' : 'Signing in…') : title}
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </form>
            <p className="mt-5 text-muted">
              {isSignup ? 'Already have an account? ' : 'New to Campus Bites? '}
              <Link className="font-bold text-brand underline" to={isSignup ? '/login' : '/signup'} state={location.state}>
                {isSignup ? 'Sign in' : 'Create an account'}
              </Link>
            </p>
          </>
        )}
      </div>
    </section>
  )
}

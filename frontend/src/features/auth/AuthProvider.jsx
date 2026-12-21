import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { apiRequest } from '../../lib/api.js'

const AuthContext = createContext(null)
const loadingSession = { status: 'loading', user: null }
const anonymousSession = { status: 'anonymous', user: null }
const unavailableSession = { status: 'error', user: null }

export function AuthProvider({ children }) {
  const [session, setSession] = useState(loadingSession)
  const latestRequest = useRef(0)
  const sessionChannel = useRef(null)

  const retrySession = useCallback(async (signal) => {
    const request = ++latestRequest.current
    setSession(loadingSession)

    try {
      const { user } = await apiRequest('/api/auth/session', { signal })
      if (request === latestRequest.current && !signal?.aborted) {
        setSession({ status: 'authenticated', user })
        return user
      }
    } catch (error) {
      if (request === latestRequest.current && !signal?.aborted) {
        setSession(error.status === 401 ? anonymousSession : unavailableSession)
      }
    }

    return null
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void retrySession(controller.signal)
    // Cookies are shared across tabs. Notify peers to fetch the session themselves.
    if (typeof BroadcastChannel !== 'undefined') {
      sessionChannel.current = new BroadcastChannel('campus-bites:session')
      sessionChannel.current.onmessage = () => void retrySession(controller.signal)
    }
    function restored(event) {
      if (event.persisted) void retrySession(controller.signal)
    }
    window.addEventListener('pageshow', restored)
    return () => {
      window.removeEventListener('pageshow', restored)
      sessionChannel.current?.close()
      sessionChannel.current = null
      controller.abort()
    }
  }, [retrySession])

  async function authenticate(path, credentials) {
    const { user } = await apiRequest(path, { method: 'POST', body: credentials })
    latestRequest.current += 1
    setSession({ status: 'authenticated', user })
    sessionChannel.current?.postMessage('changed')
    return user
  }

  function login(credentials) {
    return authenticate('/api/auth/login', credentials)
  }

  function signup(credentials) {
    return authenticate('/api/auth/signup', credentials)
  }

  async function logout() {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' })
    } catch (error) {
      if (error.status !== 401) throw error
    }

    latestRequest.current += 1
    setSession(anonymousSession)
    sessionChannel.current?.postMessage('changed')
  }

  return (
    <AuthContext.Provider value={{ ...session, login, signup, logout, retrySession }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth must be used within AuthProvider')
  return auth
}

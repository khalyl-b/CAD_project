import { useState, type FormEvent } from 'react'
import axios from 'axios'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'

import { getCurrentUser, loginUser } from '../api/authApi'
import { useAuthStore } from '../stores/authStore'

interface LocationState {
  from?: { pathname?: string }
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const accessToken = useAuthStore((state) => state.accessToken)
  const setSession = useAuthStore((state) => state.setSession)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (accessToken) {
    return <Navigate to="/projects" replace />
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const token = await loginUser({ email, password })
      useAuthStore.setState({ accessToken: token.access_token })
      const user = await getCurrentUser()
      setSession(token.access_token, user)

      const state = location.state as LocationState | null
      navigate(state?.from?.pathname ?? '/projects', { replace: true })
    } catch (caughtError) {
      useAuthStore.getState().clearSession()
      if (axios.isAxiosError(caughtError)) {
        setError(caughtError.response?.data?.detail ?? 'Unable to log in. Please try again.')
      } else {
        setError('Unable to log in. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card" aria-labelledby="login-heading">
        <span className="brand-mark brand-mark-large" aria-hidden="true">C</span>
        <p className="eyebrow">Collaborative engineering review</p>
        <h1 id="login-heading">Log in to CollabCAD</h1>
        <p className="muted">Access your engineering model review projects.</p>

        <form onSubmit={handleSubmit} className="auth-form">
          <label>
            Email address
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>

          {error && <div className="form-error" role="alert">{error}</div>}

          <button className="button button-primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <p className="auth-switch">
          No account? <Link to="/register">Create one</Link>
        </p>
      </section>
    </main>
  )
}

import { useState, type FormEvent } from 'react'
import axios from 'axios'
import { Link, Navigate, useNavigate } from 'react-router-dom'

import { getCurrentUser, loginUser, registerUser } from '../api/authApi'
import { useAuthStore } from '../stores/authStore'

export function RegisterPage() {
  const navigate = useNavigate()
  const accessToken = useAuthStore((state) => state.accessToken)
  const setSession = useAuthStore((state) => state.setSession)
  const [displayName, setDisplayName] = useState('')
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
      await registerUser({
        display_name: displayName,
        email,
        password,
      })
      const token = await loginUser({ email, password })
      useAuthStore.setState({ accessToken: token.access_token })
      const user = await getCurrentUser()
      setSession(token.access_token, user)
      navigate('/projects', { replace: true })
    } catch (caughtError) {
      useAuthStore.getState().clearSession()
      if (axios.isAxiosError(caughtError)) {
        const detail = caughtError.response?.data?.detail
        setError(typeof detail === 'string' ? detail : 'Unable to create the account.')
      } else {
        setError('Unable to create the account.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card" aria-labelledby="register-heading">
        <span className="brand-mark brand-mark-large" aria-hidden="true">C</span>
        <p className="eyebrow">Start an engineering review</p>
        <h1 id="register-heading">Create your account</h1>
        <p className="muted">Day 1 provides the secure foundation for CollabCAD.</p>

        <form onSubmit={handleSubmit} className="auth-form">
          <label>
            Display name
            <input
              type="text"
              autoComplete="name"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              minLength={1}
              maxLength={100}
              required
            />
          </label>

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
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              maxLength={128}
              required
            />
            <span className="field-hint">Use at least eight characters.</span>
          </label>

          {error && <div className="form-error" role="alert">{error}</div>}

          <button className="button button-primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="auth-switch">
          Already registered? <Link to="/login">Log in</Link>
        </p>
      </section>
    </main>
  )
}

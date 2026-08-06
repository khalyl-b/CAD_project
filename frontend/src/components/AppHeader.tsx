import { Link, useNavigate } from 'react-router-dom'

import { useAuthStore } from '../stores/authStore'

export function AppHeader() {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const clearSession = useAuthStore((state) => state.clearSession)

  const logout = () => {
    clearSession()
    navigate('/login', { replace: true })
  }

  return (
    <header className="app-header">
      <Link className="brand-link" to="/projects" aria-label="CollabCAD projects">
        <span className="brand-mark" aria-hidden="true">C</span>
        <span className="brand-name">CollabCAD</span>
      </Link>
      <div className="header-actions">
        <span className="user-name">{user?.display_name}</span>
        <button className="button button-secondary" type="button" onClick={logout}>
          Log out
        </button>
      </div>
    </header>
  )
}

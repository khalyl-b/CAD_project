import { useNavigate } from 'react-router-dom'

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
      <div>
        <span className="brand-mark" aria-hidden="true">C</span>
        <span className="brand-name">CollabCAD</span>
      </div>
      <div className="header-actions">
        <span className="user-name">{user?.display_name}</span>
        <button className="button button-secondary" type="button" onClick={logout}>
          Log out
        </button>
      </div>
    </header>
  )
}

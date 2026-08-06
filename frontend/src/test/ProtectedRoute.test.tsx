import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

import { ProtectedRoute } from '../components/ProtectedRoute'
import { useAuthStore } from '../stores/authStore'

function renderRoutes() {
  render(
    <MemoryRouter initialEntries={['/projects']}>
      <Routes>
        <Route path="/login" element={<div>Login page</div>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/projects" element={<div>Protected projects</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession()
  })

  it('redirects an unauthenticated user to login', () => {
    renderRoutes()
    expect(screen.getByText('Login page')).toBeInTheDocument()
  })

  it('renders protected content when a token exists', () => {
    useAuthStore.setState({ accessToken: 'test-token' })
    renderRoutes()
    expect(screen.getByText('Protected projects')).toBeInTheDocument()
  })
})

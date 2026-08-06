import { useAuthStore } from '../stores/authStore'

const user = {
  id: '2a36b973-69d3-49a7-b947-5521c3781009',
  email: 'engineer@example.com',
  display_name: 'Test Engineer',
  created_at: '2026-08-06T00:00:00Z',
}

describe('auth store', () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession()
  })

  it('stores a complete session', () => {
    useAuthStore.getState().setSession('access-token', user)

    expect(useAuthStore.getState().accessToken).toBe('access-token')
    expect(useAuthStore.getState().user).toEqual(user)
  })

  it('clears a session', () => {
    useAuthStore.getState().setSession('access-token', user)
    useAuthStore.getState().clearSession()

    expect(useAuthStore.getState().accessToken).toBeNull()
    expect(useAuthStore.getState().user).toBeNull()
  })
})

import { buildShareUrl } from '../api/sharesApi'

describe('sharing helpers', () => {
  it('builds a full public URL from the returned share path', () => {
    expect(buildShareUrl('/shared/example-token')).toBe(
      `${window.location.origin}/shared/example-token`,
    )
  })
})

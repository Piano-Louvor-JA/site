import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ user: { value: null as unknown } }))
vi.mock('~/composables/useFirebaseAuth', () => ({
  useFirebaseAuth: () => ({ user: state.user }),
}))
import { useGovernanceApi } from '~/composables/useGovernanceApi'

const fetchMock = vi.fn()
const config = vi.fn()
beforeEach(() => {
  state.user.value = { getIdToken: vi.fn(async () => 'governance-token') }
  fetchMock.mockReset().mockResolvedValue({ ok: true })
  config.mockReset().mockReturnValue({ public: { pianoApiBase: 'https://api.test/' } })
  vi.stubGlobal('$fetch', fetchMock)
  vi.stubGlobal('useRuntimeConfig', config)
})

describe('governance transport and authorization', () => {
  it('reads strikes, seats and transparency with the same tenant and bearer', async () => {
    const api = useGovernanceApi()
    await api.getStrikes()
    await api.getOverview()
    await api.getTransparency()
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      'https://api.test/v1/custom/strikes/mine',
      'https://api.test/v1/custom/governance/overview',
      'https://api.test/v1/custom/transparency/monthly',
    ])
    for (const [, opts] of fetchMock.mock.calls) {
      expect(opts).toEqual({
        method: 'GET',
        headers: {
          Authorization: 'Bearer governance-token',
          'X-Tenant': 'piano',
        },
      })
    }
  })

  it.each([null, {}])('rejects an unusable session before fetching: %s', async (user) => {
    state.user.value = user
    await expect(useGovernanceApi().getOverview()).rejects.toThrow(/logado/)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('posts appeals and all role actions without losing their reasons', async () => {
    const api = useGovernanceApi()
    await api.appeal(7, 'Please review this decision')
    expect(fetchMock).toHaveBeenLastCalledWith('https://api.test/v1/custom/strikes/7/appeal', {
      method: 'POST',
      headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ text: 'Please review this decision' }),
    })
    for (const action of ['grant', 'pause', 'revoke', 'renew'] as const) {
      const input = {
        email: 'gm@example.com',
        role: 'gm' as const,
        action,
        reason: 'Reviewed by the administrator',
      }
      await api.changeRole(input)
      expect(fetchMock).toHaveBeenLastCalledWith(
        'https://api.test/v1/custom/governance/roles',
        expect.objectContaining({ method: 'POST', body: JSON.stringify(input) }),
      )
    }
  })

  it('rejects short appeal and role reasons before the network', async () => {
    const api = useGovernanceApi()
    await expect(api.appeal(1, ' short ')).rejects.toMatchObject({ code: 'reason-too-short' })
    await expect(
      api.changeRole({ email: 'gm@example.com', role: 'gm', action: 'grant', reason: 'short' }),
    ).rejects.toMatchObject({ code: 'reason-too-short' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([
    [{ status: 403, data: { error: 'forbidden' } }, 403, 'forbidden'],
    [{ statusCode: 404 }, 404, 'request-failed'],
    [new Error('offline'), 0, 'request-failed'],
  ])('preserves failures rather than returning success', async (failure, status, code) => {
    fetchMock.mockRejectedValueOnce(failure)
    await expect(useGovernanceApi().getOverview()).rejects.toMatchObject({ status, code })
  })

  it.each([
    undefined,
    {},
    { public: {} },
    { public: { pianoApiBase: '' } },
    { public: { pianoApiBase: 7 } },
  ])('uses the production fallback without configured base: %j', async (value) => {
    config.mockReturnValue(value)
    await useGovernanceApi().getStrikes()
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.pianolouvorja.com.br/v1/custom/strikes/mine',
    )
  })

  it('uses the fallback outside Nuxt context', async () => {
    config.mockImplementation(() => {
      throw new Error('no context')
    })
    await useGovernanceApi().getStrikes()
    expect(fetchMock.mock.calls[0][0]).toContain('https://api.pianolouvorja.com.br/')
  })
})

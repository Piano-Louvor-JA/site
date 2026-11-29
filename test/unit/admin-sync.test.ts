import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

describe('usePianoApi sync endpoints', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    vi.resetModules()
    fetchMock.mockReset()
    vi.stubGlobal('$fetch', fetchMock)
    vi.stubGlobal('useRuntimeConfig', () => ({
      public: { pianoApiBase: 'https://api.pianolouvorja.com.br' },
    }))
    vi.stubGlobal('useState', (_k: string, init: () => unknown) => ref(init()))
  })

  it('triggerSync envia POST /v1/custom/admin/sync e getSyncStatus envia GET /v1/custom/admin/sync/status', async () => {
    fetchMock
      .mockResolvedValueOnce({ run_id: 42, status: 'running', started_at: '2026-11-29T10:00:00Z' })
      .mockResolvedValueOnce({
        current: {
          run_id: 42,
          trigger: 'manual',
          status: 'completed',
          phase: null,
          started_by: 'admin@x',
          started_at: '2026-11-29T10:00:00Z',
        },
        history: [],
      })

    const { usePianoApi } = await import('../../app/composables/usePianoApi')
    const api = usePianoApi()

    const started = await api.triggerSync()
    expect(started.run_id).toBe(42)
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'https://api.pianolouvorja.com.br/v1/custom/admin/sync',
      expect.objectContaining({ method: 'POST' }),
    )

    const status = await api.getSyncStatus()
    expect(status.current?.status).toBe('completed')
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.pianolouvorja.com.br/v1/custom/admin/sync/status',
      expect.any(Object),
    )
  })
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// --- Mocks ---

vi.stubGlobal('defineEventHandler', <T>(handler: T) => handler)
vi.stubGlobal('createError', (opts: { statusCode: number; statusMessage?: string }) => {
  const err = new Error(opts.statusMessage ?? 'error') as Error & {
    statusCode: number
    statusMessage?: string
  }
  err.statusCode = opts.statusCode
  err.statusMessage = opts.statusMessage
  return err
})
vi.stubGlobal('setHeader', () => {})
vi.stubGlobal('isError', (e: unknown) => e instanceof Error && 'statusCode' in e)

// requireAuth é auto-importado pelo Nitro no runtime — em teste, injeta o
// mock direto no global que o auto-import resolvia.
const requireAuthMock = vi.fn()
vi.stubGlobal('requireAuth', (...args: unknown[]) => requireAuthMock(...args))

const fetchMock = vi.fn()
vi.stubGlobal('$fetch', { raw: fetchMock })

function makeEvent() {
  return { node: { req: { headers: { authorization: 'Bearer x' } } } }
}

describe('GET /api/admin/infra', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    process.env.INFRA_TOKEN = 'tok-teste'
    requireAuthMock.mockResolvedValue('uid-1')
  })

  afterEach(() => {
    delete process.env.INFRA_TOKEN
    delete process.env.INFRA_URL
  })

  async function callHandler() {
    const mod = await import('~~/server/api/admin/infra.get')
    return mod.default(makeEvent() as never)
  }

  it('autentica antes de qualquer fetch externo', async () => {
    fetchMock.mockResolvedValue({
      status: 200,
      _data: { generated_at: 1 },
    })
    await callHandler()
    expect(requireAuthMock).toHaveBeenCalledTimes(1)
  })

  it('busca a URL pública do endpoint (não o IP Tailscale inalcançável da Hostinger)', async () => {
    fetchMock.mockResolvedValue({ status: 200, _data: { generated_at: 1 } })
    await callHandler()
    const url = String(fetchMock.mock.calls[0][0])
    expect(url).toBe('http://137.131.142.73/piano-infra/infra')
  })

  it.each(['', '   '])('usa o endpoint padrão quando INFRA_URL está vazia (%j)', async (url) => {
    process.env.INFRA_URL = url
    fetchMock.mockResolvedValue({ status: 200, _data: { generated_at: 1 } })
    await callHandler()
    expect(fetchMock.mock.calls[0][0]).toBe('http://137.131.142.73/piano-infra/infra')
  })

  it('permite sobrescrever a URL via INFRA_URL', async () => {
    process.env.INFRA_URL = 'http://internal:3020/infra'
    fetchMock.mockResolvedValue({ status: 200, _data: { generated_at: 1 } })
    await callHandler()
    const url = String(fetchMock.mock.calls[0][0])
    expect(url).toBe('http://internal:3020/infra')
    delete process.env.INFRA_URL
  })

  it('retorna payload da Oracle em sucesso', async () => {
    const payload = {
      generated_at: 1790965195,
      ram: { total: 1, available: 2, used_pct: 77.2 },
      disk: { total: 3, free: 4, used_pct: 96.4 },
      load1: 2.83,
      containers_running: '49',
      services: { grafana: '200' },
    }
    fetchMock.mockResolvedValue({ status: 200, _data: payload })
    const result = await callHandler()
    expect(result).toEqual(payload)
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('piano-infra/infra'),
      expect.objectContaining({
        headers: expect.objectContaining({ 'X-Infra-Token': 'tok-teste' }),
      }),
    )
  })

  it('502 amigável quando INFRA_TOKEN não está configurado', async () => {
    delete process.env.INFRA_TOKEN
    await expect(callHandler()).rejects.toMatchObject({ statusCode: 502 })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('502 amigável quando a Oracle responde não-200', async () => {
    fetchMock.mockResolvedValue({ status: 401, _data: null })
    await expect(callHandler()).rejects.toMatchObject({
      statusCode: 502,
      statusMessage: 'infra inacessível',
    })
  })

  it('502 amigável quando o fetch estoura timeout/rede', async () => {
    fetchMock.mockRejectedValue(new Error('network unreachable'))
    await expect(callHandler()).rejects.toMatchObject({
      statusCode: 502,
      statusMessage: 'infra inacessível',
    })
  })
})

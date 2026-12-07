import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.stubGlobal('defineEventHandler', <T>(handler: T) => handler)

const setHeaderMock = vi.fn()
vi.mock('h3', () => ({
  setHeader: (...args: unknown[]) => setHeaderMock(...args),
}))

const runtimeConfig = vi.fn(() => ({
  public: { driveMediaUrl: '' },
}))
vi.stubGlobal('useRuntimeConfig', () => runtimeConfig())

import {
  buildMediaPackPayload,
  driveFileIdFromUrl,
  toDriveDownloadUrl,
} from '~~/server/utils/media-pack'
import { handleMediaPack } from '~~/server/api/media-pack.get'

function makeEvent() {
  return { node: { res: { setHeader: vi.fn() } } }
}

describe('media-pack utils', () => {
  it('extrai id de links Drive view/open', () => {
    expect(
      driveFileIdFromUrl(
        'https://drive.google.com/file/d/1Kq2Xfh82kGKnAyFIzKjGN4RWN8rlwm8J/view?usp=sharing',
      ),
    ).toBe('1Kq2Xfh82kGKnAyFIzKjGN4RWN8rlwm8J')
    expect(
      driveFileIdFromUrl('https://drive.google.com/open?id=1Kq2Xfh82kGKnAyFIzKjGN4RWN8rlwm8J'),
    ).toBe('1Kq2Xfh82kGKnAyFIzKjGN4RWN8rlwm8J')
  })

  it('converte view → uc?export=download', () => {
    expect(toDriveDownloadUrl('https://drive.google.com/file/d/abc123/view?usp=sharing')).toBe(
      'https://drive.google.com/uc?export=download&id=abc123',
    )
  })

  it('URL não-Drive permanece igual', () => {
    expect(toDriveDownloadUrl('https://cdn.example/pack.tar.gz')).toBe(
      'https://cdn.example/pack.tar.gz',
    )
  })

  it('URL vazia → available false', () => {
    expect(buildMediaPackPayload('')).toEqual({
      available: false,
      url: '',
      downloadUrl: '',
      fileName: 'LouvorJA-PIANO.tar.gz',
    })
  })
})

describe('GET /api/media-pack', () => {
  beforeEach(() => {
    setHeaderMock.mockReset()
    runtimeConfig.mockReturnValue({ public: { driveMediaUrl: '' } })
  })

  it('available false quando env vazia', async () => {
    const result = await handleMediaPack(makeEvent() as never)
    expect(result.available).toBe(false)
    expect(setHeaderMock).toHaveBeenCalledWith(
      expect.anything(),
      'cache-control',
      expect.stringContaining('s-maxage=300'),
    )
  })

  it('monta downloadUrl a partir do Drive', async () => {
    runtimeConfig.mockReturnValue({
      public: {
        driveMediaUrl:
          'https://drive.google.com/file/d/1Kq2Xfh82kGKnAyFIzKjGN4RWN8rlwm8J/view?usp=sharing',
      },
    })
    const result = await handleMediaPack(makeEvent() as never)
    expect(result).toEqual({
      available: true,
      url: 'https://drive.google.com/file/d/1Kq2Xfh82kGKnAyFIzKjGN4RWN8rlwm8J/view?usp=sharing',
      downloadUrl:
        'https://drive.google.com/uc?export=download&id=1Kq2Xfh82kGKnAyFIzKjGN4RWN8rlwm8J',
      fileName: 'LouvorJA-PIANO.tar.gz',
    })
  })
})

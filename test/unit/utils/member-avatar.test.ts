import { describe, expect, it } from 'vitest'
import { memberAvatarUrl } from '~/utils/member-avatar'

describe('URL de avatar público', () => {
  it('resolve o caminho retornado pela API na origem correta', () => {
    expect(memberAvatarUrl('/custom/7/membros/avatar.webp', 'https://api.example/')).toBe(
      'https://api.example/file/custom/7/membros/avatar.webp',
    )
  })
  it('preserva HTTPS externo e rejeita caminhos arbitrários', () => {
    expect(memberAvatarUrl('https://github.com/member.png', 'https://api.example')).toBe(
      'https://github.com/member.png',
    )
    expect(memberAvatarUrl('/custom/7/membros/../../secret.png', 'https://api.example')).toBe('')
    expect(memberAvatarUrl('data:text/html,hello', 'https://api.example')).toBe('')
  })
})

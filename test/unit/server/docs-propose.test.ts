import { beforeEach, describe, expect, it, vi } from 'vitest'

const { calls, mockOctokit } = vi.hoisted(() => {
  const calls = {
    getRef: vi.fn(),
    createRef: vi.fn(),
    createOrUpdateFileContents: vi.fn(),
    create: vi.fn(),
    getContent: vi.fn(),
  }
  const mockOctokit = vi.fn(function MockOctokit() {
    return {
      rest: {
        git: { getRef: calls.getRef, createRef: calls.createRef },
        repos: {
          createOrUpdateFileContents: calls.createOrUpdateFileContents,
          getContent: calls.getContent,
        },
        pulls: { create: calls.create },
      },
    }
  })
  return { calls, mockOctokit }
})

vi.mock('@octokit/rest', () => ({ Octokit: mockOctokit }))

import {
  DocsGithubUnavailable,
  createDocsPullRequest,
  getGuideMarkdown,
} from '~~/server/utils/docs-propose'

const UTF8_DOC =
  '---\ntitle: Primeiro culto\n---\n\nAcentuação: ção, coração, hino nº 5 — é Á É Í Ú\n'

describe('getGuideMarkdown', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    process.env.GITHUB_DOCS_TOKEN = 'test-token'
    calls.getContent.mockResolvedValue({
      data: { content: Buffer.from(UTF8_DOC, 'utf-8').toString('base64') },
    })
  })

  it('decodes base64 content as UTF-8 (acentos PT-BR preservados)', async () => {
    const markdown = await getGuideMarkdown('getting-started')
    expect(markdown).toContain('Acentuação: ção, coração, hino nº 5 — é Á É Í Ú')
  })
})

describe('createDocsPullRequest', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    process.env.GITHUB_DOCS_TOKEN = 'test-token'
    calls.getRef.mockResolvedValue({ data: { object: { sha: 'base-sha' } } })
    calls.getContent.mockResolvedValue({
      data: {
        content: btoa(
          '---\ntitle: Antigo\nnav_order: 9\nreviewed_at: 2026-11-15\n---\n\ncorpo antigo',
        ),
      },
    })
    calls.createRef.mockResolvedValue({})
    calls.createOrUpdateFileContents.mockResolvedValue({})
    calls.create.mockResolvedValue({
      data: { number: 42, html_url: 'https://github.com/Piano-Louvor-JA/site/pull/42' },
    })
  })

  it('creates branch, files and review PR from staging', async () => {
    const result = await createDocsPullRequest({
      slug: 'manual',
      title: 'Manual atualizado',
      markdown: '# Manual',
      author: 'Ana',
      images: [{ name: 'tela.png', type: 'image/png', data: 'YWJj', size: 3 }],
      now: new Date('2026-11-20T12:00:00Z'),
    })

    expect(result).toEqual({
      prNumber: 42,
      prUrl: 'https://github.com/Piano-Louvor-JA/site/pull/42',
      branch: 'docs/edit-manual-20261120120000',
    })
    expect(calls.getRef).toHaveBeenCalledWith({
      owner: 'Piano-Louvor-JA',
      repo: 'site',
      ref: 'heads/staging',
    })
    expect(calls.createRef).toHaveBeenCalledWith(
      expect.objectContaining({
        ref: 'refs/heads/docs/edit-manual-20261120120000',
        sha: 'base-sha',
      }),
    )
    expect(calls.createOrUpdateFileContents).toHaveBeenCalledWith(
      expect.objectContaining({
        path: 'public/uploads/docs/20261120120000-1.png',
        branch: 'docs/edit-manual-20261120120000',
      }),
    )
    expect(calls.createOrUpdateFileContents).toHaveBeenCalledWith(
      expect.objectContaining({
        path: 'content/docs/pt-BR/manual.md',
        branch: 'docs/edit-manual-20261120120000',
      }),
    )
    const docCommit = calls.createOrUpdateFileContents.mock.calls.find(
      (args) => args[0].path === 'content/docs/pt-BR/manual.md',
    )!
    const committed = atob(docCommit[0].content)
    expect(committed).toContain('nav_order: 9')
    expect(committed).toContain('title: Manual atualizado')
    expect(committed).toContain('reviewed_at: pendente')
    expect(committed).not.toContain('corpo antigo')
    expect(calls.create).toHaveBeenCalledWith(
      expect.objectContaining({
        base: 'staging',
        head: 'docs/edit-manual-20261120120000',
        body: expect.stringContaining('Ana'),
      }),
    )
  })

  it('preserva frontmatter com acentos (UTF-8) ao remontar o guia', async () => {
    calls.getContent.mockResolvedValue({
      data: {
        content: Buffer.from(
          '---\ntitle: Primeiro culto\ndescrição: Como preparar a liturgia\n---\n\ncorpo',
          'utf-8',
        ).toString('base64'),
      },
    })
    await createDocsPullRequest({
      slug: 'manual',
      title: 'Primeiro culto',
      markdown: '# corpo novo',
      author: 'Ana',
      images: [],
      now: new Date('2026-11-20T12:00:00Z'),
    })
    const docCommit = calls.createOrUpdateFileContents.mock.calls.find(
      (args) => args[0].path === 'content/docs/pt-BR/manual.md',
    )!
    const committed = Buffer.from(docCommit[0].content, 'base64').toString('utf-8')
    expect(committed).toContain('descrição: Como preparar a liturgia')
  })

  it('slug aninhado: branch sanitizada e path com barra (SPEC v1.4 AC5)', async () => {
    await createDocsPullRequest({
      slug: 'install/windows',
      title: 'Instalação Windows',
      markdown: '# Windows',
      author: 'Ana',
      images: [],
      now: new Date('2026-12-10T12:00:00Z'),
    })
    expect(calls.createRef).toHaveBeenCalledWith(
      expect.objectContaining({
        ref: 'refs/heads/docs/edit-install-windows-20261210120000',
        sha: 'base-sha',
      }),
    )
    const docCommit = calls.createOrUpdateFileContents.mock.calls.find(
      (args) => args[0].path === 'content/docs/pt-BR/install/windows.md',
    )!
    expect(docCommit[0].branch).toBe('docs/edit-install-windows-20261210120000')
  })

  it('fails gracefully when token is absent', async () => {
    delete process.env.GITHUB_DOCS_TOKEN
    delete process.env.GITHUB_TOKEN
    await expect(
      createDocsPullRequest({
        slug: 'manual',
        title: 'Manual',
        markdown: '#',
        author: 'Ana',
        images: [],
        now: new Date(),
      }),
    ).rejects.toBeInstanceOf(DocsGithubUnavailable)
  })
})

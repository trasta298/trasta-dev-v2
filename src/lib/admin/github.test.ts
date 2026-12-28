import { describe, expect, it } from 'vitest'
import { ConflictError, createGitHub } from './github'

type Call = { method: string; path: string; body: any; headers: Record<string, string> }

function fakeGitHub(overrides: Record<string, () => Response> = {}) {
  const calls: Call[] = []
  const routes: Record<string, () => Response> = {
    'GET /git/ref/heads/main': () => Response.json({ object: { sha: 'head' } }),
    'GET /contents/post.mdx?ref=head': () =>
      Response.json({ content: Buffer.from('こんにちは').toString('base64'), sha: 'file-1' }),
    'GET /git/commits/head': () => Response.json({ tree: { sha: 'tree-0' } }),
    'POST /git/blobs': () => Response.json({ sha: 'blob' }),
    'POST /git/trees': () => Response.json({ sha: 'tree-1' }),
    'POST /git/commits': () => Response.json({ sha: 'commit-1' }),
    'PATCH /git/refs/heads/main': () => Response.json({}),
    ...overrides,
  }
  const fetcher = (async (url: string, init: RequestInit) => {
    const path = url.replace('https://api.github.com/repos/trasta298/trasta-dev-v2', '')
    calls.push({
      method: init.method!,
      path,
      body: init.body ? JSON.parse(init.body as string) : null,
      headers: init.headers as Record<string, string>,
    })
    return routes[`${init.method} ${path}`]?.() ?? new Response('', { status: 404 })
  }) as unknown as typeof fetch
  return { calls, github: createGitHub('token', fetcher) }
}

const files = [
  { path: 'post.mdx', content: '本文', encoding: 'utf-8' as const },
  { path: 'a.webp', content: 'AAAA', encoding: 'base64' as const },
]

describe('createGitHub', () => {
  it('日本語のファイルを読む', async () => {
    const { github } = fakeGitHub()
    expect(await github.readFile('post.mdx', 'head')).toEqual({ content: 'こんにちは', sha: 'file-1' })
    expect(await github.readFile('none.mdx', 'head')).toBeNull()
  })

  it('記事と写真を 1 コミットにまとめ、force せずに積む', async () => {
    const { github, calls } = fakeGitHub()
    expect(await github.commit('msg', files, { path: 'post.mdx', sha: 'file-1' })).toBe('blob')
    expect(calls.filter((c) => c.path === '/git/commits')).toHaveLength(1)
    expect(calls.find((c) => c.path === '/git/trees')!.body).toEqual({
      base_tree: 'tree-0',
      tree: files.map(({ path }) => ({ path, mode: '100644', type: 'blob', sha: 'blob' })),
    })
    expect(calls.find((c) => c.path === '/git/commits')!.body.parents).toEqual(['head'])
    expect(calls.at(-1)).toMatchObject({ method: 'PATCH', body: { sha: 'commit-1', force: false } })
    expect(calls[0].headers.authorization).toBe('Bearer token')
  })

  it('編集中に記事が変わっていたら何も書き込まない', async () => {
    const { github, calls } = fakeGitHub()
    await expect(
      github.commit('msg', files, { path: 'post.mdx', sha: 'old' }),
    ).rejects.toBeInstanceOf(ConflictError)
    expect(calls.every((c) => c.method === 'GET')).toBe(true)
  })

  it('新規のつもりの記事がすでにあれば上書きしない', async () => {
    const { github } = fakeGitHub()
    await expect(
      github.commit('msg', files, { path: 'post.mdx', sha: null }),
    ).rejects.toBeInstanceOf(ConflictError)
  })

  it('書き込みの途中で main が進んだら競合にする', async () => {
    const { github } = fakeGitHub({
      'PATCH /git/refs/heads/main': () => new Response('', { status: 422 }),
    })
    await expect(
      github.commit('msg', files, { path: 'post.mdx', sha: 'file-1' }),
    ).rejects.toBeInstanceOf(ConflictError)
  })
})

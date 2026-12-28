import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ConflictError, type GitHub } from './github'
import { handleAdminApi, handleDoodlesRequest, isAdminApi, isAdminRequest } from './handler'

const ORIGIN = 'https://trasta.dev'

function fakeKv() {
  const store = new Map<string, { value: any; metadata?: any }>()
  const kv = {
    get: async (key: string, type?: string) => {
      const value = store.get(key)?.value ?? null
      return value !== null && type === 'json' ? JSON.parse(value) : value
    },
    put: async (key: string, value: any, options?: { metadata?: any }) => {
      store.set(key, { value, metadata: options?.metadata })
    },
    delete: async (key: string) => void store.delete(key),
    list: async ({ prefix }: { prefix: string }) => ({
      keys: [...store]
        .filter(([name]) => name.startsWith(prefix))
        .map(([name, { metadata }]) => ({ name, metadata })),
    }),
  }
  return { store, kv: kv as unknown as KVNamespace }
}

let kv: ReturnType<typeof fakeKv>
let github: { [K in keyof GitHub]: ReturnType<typeof vi.fn> }

beforeEach(() => {
  kv = fakeKv()
  github = { readFile: vi.fn(async () => null), commit: vi.fn(async () => 'new') }
})

function call(method: string, path: string, body?: unknown, origin: string | null = ORIGIN) {
  return handleAdminApi(
    new Request(`${ORIGIN}/admin/api/${path}`, {
      method,
      headers: origin ? { origin } : {},
      body: body instanceof Uint8Array ? new Blob([body as Uint8Array<ArrayBuffer>]) : body === undefined ? undefined : JSON.stringify(body),
    }),
    { kv: kv.kv, github: github as unknown as GitHub },
  )
}

const post = { source: '---\ntitle: "題"\n---\n', sha: null, title: '題' }

describe('保護する範囲', () => {
  it('/admin 以下をすべて含み、似た名前は含まない', () => {
    expect(isAdminRequest('/admin')).toBe(true)
    expect(isAdminRequest('/admin/api/posts')).toBe(true)
    expect(isAdminRequest('/administrator')).toBe(false)
    expect(isAdminApi('/admin/20260101')).toBe(false)
  })
})

describe('handleAdminApi', () => {
  it('別サイトからの書き込みを断る', async () => {
    expect((await call('PUT', 'drafts/a', post, 'https://evil.test')).status).toBe(403)
    expect((await call('POST', 'posts/a', post, null)).status).toBe(403)
    expect(kv.store.size).toBe(0)
    expect(github.commit).not.toHaveBeenCalled()
  })

  it('記事や画像の置き場所の外を指す名前を断る', async () => {
    for (const slug of ['..%2Fx', 'A', 'a.b', '-a']) {
      expect((await call('POST', `posts/${slug}`, post)).status).toBe(400)
    }
    expect((await call('PUT', 'uploads/a.svg', new Uint8Array([1]))).status).toBe(400)
    expect((await call('PUT', 'uploads/a/b.webp', new Uint8Array([1]))).status).toBe(404)
    expect(github.commit).not.toHaveBeenCalled()
  })

  it('下書きを保存し、一覧と記事に出し、捨てられる', async () => {
    expect((await call('PUT', 'drafts/20990101', post)).status).toBe(204)
    const list = (await (await call('GET', 'posts')).json()) as any[]
    expect(list[0]).toEqual({ slug: '20990101', title: '題', hasDraft: true, published: false })
    expect(list.length).toBeGreaterThan(1)
    expect(await (await call('GET', 'posts/20990101')).json()).toEqual({
      source: null,
      sha: null,
      draft: { source: post.source, sha: null },
    })
    await call('DELETE', 'drafts/20990101')
    expect(kv.store.size).toBe(0)
  })

  it('形の違う本文を断る', async () => {
    expect((await call('PUT', 'drafts/a', { ...post, source: 1 })).status).toBe(400)
    expect((await call('PUT', 'drafts/a', { source: '', title: '' })).status).toBe(400)
  })

  it('公開すると、使っている写真だけを一緒にコミットして下書きを消す', async () => {
    await call('PUT', 'uploads/a-1.webp', new Uint8Array([1, 2, 3]))
    await call('PUT', 'uploads/unused.webp', new Uint8Array([4]))
    const source = '<Photo src="/images/blog/a-1.webp" alt="" />\n\n![](/images/blog/old.webp)\n'
    await call('PUT', 'drafts/a', { ...post, source })
    expect(await (await call('POST', 'posts/a', { ...post, source, sha: 's' })).json()).toEqual({ sha: 'new' })
    expect(github.commit).toHaveBeenCalledWith(
      expect.stringContaining('題'),
      [
        { path: 'src/content/blog/a.mdx', content: source, encoding: 'utf-8' },
        { path: 'public/images/blog/a-1.webp', content: 'AQID', encoding: 'base64' },
      ],
      { path: 'src/content/blog/a.mdx', sha: 's' },
    )
    expect(kv.store.has('draft:a')).toBe(false)
    expect(kv.store.has('upload:a-1.webp')).toBe(true)
  })

  it('競合したら 409 を返し、下書きを残す', async () => {
    github.commit.mockRejectedValue(new ConflictError())
    await call('PUT', 'drafts/a', post)
    expect((await call('POST', 'posts/a', post)).status).toBe(409)
    expect(kv.store.has('draft:a')).toBe(true)
  })

  it('みんなに見せる絵は、壊れたものが混ざっていたら保存しない', async () => {
    const doodle = { id: 'a', strokes: [{ pen: 0, p: [0, 0, 5, 5, 9, 0] }] }
    expect((await call('PUT', 'doodles', [doodle, { id: 1 }])).status).toBe(400)
    expect((await call('PUT', 'doodles', { a: 1 })).status).toBe(400)
    expect((await call('PUT', 'doodles', [doodle])).status).toBe(204)
    expect(await (await handleDoodlesRequest(kv.kv)).json()).toHaveLength(1)
  })
})

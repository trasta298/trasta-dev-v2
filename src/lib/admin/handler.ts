import { getAllPosts } from '../content/blog'
import { parseDoodles } from '../stickers/doodle'
import { ConflictError, type GitHub, type RepoFile } from './github'
import type { AdminPost, AdminPostSummary, Draft } from './types'

const API = '/admin/api'
const SLUG = /^[a-z0-9][a-z0-9-]{0,80}$/
const IMAGE = /^[a-z0-9][a-z0-9-]{0,100}\.(webp|gif)$/
const MAX_SOURCE = 500_000
const MAX_IMAGE = 10_000_000
const MAX_SHARED_DOODLES = 40
/** 公開後も、デプロイが終わるまで編集画面で写真を見られるように残しておく時間 */
const PUBLISHED_UPLOAD_TTL = 60 * 60 * 24

const DOODLES_KEY = 'doodles'
const draftKey = (slug: string) => `draft:${slug}`
const uploadKey = (name: string) => `upload:${name}`
const postPath = (slug: string) => `src/content/blog/${slug}.mdx`

type Deps = { kv: KVNamespace; github: GitHub }

export function isAdminRequest(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/')
}

export function isAdminApi(pathname: string): boolean {
  return pathname.startsWith(`${API}/`)
}

const fail = (status: number, error: string) => Response.json({ error }, { status })

/** 呼び出し元 (server.ts) で Access の確認を済ませてから渡すこと */
export async function handleAdminApi(request: Request, deps: Deps): Promise<Response> {
  const url = new URL(request.url)
  if (request.method !== 'GET' && request.headers.get('origin') !== url.origin) {
    return fail(403, 'cross-origin request')
  }

  const [kind, name, ...rest] = url.pathname.slice(API.length + 1).split('/')
  const route = `${request.method} ${kind}`
  if (rest.length > 0) return fail(404, 'not found')

  try {
    if (name === undefined) {
      if (route === 'GET posts') return Response.json(await listPosts(deps))
      if (route === 'PUT doodles') return await saveDoodles(request, deps)
      return fail(404, 'not found')
    }
    if (kind === 'uploads') {
      if (!IMAGE.test(name)) return fail(400, 'invalid image name')
      if (request.method === 'GET') return await readUpload(name, deps)
      if (request.method === 'PUT') return await saveUpload(name, request, deps)
      return fail(405, 'method not allowed')
    }
    if (!SLUG.test(name)) return fail(400, 'invalid slug')
    if (route === 'GET posts') return Response.json(await readPost(name, deps))
    if (route === 'POST posts') return await publish(name, request, deps)
    if (route === 'PUT drafts') return await saveDraft(name, request, deps)
    if (route === 'DELETE drafts') {
      await deps.kv.delete(draftKey(name))
      return new Response(null, { status: 204 })
    }
    return fail(404, 'not found')
  } catch (error) {
    if (error instanceof ConflictError) return fail(409, 'conflict')
    console.error(error)
    return fail(502, 'upstream error')
  }
}

export async function handleDoodlesRequest(kv: KVNamespace): Promise<Response> {
  const doodles = parseDoodles(await kv.get(DOODLES_KEY, 'json'))
  return Response.json(doodles, { headers: { 'cache-control': 'public, max-age=60' } })
}

async function listPosts({ kv }: Deps): Promise<AdminPostSummary[]> {
  const { keys } = await kv.list<{ title: string }>({ prefix: draftKey('') })
  const drafts = new Map(keys.map((k) => [k.name.slice(draftKey('').length), k.metadata?.title]))
  const published = getAllPosts('ja')
    .filter((p) => !p.frontmatter.externalUrl)
    .map((p) => ({
      slug: p.slug,
      title: drafts.get(p.slug) ?? p.frontmatter.title,
      hasDraft: drafts.has(p.slug),
      published: true,
    }))
  const slugs = new Set(published.map((p) => p.slug))
  const unpublished = [...drafts]
    .filter(([slug]) => !slugs.has(slug))
    .map(([slug, title]) => ({ slug, title: title ?? '', hasDraft: true, published: false }))
    .sort((a, b) => b.slug.localeCompare(a.slug))
  return [...unpublished, ...published]
}

async function readPost(slug: string, { kv, github }: Deps): Promise<AdminPost> {
  const [file, draft] = await Promise.all([
    github.readFile(postPath(slug)),
    kv.get<Draft>(draftKey(slug), 'json'),
  ])
  return { source: file?.content ?? null, sha: file?.sha ?? null, draft }
}

type PostBody = { source: string; sha: string | null; title: string }

async function readPostBody(request: Request): Promise<PostBody | null> {
  const body = (await request.json().catch(() => null)) as Partial<PostBody> | null
  if (
    !body ||
    typeof body.source !== 'string' ||
    body.source.length > MAX_SOURCE ||
    typeof body.title !== 'string' ||
    (body.sha !== null && typeof body.sha !== 'string')
  ) {
    return null
  }
  return { source: body.source, sha: body.sha, title: body.title.slice(0, 200) }
}

async function saveDraft(slug: string, request: Request, { kv }: Deps): Promise<Response> {
  const body = await readPostBody(request)
  if (!body) return fail(400, 'invalid body')
  const draft: Draft = { source: body.source, sha: body.sha }
  await kv.put(draftKey(slug), JSON.stringify(draft), { metadata: { title: body.title } })
  return new Response(null, { status: 204 })
}

async function publish(slug: string, request: Request, { kv, github }: Deps): Promise<Response> {
  const body = await readPostBody(request)
  if (!body) return fail(400, 'invalid body')

  const names = new Set(
    [...body.source.matchAll(/\/images\/blog\/([^"')\s]+)/g)]
      .map((m) => m[1])
      .filter((name) => IMAGE.test(name)),
  )
  const uploads = (
    await Promise.all(
      [...names].map(async (name) => ({
        name,
        data: await kv.get(uploadKey(name), 'arrayBuffer'),
      })),
    )
  ).filter((u): u is { name: string; data: ArrayBuffer } => u.data !== null)

  const files: RepoFile[] = [
    { path: postPath(slug), content: body.source, encoding: 'utf-8' },
    ...uploads.map(({ name, data }) => ({
      path: `public/images/blog/${name}`,
      content: Buffer.from(data).toString('base64'),
      encoding: 'base64' as const,
    })),
  ]
  const sha = await github.commit(`📝 blog(${slug}): ${body.title}`, files, {
    path: postPath(slug),
    sha: body.sha,
  })

  await Promise.all([
    kv.delete(draftKey(slug)),
    ...uploads.map(({ name, data }) =>
      kv.put(uploadKey(name), data, { expirationTtl: PUBLISHED_UPLOAD_TTL }),
    ),
  ])
  return Response.json({ sha })
}

async function readUpload(name: string, { kv }: Deps): Promise<Response> {
  const data = await kv.get(uploadKey(name), 'arrayBuffer')
  if (!data) return fail(404, 'not found')
  return new Response(data, {
    headers: {
      'content-type': name.endsWith('.gif') ? 'image/gif' : 'image/webp',
      'x-content-type-options': 'nosniff',
    },
  })
}

async function saveUpload(name: string, request: Request, { kv }: Deps): Promise<Response> {
  const data = await request.arrayBuffer()
  if (data.byteLength === 0 || data.byteLength > MAX_IMAGE) return fail(413, 'invalid image size')
  await kv.put(uploadKey(name), data)
  return new Response(null, { status: 204 })
}

async function saveDoodles(request: Request, { kv }: Deps): Promise<Response> {
  const body: unknown = await request.json().catch(() => null)
  const doodles = parseDoodles(body)
  if (!Array.isArray(body) || doodles.length !== body.length) return fail(400, 'invalid doodles')
  await kv.put(DOODLES_KEY, JSON.stringify(doodles.slice(-MAX_SHARED_DOODLES)))
  return new Response(null, { status: 204 })
}

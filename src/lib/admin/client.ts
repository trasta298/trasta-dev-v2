import type { AdminPost, AdminPostSummary, Draft } from './types'

export class AdminError extends Error {
  constructor(readonly status: number) {
    super(`admin api: ${status}`)
  }
}

/** Access の期限が切れると別ドメインへ転送されて fetch 自体が失敗するので、0 として扱う */
async function call(path: string, init?: RequestInit): Promise<Response> {
  let res: Response
  try {
    res = await fetch(`/admin/api/${path}`, init)
  } catch {
    throw new AdminError(0)
  }
  if (!res.ok) throw new AdminError(res.status)
  return res
}

const send = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

export async function fetchPosts(): Promise<AdminPostSummary[]> {
  return (await call('posts')).json()
}

export async function fetchPost(slug: string): Promise<AdminPost> {
  return (await call(`posts/${slug}`)).json()
}

export async function saveDraft(slug: string, draft: Draft, title: string): Promise<void> {
  await call(`drafts/${slug}`, send('PUT', { ...draft, title }))
}

export async function discardDraft(slug: string): Promise<void> {
  await call(`drafts/${slug}`, { method: 'DELETE' })
}

/** 続けて編集するときの基準になる、公開した版の sha を返す */
export async function publishPost(
  slug: string,
  draft: Draft,
  title: string,
): Promise<string | null> {
  const res = await call(`posts/${slug}`, send('POST', { ...draft, title }))
  return ((await res.json()) as { sha: string | null }).sha
}

const MAX_EDGE = 1800

async function toWebp(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.86))
  // WebP で書き出せないブラウザは PNG を返す
  if (blob?.type !== 'image/webp') throw new Error('webp encoding is not supported')
  return blob
}

/** 記事から参照するパスを返す。公開するまで実体は下書き側にある */
export async function uploadImage(slug: string, file: File): Promise<string> {
  const animated = file.type === 'image/gif'
  const body = animated ? file : await toWebp(file)
  const id = crypto.randomUUID().slice(0, 8)
  const name = `${slug}-${id}.${animated ? 'gif' : 'webp'}`
  await call(`uploads/${name}`, { method: 'PUT', body })
  return `/images/blog/${name}`
}

export function draftImageUrl(src: string): string | null {
  const name = /^\/images\/blog\/([^/]+)$/.exec(src)?.[1]
  return name ? `/admin/api/uploads/${name}` : null
}

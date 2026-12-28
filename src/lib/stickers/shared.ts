import { parseDoodles, type Doodle } from './doodle'

/** 管理者が「みんなに見せる」にしたシール。取れなくてもページは成立するので空にする */
export async function fetchSharedDoodles(): Promise<Doodle[]> {
  try {
    const res = await fetch('/api/doodles')
    return res.ok ? parseDoodles(await res.json()) : []
  } catch {
    return []
  }
}

export async function saveSharedDoodles(doodles: ReadonlyArray<Doodle>): Promise<void> {
  const res = await fetch('/admin/api/doodles', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(doodles),
  })
  if (!res.ok) throw new Error(`failed to save doodles: ${res.status}`)
}

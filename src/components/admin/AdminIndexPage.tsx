import { Link } from '@tanstack/react-router'
import { useEffect } from 'react'
import { markAdminDevice } from '../../lib/admin/device'
import type { AdminPostSummary } from '../../lib/admin/types'
import './admin.css'

/** 記事の URL は書き始めた日付。同じ日に 2 本目を書くときだけ番号を足す */
function newSlug(posts: ReadonlyArray<AdminPostSummary>): string {
  const now = new Date()
  const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((n) => String(n).padStart(2, '0'))
    .join('')
  const taken = new Set(posts.map((p) => p.slug))
  let slug = date
  for (let i = 2; taken.has(slug); i++) slug = `${date}-${i}`
  return slug
}

export function AdminIndexPage({ posts }: { posts: ReadonlyArray<AdminPostSummary> }) {
  useEffect(markAdminDevice, [])

  return (
    <div className="page-wrap admin-index">
      <h1 className="page-title">記事</h1>
      <Link to="/admin/$slug" params={{ slug: newSlug(posts) }} className="scribble scribble--strong">
        ＋ 新しい記事を書く
      </Link>
      <ul className="admin-list">
        {posts.map((post) => (
          <li key={post.slug}>
            <Link to="/admin/$slug" params={{ slug: post.slug }} className="admin-list__post">
              <span>{post.title || '無題'}</span>
              {post.hasDraft ? <em>{post.published ? '公開中・下書きあり' : '下書き'}</em> : null}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

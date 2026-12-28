import { createFileRoute } from '@tanstack/react-router'
import { AdminError } from '../../components/admin/AdminError'
import { AdminIndexPage } from '../../components/admin/AdminIndexPage'
import { fetchPosts } from '../../lib/admin/client'

export const Route = createFileRoute('/admin/')({
  ssr: false,
  staleTime: 0,
  head: () => ({ meta: [{ title: '記事の管理' }, { name: 'robots', content: 'noindex' }] }),
  loader: () => fetchPosts(),
  errorComponent: AdminError,
  component: () => <AdminIndexPage posts={Route.useLoaderData()} />,
})

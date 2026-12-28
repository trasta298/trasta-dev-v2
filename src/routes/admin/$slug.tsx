import { createFileRoute } from '@tanstack/react-router'
import { AdminError } from '../../components/admin/AdminError'
import { EditorPage } from '../../components/admin/EditorPage'
import { fetchPost } from '../../lib/admin/client'
import '../blog/blog-post.css'

export const Route = createFileRoute('/admin/$slug')({
  ssr: false,
  staleTime: 0,
  head: () => ({ meta: [{ title: '記事の編集' }, { name: 'robots', content: 'noindex' }] }),
  loader: ({ params }) => fetchPost(params.slug),
  errorComponent: AdminError,
  component: EditorRoute,
})

function EditorRoute() {
  const post = Route.useLoaderData()
  const { slug } = Route.useParams()
  return <EditorPage key={slug} slug={slug} post={post} />
}

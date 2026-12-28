import { createFileRoute } from '@tanstack/react-router'
import { BlogIndexPage } from '../../../components/pages/BlogIndexPage'
import { getAllPosts } from '../../../lib/content/blog'
import { buildHead } from '../../../lib/seo/meta'
import '../../blog/blog-index.css'

const LOCALE = 'en' as const

export const Route = createFileRoute('/en/blog/')({
  head: () => {
    const { meta, links } = buildHead({
      title: 'blog',
      description: "all blog posts by trasta.",
      url: '/en/blog',
      locale: LOCALE,
    })
    return { meta, links }
  },
  component: BlogIndexEnRoute,
  loader: () => ({
    posts: getAllPosts(LOCALE).map((p) => ({
      slug: p.slug,
      frontmatter: p.frontmatter,
    })),
  }),
})

function BlogIndexEnRoute() {
  const { posts } = Route.useLoaderData()
  return <BlogIndexPage locale={LOCALE} posts={posts} />
}

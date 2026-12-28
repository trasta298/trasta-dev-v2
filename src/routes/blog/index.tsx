import { createFileRoute } from '@tanstack/react-router'
import { BlogIndexPage } from '../../components/pages/BlogIndexPage'
import { getAllPosts } from '../../lib/content/blog'
import { buildHead } from '../../lib/seo/meta'
import './blog-index.css'

const LOCALE = 'ja' as const

export const Route = createFileRoute('/blog/')({
  head: () => {
    const { meta, links } = buildHead({
      title: 'blog',
      description: 'trasta のブログ記事一覧。',
      url: '/blog',
      locale: LOCALE,
    })
    return { meta, links }
  },
  component: BlogIndexRoute,
  loader: () => ({
    posts: getAllPosts(LOCALE).map((p) => ({
      slug: p.slug,
      frontmatter: p.frontmatter,
    })),
  }),
})

function BlogIndexRoute() {
  const { posts } = Route.useLoaderData()
  return <BlogIndexPage locale={LOCALE} posts={posts} />
}

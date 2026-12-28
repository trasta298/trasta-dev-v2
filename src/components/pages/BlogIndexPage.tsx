import type { Locale } from '../../lib/i18n/locale'
import { getDict } from '../../lib/i18n/dict'
import type { BlogFrontmatter } from '../../lib/content/types'
import { PostLink } from '../article/PostLink'
import { Sticker } from '../stickers/Sticker'

export type BlogIndexPageProps = {
  locale: Locale
  posts: ReadonlyArray<{ slug: string; frontmatter: BlogFrontmatter }>
}

export function BlogIndexPage({ locale, posts }: BlogIndexPageProps) {
  return (
    <div className="page-wrap blog-index">
      <h1 className="page-title">{getDict(locale).blog.title}</h1>
      <ul className="blog-list">
        {posts.map((post) => (
          <li key={post.slug}>
            <PostLink post={post} locale={locale} className="blog-list__post">
              <i className="blog-list__sticker">
                <Sticker name={post.frontmatter.sticker ?? 'tiger'} width={74} />
              </i>
            </PostLink>
          </li>
        ))}
      </ul>
    </div>
  )
}

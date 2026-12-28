import { Link } from '@tanstack/react-router'
import { Article } from '../article/Article'
import { EditLink } from '../article/EditLink'
import { PostEnd } from '../article/PostEnd'
import { ShareButtons } from '../article/ShareButtons'
import { Toc } from '../article/Toc'
import { Callout } from '../embeds/Callout'
import type { Locale } from '../../lib/i18n/locale'
import { localizePath } from '../../lib/i18n/locale'
import { getDict } from '../../lib/i18n/dict'
import { formatDate } from '../../lib/i18n/date'
import { getPostBySlug } from '../../lib/content/blog'
import type { BlogFrontmatter } from '../../lib/content/types'
import type { TocItem } from '../../lib/toc/remark-toc'

export type BlogPostPageProps = {
  locale: Locale
  slug: string
  frontmatter: BlogFrontmatter
  readingMinutes: number
  toc: ReadonlyArray<TocItem>
}

export function BlogPostPage({
  locale,
  slug,
  frontmatter,
  readingMinutes,
  toc,
}: BlogPostPageProps) {
  const dict = getDict(locale)
  const post = getPostBySlug(slug, locale)
  if (!post) return null
  const Component = post.Component

  return (
    <article className="post-page plain-paper page-wrap">
      <header className="post-page__head">
        <h1 className="post-page__title">{frontmatter.title}</h1>
        <p className="post-page__meta">
          <time dateTime={frontmatter.publishedAt}>
            {formatDate(frontmatter.publishedAt, locale)}
          </time>
          {frontmatter.updatedAt ? (
            <span>{dict.blog.updated(formatDate(frontmatter.updatedAt, locale))}</span>
          ) : null}
          <span>{dict.blog.minutes(readingMinutes)}</span>
        </p>
      </header>

      <div className="post-page__layout">
        <aside className="post-page__toc">
          <Toc items={toc} label={dict.toc.label} />
        </aside>
        <div className="post-page__content">
          <Article>
            {locale === 'en' ? (
              <Callout type="note" title={dict.blog.translatedNoticeLabel}>
                <p>
                  {dict.blog.translatedNoticeBody}{' '}
                  <Link to="/blog/$slug" params={{ slug }}>
                    {dict.blog.translatedNoticeOriginal}
                  </Link>
                </p>
              </Callout>
            ) : null}
            <Component />
          </Article>
          <div className="post-page__foot">
            <PostEnd key={slug} locale={locale} sticker={frontmatter.sticker} />
            <div className="post-page__actions">
              <ShareButtons
                title={frontmatter.title}
                path={localizePath(`/blog/${slug}`, locale)}
                dict={dict.share}
              />
              {locale === 'ja' ? <EditLink slug={slug} label={dict.blog.edit} /> : null}
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}

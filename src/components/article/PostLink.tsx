import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { localizePath, type Locale } from '../../lib/i18n/locale'
import { formatDate } from '../../lib/i18n/date'
import type { BlogFrontmatter } from '../../lib/content/types'

/** 記事へのリンク。外部に書いた記事は、そのサイトを新しいタブで開く */
export function PostLink({
  post,
  locale,
  className,
  children,
  ...rest
}: {
  post: { slug: string; frontmatter: BlogFrontmatter }
  locale: Locale
  className: string
  children?: ReactNode
  'data-solid'?: boolean
}) {
  const { title, publishedAt, externalUrl } = post.frontmatter
  const inner = (
    <>
      <time dateTime={publishedAt}>{formatDate(publishedAt, locale)}</time>
      <span>{title}</span>
      {children}
    </>
  )

  return externalUrl ? (
    <a href={externalUrl} className={className} target="_blank" rel="noopener noreferrer" {...rest}>
      {inner}
    </a>
  ) : (
    <Link
      to={localizePath('/blog/$slug', locale)}
      params={{ slug: post.slug }}
      className={className}
      {...rest}
    >
      {inner}
    </Link>
  )
}

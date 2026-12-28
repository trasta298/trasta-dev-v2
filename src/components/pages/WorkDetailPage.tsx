import { Article } from '../article/Article'
import type { Locale } from '../../lib/i18n/locale'
import { getDict } from '../../lib/i18n/dict'
import { getWorkBySlug } from '../../lib/content/works'
import type { WorkFrontmatter } from '../../lib/content/types'
import { ZoomImage } from '../embeds/ZoomImage'
import { Sticker } from '../stickers/Sticker'

export type WorkDetailPageProps = {
  locale: Locale
  slug: string
  frontmatter: WorkFrontmatter
}

export function WorkDetailPage({ locale, slug, frontmatter }: WorkDetailPageProps) {
  const dict = getDict(locale)
  const work = getWorkBySlug(slug, locale)
  if (!work) return null
  const Component = work.Component

  return (
    <article className="page-wrap plain-paper work-page">
      <header className="work-page__head">
        <h1 className="work-page__title">{frontmatter.title}</h1>
        {frontmatter.sticker ? <Sticker name={frontmatter.sticker} width={120} /> : null}
        <p className="work-page__desc">{frontmatter.description}</p>
        <ul className="work-page__tags">
          {frontmatter.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
        <div className="work-page__links">
          {frontmatter.websiteUrl ? (
            <a
              className="scribble scribble--strong"
              href={frontmatter.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {dict.works.site}
            </a>
          ) : null}
          {frontmatter.repositoryUrl ? (
            <a
              className="scribble"
              href={frontmatter.repositoryUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {dict.works.source}
            </a>
          ) : null}
        </div>
      </header>

      {frontmatter.image ? (
        <ZoomImage
          className="work-page__image"
          src={frontmatter.image}
          alt={frontmatter.title}
          loading="eager"
          fetchPriority="high"
        />
      ) : null}

      <Article>
        <Component />
      </Article>
    </article>
  )
}

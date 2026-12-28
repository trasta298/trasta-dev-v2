import { Link } from '@tanstack/react-router'
import type { Locale } from '../../lib/i18n/locale'
import { localizePath } from '../../lib/i18n/locale'
import { getDict } from '../../lib/i18n/dict'
import type { WorkFrontmatter } from '../../lib/content/types'
import { Sticker } from '../stickers/Sticker'

export type WorksIndexPageProps = {
  locale: Locale
  works: ReadonlyArray<{ slug: string; frontmatter: WorkFrontmatter }>
}

export function WorksIndexPage({ locale, works }: WorksIndexPageProps) {
  return (
    <div className="page-wrap works-index">
      <h1 className="page-title">{getDict(locale).works.title}</h1>
      <ul className="works-grid">
        {works.map(({ slug, frontmatter }) => (
          <li key={slug}>
            <Link
              to={localizePath('/works/$slug', locale)}
              params={{ slug }}
              className="work-card"
            >
              {frontmatter.image ? (
                <img className="work-card__image" src={frontmatter.image} alt="" loading="lazy" />
              ) : null}
              <h2 className="work-card__title">{frontmatter.title}</h2>
              <p className="work-card__desc">{frontmatter.description}</p>
              {frontmatter.sticker ? <Sticker name={frontmatter.sticker} width={104} /> : null}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

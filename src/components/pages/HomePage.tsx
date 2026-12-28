import type { Locale } from '../../lib/i18n/locale'
import { getDict } from '../../lib/i18n/dict'
import type { BlogFrontmatter } from '../../lib/content/types'
import { PostLink } from '../article/PostLink'
import { StickerBoard, type BoardWork } from '../home/StickerBoard'

export type HomePageProps = {
  locale: Locale
  posts: ReadonlyArray<{ slug: string; frontmatter: BlogFrontmatter }>
  works: ReadonlyArray<BoardWork>
}

export function HomePage({ locale, posts, works }: HomePageProps) {
  const dict = getDict(locale)

  return (
    <StickerBoard locale={locale} works={works}>
      <div className="home">
        <div className="home__title" data-solid>
          <h1>trasta</h1>
          <p>{dict.home.lead}</p>
        </div>
        {posts.map((post) => (
          <PostLink key={post.slug} post={post} locale={locale} className="home__post" data-solid />
        ))}
      </div>
    </StickerBoard>
  )
}

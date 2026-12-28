import { Link } from '@tanstack/react-router'
import { localizePath, type Locale } from '../../lib/i18n/locale'
import { getDict } from '../../lib/i18n/dict'
import { NoteDialog } from './NoteDialog'
import type { BoardWork } from './StickerBoard'

export function WorkDialog({
  locale,
  work,
  onClose,
}: {
  locale: Locale
  work: BoardWork
  onClose: () => void
}) {
  const dict = getDict(locale)
  const { title, description, image } = work.frontmatter
  return (
    <NoteDialog label={title} closeLabel={dict.home.close} onClose={onClose}>
      {image ? <img className="note__image" src={image} alt="" /> : null}
      <div className="note__body">
        <h2>{title}</h2>
        <p>{description}</p>
        <Link
          to={localizePath('/works/$slug', locale)}
          params={{ slug: work.slug }}
          className="scribble"
        >
          {dict.home.more}
        </Link>
      </div>
    </NoteDialog>
  )
}

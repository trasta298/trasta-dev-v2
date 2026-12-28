import { Link } from '@tanstack/react-router'
import { useLocale, localizePath } from '../../lib/i18n/locale'
import { getDict } from '../../lib/i18n/dict'
import { Sticker } from '../stickers/Sticker'
import './not-found.css'

export function NotFound() {
  const locale = useLocale()
  const dict = getDict(locale)

  return (
    <div className="page-wrap not-found">
      <Sticker name="tiger" width={190} />
      <h1 className="not-found__title">{dict.notFound.title}</h1>
      <p>{dict.notFound.lead}</p>
      <div className="not-found__actions">
        <Link to={localizePath('/', locale)} className="scribble scribble--strong">
          {dict.notFound.home}
        </Link>
        <Link to={localizePath('/blog', locale)} className="scribble">
          {dict.notFound.blog}
        </Link>
      </div>
    </div>
  )
}

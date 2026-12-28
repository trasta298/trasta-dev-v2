import { Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router'
import { useLocale, localizePath } from '../../lib/i18n/locale'
import { getDict } from '../../lib/i18n/dict'
import { Sticker } from '../stickers/Sticker'
import './not-found.css'

export function SiteError({ reset }: ErrorComponentProps) {
  const router = useRouter()
  const locale = useLocale()
  const dict = getDict(locale)

  function retry() {
    reset()
    void router.invalidate()
  }

  return (
    <div className="page-wrap not-found">
      <Sticker name="gg" width={150} />
      <h1 className="not-found__title">{dict.error.title}</h1>
      <p>{dict.error.lead}</p>
      <div className="not-found__actions">
        <button type="button" onClick={retry} className="scribble scribble--strong">
          {dict.error.retry}
        </button>
        <Link to={localizePath('/', locale)} className="scribble">
          {dict.notFound.home}
        </Link>
      </div>
    </div>
  )
}

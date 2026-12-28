import { Link } from '@tanstack/react-router'
import { Sticker } from '../stickers/Sticker'
import { ThemeToggle } from './ThemeToggle'
import { useLocale, localizePath } from '../../lib/i18n/locale'
import { getDict } from '../../lib/i18n/dict'
import './header.css'

const LINKS = ['blog', 'works', 'about'] as const

export function Header() {
  const locale = useLocale()
  const dict = getDict(locale)

  return (
    <header className="site-header">
      <nav aria-label={dict.nav.label} className="site-nav">
        <Link
          to={localizePath('/', locale)}
          className="site-nav__home bare"
          aria-label={dict.nav.home}
        >
          <Sticker name="tiger" width={44} />
        </Link>
        {LINKS.map((key) => (
          <Link
            key={key}
            to={localizePath(`/${key}`, locale)}
            className="site-nav__link bare"
            activeOptions={{ exact: false }}
          >
            {dict.nav[key]}
          </Link>
        ))}
        <ThemeToggle label={dict.theme.label} />
      </nav>
    </header>
  )
}

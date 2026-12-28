import { LangSwitcher } from '../i18n/LangSwitcher'
import './footer.css'

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner page-wrap">
        <p className="site-footer__copy">© {new Date().getFullYear()} trasta</p>
        <a href="https://x.com/trasta" target="_blank" rel="noopener noreferrer" className="bare">
          X
        </a>
        <a
          href="https://github.com/trasta298"
          target="_blank"
          rel="noopener noreferrer"
          className="bare"
        >
          GitHub
        </a>
        <LangSwitcher />
      </div>
    </footer>
  )
}

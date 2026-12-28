import { Fragment } from 'react'
import type { Locale } from '../../lib/i18n/locale'
import { getDict } from '../../lib/i18n/dict'
import { AboutStickers } from '../about/AboutStickers'

const STACK = ['Python', 'Go', 'TypeScript', 'React', 'AWS', 'Cloudflare', 'Rust']

export function AboutPage({ locale }: { locale: Locale }) {
  const { about } = getDict(locale)
  return (
    <div className="page-wrap about">
      <div className="about__text">
        <h1 className="page-title">{about.title}</h1>
        {about.bio.map((paragraph) => (
          <p key={paragraph}>{renderLinks(paragraph)}</p>
        ))}

        <h2>{about.interests.title}</h2>
        <ul className="about__interests">
          {about.interests.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>

        <h2>{about.stack.title}</h2>
        <ul className="about__chips">
          {STACK.map((name) => (
            <li key={name} className="scribble">
              {name}
            </li>
          ))}
        </ul>

        <h2>{about.links.title}</h2>
        <div className="about__chips">
          <a href="https://x.com/trasta" target="_blank" rel="noopener noreferrer" className="scribble">
            X
          </a>
          <a
            href="https://github.com/trasta298"
            target="_blank"
            rel="noopener noreferrer"
            className="scribble"
          >
            GitHub
          </a>
          <a href="mailto:trasta298@gmail.com" className="scribble">
            {about.links.mail}
          </a>
        </div>
      </div>
      <AboutStickers />
    </div>
  )
}

/** 辞書の文中にある [label](url) だけをリンクにする */
function renderLinks(text: string) {
  return text.split(/(\[[^\]]+\]\(https?:\/\/[^)]+\))/).map((part, i) => {
    const link = /^\[([^\]]+)\]\((.+)\)$/.exec(part)
    return link ? (
      <a key={i} href={link[2]} target="_blank" rel="noopener noreferrer">
        {link[1]}
      </a>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    )
  })
}

import { useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import type { TocItem } from '../../lib/toc/remark-toc'
import './toc.css'

export function Toc({
  items,
  label,
}: {
  items: ReadonlyArray<TocItem>
  label: string
}) {
  const [activeId, setActiveId] = useState<string | null>(items[0]?.id ?? null)
  const [open, setOpen] = useState(false)
  const navRef = useRef<HTMLElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (items.length === 0) return
    const headings = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el))

    const update = () => {
      // 縦に長い画面では、最後の見出しが境目に届く前にページが終わる
      const atEnd =
        window.scrollY > 0 &&
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
      // 目次から飛んだ見出しは scroll-margin-top の位置で止まるので、そこを現在地の境目にする
      const current = atEnd
        ? headings.at(-1)
        : headings
            .filter(
              (h) =>
                h.getBoundingClientRect().top <= parseFloat(getComputedStyle(h).scrollMarginTop) + 8,
            )
            .at(-1)
      setActiveId(current?.id ?? items[0].id)
    }

    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [items])

  useEffect(() => {
    const nav = navRef.current
    const link = nav?.querySelector('[aria-current]')
    // 目次を操作している最中に動かすと、狙ったリンクが逃げる
    if (!nav || !link || nav.matches(':hover, :has(:focus-visible)')) return

    const view = nav.getBoundingClientRect()
    const target = link.getBoundingClientRect()
    const fade = parseFloat(getComputedStyle(nav).paddingTop)
    if (target.top >= view.top + fade && target.bottom <= view.bottom - fade) return
    // scrollIntoView はページ本体まで動かすので使わない
    nav.scrollBy({ top: (target.top + target.bottom - view.top - view.bottom) / 2 })
  }, [activeId])

  function jumpAfterClose(e: MouseEvent<HTMLAnchorElement>, id: string) {
    const panel = panelRef.current
    if (!open || !panel) return
    // 開いたパネルを畳みながらスクロールすると、縮んだ高さの分だけ見出しを通り過ぎる
    e.preventDefault()
    setOpen(false)

    let jumped = false
    const jump = () => {
      if (jumped) return
      jumped = true
      panel.removeEventListener('transitionend', onEnd)
      if (window.location.hash === `#${id}`) {
        document.getElementById(id)?.scrollIntoView()
      } else {
        window.location.hash = id
      }
    }
    const onEnd = (ev: TransitionEvent) => {
      if (ev.target === panel && ev.propertyName === 'grid-template-rows') jump()
    }
    panel.addEventListener('transitionend', onEnd)
    window.setTimeout(jump, 400)
  }

  if (items.length === 0) return null

  return (
    <nav ref={navRef} className="toc" aria-label={label}>
      <button
        type="button"
        className="toc__toggle"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="article-toc"
      >
        <span className="toc__label">{label}</span>
        <span aria-hidden>{open ? '−' : '+'}</span>
      </button>
      <div
        id="article-toc"
        ref={panelRef}
        className="toc__panel"
        data-open={open ? 'true' : 'false'}
      >
        <ol className="toc__list">
          {items.map((item) => (
            <li key={item.id} data-depth={item.depth}>
              <a
                href={`#${item.id}`}
                className="bare"
                aria-current={item.id === activeId ? 'location' : undefined}
                onClick={(e) => jumpAfterClose(e, item.id)}
              >
                {item.text}
              </a>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  )
}

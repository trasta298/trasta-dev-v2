import { useEffect, useRef, useState } from 'react'
import { loadXWidgets } from '../../lib/embeds/x-widgets'
import './x-post.css'

type XPostProps = {
  id: string
  user?: string
  /** 埋め込みを読み込むまでと、読み込めないときに見せる本文 */
  text?: string
}

/** 画面に入る前に読み込みを始める距離 */
const PRELOAD_MARGIN = '1000px'

/** X 公式の埋め込みで表示する。取得や見た目は X に任せ、こちらでは作り直さない */
export function XPost({ id, user, text }: XPostProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const target = ref.current!
    let shown: HTMLElement | null = null
    let latest = 0

    async function render() {
      const turn = ++latest
      // 動かすと iframe が読み込み直しになるので、最初から最後の置き場所で作る
      const holder = document.createElement('div')
      holder.className = 'x-post-embed__pending'
      target.appendChild(holder)
      const tweet = await loadXWidgets()
        .then((widgets) =>
          widgets.createTweet(id, holder, {
            theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
            lang: document.documentElement.lang || 'ja',
            align: 'center',
            conversation: 'none',
            dnt: true,
          }),
        )
        .catch(() => undefined)
      if (!tweet || turn !== latest) {
        holder.remove()
        return
      }
      shown?.remove()
      holder.className = ''
      shown = holder
      setReady(true)
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        void render()
        window.addEventListener('themechange', render)
      },
      { rootMargin: PRELOAD_MARGIN },
    )
    observer.observe(target)

    return () => {
      latest = -1
      observer.disconnect()
      window.removeEventListener('themechange', render)
      target.replaceChildren()
      setReady(false)
    }
  }, [id])

  return (
    <div className="x-post-embed">
      {ready ? null : <XPostFallback id={id} user={user} text={text} />}
      <div ref={ref} />
    </div>
  )
}

function XPostFallback({ id, user, text }: XPostProps) {
  return (
    <a
      className="x-post-embed__fallback bare"
      href={`https://x.com/${user ?? 'i/web'}/status/${id}`}
      target="_blank"
      rel="noopener noreferrer"
    >
      <span className="x-post-embed__head">
        {user ? `@${user}` : null}
        <svg viewBox="0 0 24 24" role="img" aria-label="X" width={22} height={22}>
          <path
            fill="currentColor"
            d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
          />
        </svg>
      </span>
      {text ? <span className="x-post-embed__text">{stripMediaLinks(text)}</span> : null}
    </a>
  )
}

/** X の本文の末尾に付く、画像や引用を指す短縮 URL は読んでも意味がない */
function stripMediaLinks(text: string): string {
  return text.replace(/(\s*(https:\/\/t\.co|pic\.twitter\.com)\/\w+)+\s*$/, '')
}

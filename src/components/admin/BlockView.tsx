import { useEffect, useState } from 'react'
import type { MDXContent } from 'mdx/types'
import { renderBlock } from '../../lib/admin/document'
import { draftImageUrl } from '../../lib/admin/client'
import { EmbedBoundary } from '../embeds/EmbedBoundary'
import { articleComponents } from '../article/Article'

/** 1 かたまりを公開ページと同じ部品で表示する。書きかけで壊れているときは元の文字を出す */
export function BlockView({ source }: { source: string }) {
  const [state, setState] = useState<{ source: string; Content: MDXContent | null } | null>(null)

  useEffect(() => {
    let current = true
    renderBlock(source).then(
      (Content) => current && setState({ source, Content }),
      () => current && setState({ source, Content: null }),
    )
    return () => {
      current = false
    }
  }, [source])

  const raw = <pre className="editor-block__broken">{source}</pre>
  if (!state) return null
  if (!state.Content) return raw
  return (
    <EmbedBoundary key={state.source} fallback={raw}>
      <div
        className="editor-block__content"
        // 公開前の写真はまだサイトにないので、下書き側から読む
        onErrorCapture={(e) => {
          const img = e.target
          if (!(img instanceof HTMLImageElement) || img.dataset.draft) return
          const url = draftImageUrl(new URL(img.src).pathname)
          if (!url) return
          img.dataset.draft = ''
          img.src = url
        }}
      >
        <state.Content components={articleComponents} />
      </div>
    </EmbedBoundary>
  )
}

import type { CSSProperties } from 'react'
import { getSticker } from '../../lib/stickers/sticker'
import './stickers.css'

export function Sticker({ name, width }: { name: string; width: number }) {
  const art = getSticker(name)
  if (!art) return null
  return (
    <span
      className="sticker"
      aria-hidden
      style={{ width, '--unit': art.viewBox[2] / width } as CSSProperties}
      dangerouslySetInnerHTML={{ __html: art.svg }}
    />
  )
}

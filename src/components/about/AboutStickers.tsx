import { StickerDrop, type DropItem } from '../stickers/StickerDrop'
import './about-stickers.css'

/** 自己紹介の文に出てくるもの */
const STICKERS: ReadonlyArray<DropItem> = [
  { name: 'coefont', size: 92 },
  { name: 'trap', size: 86 },
  { name: 'minecraft', size: 84 },
  { name: 'keyboard', size: 84 },
  { name: 'game', size: 84 },
  { name: 'treehacks', size: 84 },
  { name: 'tiger', size: 118 },
]

export function AboutStickers() {
  return <StickerDrop className="about-stickers" pick={() => STICKERS} />
}

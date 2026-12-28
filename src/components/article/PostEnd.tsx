import { STICKER_NAMES } from '../../lib/stickers/sticker'
import { StickerDrop } from '../stickers/StickerDrop'
import './post-end.css'

const READ = 'read'
const RANDOM_COUNT = 3

/** 読み終わったところに落ちてくるシール。「読んだ！」と記事のシールのほかは毎回変わる */
export function PostEnd({ sticker = 'tiger' }: { sticker?: string }) {
  return (
    <StickerDrop
      className="post-end"
      pick={() => [
        { name: READ, size: 80 },
        { name: sticker, size: 88 },
        ...pickRandom(
          STICKER_NAMES.filter((name) => name !== READ && name !== sticker),
          RANDOM_COUNT,
        ).map((name) => ({ name, size: 76 })),
      ]}
    />
  )
}

function pickRandom<T>(items: ReadonlyArray<T>, count: number): T[] {
  const rest = [...items]
  return Array.from({ length: count }, () =>
    rest.splice(Math.floor(Math.random() * rest.length), 1),
  ).flat()
}

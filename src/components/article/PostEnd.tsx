import type { Locale } from '../../lib/i18n/locale'
import { STICKER_NAMES } from '../../lib/stickers/sticker'
import { StickerDrop } from '../stickers/StickerDrop'
import './post-end.css'

const READ: Record<Locale, { name: string; label: string }> = {
  ja: { name: 'read', label: '読んだ！' },
  en: { name: 'read-en', label: 'Read it!' },
}
const READ_NAMES = Object.values(READ).map(({ name }) => name)

const RANDOM_COUNT = 3
/** 「読んだ！」を押して増やせる枚数。床からあふれない程度にする */
const EXTRA_COUNT = 9

/**
 * 読み終わったところに落ちてくるシール。「読んだ！」と記事のシールのほかは毎回変わる。
 * 「読んだ！」を押すと、みんな跳ねて 1 枚増える。
 */
export function PostEnd({ locale, sticker = 'tiger' }: { locale: Locale; sticker?: string }) {
  return (
    <StickerDrop
      className="post-end"
      pick={() => {
        const others = pickRandom(
          STICKER_NAMES.filter((name) => !READ_NAMES.includes(name) && name !== sticker),
          RANDOM_COUNT + EXTRA_COUNT,
        ).map((name) => ({ name, size: 76 }))
        const extras = others.splice(RANDOM_COUNT)
        return [
          {
            ...READ[locale],
            size: 80,
            onTap: ({ drop, shake }) => {
              shake(0.45)
              const next = extras.pop()
              if (next) drop(next)
            },
          },
          { name: sticker, size: 88 },
          ...others,
        ]
      }}
    />
  )
}

function pickRandom<T>(items: ReadonlyArray<T>, count: number): T[] {
  const rest = [...items]
  return Array.from({ length: count }, () =>
    rest.splice(Math.floor(Math.random() * rest.length), 1),
  ).flat()
}

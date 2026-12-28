const files = import.meta.glob<string>('/src/stickers/*.svg', {
  eager: true,
  query: '?raw',
  import: 'default',
})

export type StickerArt = {
  svg: string
  viewBox: readonly [x: number, y: number, width: number, height: number]
}

const STICKERS = new Map<string, StickerArt>(
  Object.entries(files).map(([path, svg]) => {
    const name = path.replace(/^.*\//, '').replace(/\.svg$/, '')
    const [x, y, width, height] = /viewBox="([^"]+)"/.exec(svg)![1].split(' ').map(Number)
    return [name, { svg, viewBox: [x, y, width, height] }]
  }),
)

export const STICKER_NAMES: ReadonlyArray<string> = [...STICKERS.keys()]

export function getSticker(name: string): StickerArt | undefined {
  return STICKERS.get(name)
}

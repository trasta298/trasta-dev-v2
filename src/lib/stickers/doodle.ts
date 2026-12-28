import { boundsOf, type Point } from './geometry'
import { tigerFeatures } from './tiger'

export const PENS = ['#111111', '#ff4b63', '#2b6cff', '#14b374', '#ffb400'] as const
const BLACK = PENS[0]

/** p は [x0, y0, x1, y1, ...]。左上を原点にした整数 px */
export type DoodleStroke = { pen: number; p: number[] }
export type Doodle = { id: string; strokes: DoodleStroke[] }

export type RawStroke = { pen: number; points: Point[] }

const MAX_STROKES = 60
const MAX_COORDS = 4000
const MAX_SIZE = 4000

export function createDoodle(raw: ReadonlyArray<RawStroke>): { doodle: Doodle; origin: Point } {
  const { x, y } = boundsOf(raw.flatMap((s) => s.points))
  return {
    origin: { x, y },
    doodle: {
      id: crypto.randomUUID(),
      strokes: raw.slice(0, MAX_STROKES).map((s) => ({
        pen: s.pen,
        p: s.points
          .slice(0, MAX_COORDS / 2)
          .flatMap((q) => [Math.round(q.x - x), Math.round(q.y - y)]),
      })),
    },
  }
}

/** 保存先から読んだ値は SVG に埋め込むので、数値だけでできていることを確かめる */
export function parseDoodles(value: unknown): Doodle[] {
  if (!Array.isArray(value)) return []
  return value.filter(isDoodle)
}

function isDoodle(value: unknown): value is Doodle {
  if (typeof value !== 'object' || value === null) return false
  const { id, strokes } = value as Partial<Doodle>
  return (
    typeof id === 'string' &&
    /^[\w-]{1,64}$/.test(id) &&
    Array.isArray(strokes) &&
    strokes.length > 0 &&
    strokes.length <= MAX_STROKES &&
    strokes.every(
      (s) =>
        typeof s === 'object' &&
        s !== null &&
        Number.isInteger(s.pen) &&
        s.pen >= 0 &&
        s.pen < PENS.length &&
        Array.isArray(s.p) &&
        s.p.length >= 6 &&
        s.p.length % 2 === 0 &&
        s.p.length <= MAX_COORDS &&
        s.p.every((n) => Number.isInteger(n) && n >= 0 && n <= MAX_SIZE),
    )
  )
}

function toPoints(p: ReadonlyArray<number>): Point[] {
  const points: Point[] = []
  for (let i = 0; i < p.length; i += 2) points.push({ x: p[i], y: p[i + 1] })
  return points
}

function smoothPath(points: ReadonlyArray<Point>, closed: boolean): string {
  const n = (v: number) => v.toFixed(1)
  let d = `M${n(points[0].x)} ${n(points[0].y)}`
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i]
    const next = points[i + 1]
    d += `Q${n(p.x)} ${n(p.y)} ${n((p.x + next.x) / 2)} ${n((p.y + next.y) / 2)}`
  }
  const last = points[points.length - 1]
  return `${d}L${n(last.x)} ${n(last.y)}${closed ? 'Z' : ''}`
}

type Shape = { d: string; color: string; closed: boolean; area: number; middle: Point }

function toShape(stroke: DoodleStroke): Shape {
  const points = toPoints(stroke.p)
  const { width, height } = boundsOf(points)
  const first = points[0]
  const last = points[points.length - 1]
  const gap = Math.hypot(first.x - last.x, first.y - last.y)
  const closed = width > 30 && height > 30 && gap < Math.max(40, (width + height) * 0.2)
  return {
    d: smoothPath(points, closed),
    color: PENS[stroke.pen],
    closed,
    area: width * height,
    middle: points[points.length >> 1],
  }
}

export type DoodleSticker = {
  html: string
  width: number
  height: number
  outline: Point[]
}

/** 線の集まりを白フチつきのシール 1 枚にする。1 本だけなら顔をつける */
export function doodleSticker(doodle: Doodle): DoodleSticker {
  const outline = doodle.strokes.flatMap((s) => toPoints(s.p))
  const bounds = boundsOf(outline)
  const width = Math.max(24, bounds.width)
  const height = Math.max(24, bounds.height)
  const shapes = doodle.strokes.map(toShape).sort((a, b) => b.area - a.area)
  const base = shapes.find((s) => s.closed)

  const edge = (className: string) =>
    shapes
      .map((s) => {
        const w = s.closed ? 24 : 28
        return `<path class="${className}" d="${s.d}" ${s.closed ? '' : 'fill="none"'} stroke-width="${w}" style="--edge:${w}px"/>`
      })
      .join('')

  let inner = shapes
    .map((s) => {
      if (s.closed) {
        // 黒ペンで囲んだら塗りは白。黒一色だと顔が見えない
        const fill = s.color === BLACK ? '#fff' : s.color
        return `<path d="${s.d}" fill="${fill}" stroke="#111" stroke-width="5" stroke-linejoin="round"/>`
      }
      const color = base && s.color === base.color ? BLACK : s.color
      return `<path d="${s.d}" fill="none" stroke="${color}" stroke-width="${base ? 6 : 10}" stroke-linecap="round" stroke-linejoin="round"/>`
    })
    .join('')

  if (shapes.length === 1) {
    if (base) {
      const k = Math.min(width, height) / 600
      inner += `<g transform="translate(${width / 2} ${height / 2}) scale(${k}) translate(-335 -290)">${tigerFeatures(Math.max(24, 3.6 / k))}</g>`
    } else {
      const { x, y } = shapes[0].middle
      inner += [-8, 8]
        .map(
          (dx) =>
            `<circle cx="${x + dx}" cy="${y - 3}" r="7.5" fill="#fff" stroke="#111" stroke-width="2.6"/><circle cx="${x + dx + 1}" cy="${y - 2}" r="3" fill="#111"/>`,
        )
        .join('')
    }
  }

  return {
    html: `<svg viewBox="0 0 ${width} ${height}" aria-hidden="true">${edge('sticker-line')}${edge('sticker-edge')}${inner}</svg>`,
    width,
    height,
    outline,
  }
}

const STORAGE_KEY = 'trasta-doodles'
export const MAX_DOODLES = 12

// Cookie ブロック環境では localStorage へのアクセス自体が SecurityError を投げる
export function loadDoodles(): Doodle[] {
  try {
    return parseDoodles(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]'))
  } catch {
    return []
  }
}

export function storeDoodles(doodles: ReadonlyArray<Doodle>): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(doodles.slice(-MAX_DOODLES)))
  } catch {}
}

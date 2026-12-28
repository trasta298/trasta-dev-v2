export type Point = { x: number; y: number }

export type Bounds = { x: number; y: number; width: number; height: number }

export function boundsOf(points: ReadonlyArray<Point>): Bounds {
  let left = Infinity
  let top = Infinity
  let right = -Infinity
  let bottom = -Infinity
  for (const p of points) {
    left = Math.min(left, p.x)
    top = Math.min(top, p.y)
    right = Math.max(right, p.x)
    bottom = Math.max(bottom, p.y)
  }
  return { x: left, y: top, width: right - left, height: bottom - top }
}

/** SVG のパスを一定間隔の点列にする (ブラウザ専用) */
export function samplePath(d: string, step: number): Point[] {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', d)
  const length = path.getTotalLength()
  const count = Math.max(2, Math.ceil(length / step))
  return Array.from({ length: count + 1 }, (_, i) => {
    const { x, y } = path.getPointAtLength((length * i) / count)
    return { x, y }
  })
}

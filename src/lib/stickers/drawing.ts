import { PENS, type RawStroke } from './doodle'
import type { Point } from './geometry'

const LINE_WIDTH = 8
/** 最後の線を引き終えてからこの時間でシールになる。続けて描けば 1 枚にまとまる */
const COMMIT_DELAY = 620

export type DrawingSurface = {
  /** 訪問者が触る前だけ、手本の線を 1 本引いて見せる */
  demo: (points: Point[], onDone: (strokes: RawStroke[]) => void) => void
  destroy: () => void
}

export function attachDrawing(
  canvas: HTMLCanvasElement,
  options: {
    /** null のときは指でのスクロールを優先し、マウスだけ描ける */
    getPen: () => number | null
    onDraw: (strokes: RawStroke[]) => void
  },
): DrawingSurface {
  const board = canvas.parentElement!
  const ctx = canvas.getContext('2d')!
  const abort = new AbortController()
  let strokes: RawStroke[] = []
  let current: RawStroke | null = null
  let timer = 0
  let frame = 0
  let demoing = false
  let touched = false

  function paint() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = LINE_WIDTH
    const ink = getComputedStyle(board).getPropertyValue('--ink') || '#111'
    for (const stroke of current ? [...strokes, current] : strokes) {
      const [first, ...rest] = stroke.points
      ctx.strokeStyle = stroke.pen === 0 ? ink : PENS[stroke.pen]
      ctx.beginPath()
      ctx.moveTo(first.x, first.y)
      if (rest.length === 0) ctx.lineTo(first.x + 0.1, first.y)
      for (const p of rest) ctx.lineTo(p.x, p.y)
      ctx.stroke()
    }
  }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = board.clientWidth * ratio
    canvas.height = board.clientHeight * ratio
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    paint()
  }

  function at(e: PointerEvent): Point {
    const rect = canvas.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  function commit() {
    const done = strokes.filter((s) => s.points.length > 2)
    strokes = []
    paint()
    if (done.length > 0) options.onDraw(done)
  }

  function stopDemo() {
    touched = true
    if (!demoing) return
    demoing = false
    cancelAnimationFrame(frame)
    window.clearTimeout(timer)
    current = null
    paint()
  }

  const on = <K extends keyof HTMLElementEventMap>(
    target: HTMLElement,
    type: K,
    listener: (e: HTMLElementEventMap[K]) => void,
    capture = false,
  ) => target.addEventListener(type, listener, { signal: abort.signal, capture })

  on(board, 'pointerdown', stopDemo, true)

  on(canvas, 'pointerdown', (e) => {
    const pen = options.getPen()
    if (pen === null && e.pointerType !== 'mouse') return
    window.clearTimeout(timer)
    canvas.setPointerCapture(e.pointerId)
    current = { pen: pen ?? 0, points: [at(e)] }
    paint()
  })

  on(canvas, 'pointermove', (e) => {
    if (!current || demoing) return
    const p = at(e)
    const last = current.points[current.points.length - 1]
    if (Math.hypot(p.x - last.x, p.y - last.y) <= 5) return
    current.points.push(p)
    paint()
  })

  on(canvas, 'pointerup', () => {
    if (!current || demoing) return
    strokes.push(current)
    current = null
    window.clearTimeout(timer)
    timer = window.setTimeout(commit, COMMIT_DELAY)
  })

  on(canvas, 'pointercancel', () => {
    current = null
    strokes = []
    paint()
  })

  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(board)

  return {
    demo(points, onDone) {
      if (touched) return
      demoing = true
      let shown = 1
      const finish = () => {
        demoing = false
        current = null
        paint()
        onDone([{ pen: 0, points }])
      }
      const step = () => {
        shown += 1.1
        current = { pen: 0, points: points.slice(0, Math.floor(shown)) }
        paint()
        if (shown < points.length) frame = requestAnimationFrame(step)
        else timer = window.setTimeout(finish, 350)
      }
      step()
    },
    destroy() {
      abort.abort()
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
    },
  }
}

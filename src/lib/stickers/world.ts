import Matter from 'matter-js'
import { boundsOf, samplePath, type Point } from './geometry'
import { doodleSticker, type Doodle } from './doodle'
import { getSticker } from './sticker'

const { Bodies, Body, Composite, Constraint, Engine, Vertices } = Matter

const STEP = 1000 / 60
const TAP_DISTANCE = 5
const DOODLE_EDGE = 13

type ToyOptions = {
  x: number
  y: number
  angle?: number
  velocity?: Point
  /** 指定するとキーボードでも押せるボタンになる */
  label?: string
  onTap?: (toy: Toy) => void
  /** 描いた線がその場でシールになるときの弾み */
  pop?: boolean
}

export type Toy = {
  body: Matter.Body
  element: HTMLElement
}

export type StickerWorld = ReturnType<typeof createWorld>

/**
 * board の中でシールを落として積む。`[data-solid]` の要素は障害物になる。
 * 当たり判定はシールの輪郭の凸包で、白フチのぶんだけ外へ広げる。
 */
export function createWorld(
  board: HTMLElement,
  { scrollable = false }: { /** 縦のスワイプをページのスクロールに譲る */ scrollable?: boolean } = {},
) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const engine = Engine.create()
  engine.gravity.y = 1.15
  const toys: Toy[] = []
  let solids: Matter.Body[] = []
  let frame = 0
  let last = 0
  let idleFrames = 0
  let dragging = 0
  let visible = false

  function layout() {
    Composite.remove(engine.world, solids)
    const { clientWidth: w, clientHeight: h } = board
    const wall = { isStatic: true, friction: 0.5 }
    solids = [
      Bodies.rectangle(w / 2, h + 50, w * 3, 100, wall),
      Bodies.rectangle(-50, h / 2 - 2000, 100, 4000 + h, wall),
      Bodies.rectangle(w + 50, h / 2 - 2000, 100, 4000 + h, wall),
    ]
    const origin = board.getBoundingClientRect()
    for (const el of board.querySelectorAll<HTMLElement>('[data-solid]')) {
      // 回転しても外接矩形の中心は変わらない
      const rect = el.getBoundingClientRect()
      const angle = parseFloat(getComputedStyle(el).getPropertyValue('--tilt')) || 0
      solids.push(
        Bodies.rectangle(
          rect.left - origin.left + rect.width / 2,
          rect.top - origin.top + rect.height / 2,
          el.offsetWidth,
          el.offsetHeight,
          { isStatic: true, friction: 0.01, frictionStatic: 0.01, angle: (angle * Math.PI) / 180 },
        ),
      )
    }
    Composite.add(engine.world, solids)
    for (const { body } of toys) {
      if (body.position.x > w - 20) Body.setPosition(body, { x: w - 60, y: body.position.y - 60 })
    }
  }

  function render() {
    const { clientWidth: w, clientHeight: h } = board
    for (const { body, element } of toys) {
      const { x, y } = body.position
      if (y > h + 300 || x < -200 || x > w + 200) {
        Body.setPosition(body, { x: w / 2, y: -60 })
        Body.setVelocity(body, { x: 0, y: 0 })
      }
      element.style.transform = `translate(${body.position.x}px, ${body.position.y}px) rotate(${body.angle}rad)`
    }
  }

  function advance(steps: number) {
    for (let i = 0; i < steps; i++) Engine.update(engine, STEP)
    render()
  }

  function loop(now: number) {
    frame = 0
    if (!visible) return
    advance(Math.min(3, Math.max(1, Math.round((now - last) / STEP))))
    last = now
    const moving = dragging > 0 || toys.some((t) => t.body.speed > 0.12 || t.body.angularSpeed > 0.004)
    idleFrames = moving ? 0 : idleFrames + 1
    if (idleFrames < 90) frame = requestAnimationFrame(loop)
  }

  function wake() {
    idleFrames = 0
    if (reduced) advance(300)
    else if (visible && !frame) {
      last = performance.now()
      frame = requestAnimationFrame(loop)
    }
  }

  function add(
    html: string,
    size: { width: number; height: number; unit: number },
    outline: ReadonlyArray<Point>,
    edge: number,
    options: ToyOptions,
  ): Toy | null {
    const bounds = boundsOf(outline)
    const cx = bounds.x + bounds.width / 2
    const cy = bounds.y + bounds.height / 2
    const hull = Vertices.hull(
      outline.map((p) => {
        const dx = p.x - cx
        const dy = p.y - cy
        const length = Math.hypot(dx, dy) || 1
        return { x: p.x + (dx / length) * edge, y: p.y + (dy / length) * edge }
      }) as Matter.Vertex[],
    )
    const center = Vertices.centre(hull)
    const body = Bodies.fromVertices(
      options.x - size.width / 2 + center.x,
      options.y - size.height / 2 + center.y,
      [hull],
      { friction: 0.35, restitution: 0.32 },
    )
    if (!body) return null
    if (options.angle) Body.setAngle(body, options.angle)
    if (options.velocity) Body.setVelocity(body, options.velocity)

    const element = document.createElement('div')
    element.className = `toy${options.pop ? ' toy--pop' : ''}`
    const art = document.createElement('div')
    art.className = 'sticker'
    art.style.cssText = `width:${size.width}px;left:${-center.x}px;top:${-center.y}px;--unit:${size.unit}`
    art.innerHTML = html
    element.appendChild(art)
    if (scrollable) element.style.touchAction = 'pan-y'

    const toy: Toy = { body, element }
    if (options.label) {
      element.tabIndex = 0
      element.setAttribute('role', 'button')
      element.setAttribute('aria-label', options.label)
      element.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return
        e.preventDefault()
        options.onTap?.(toy)
      })
    } else {
      element.setAttribute('aria-hidden', 'true')
    }
    enableDrag(toy, options.onTap)

    board.appendChild(element)
    toys.push(toy)
    Composite.add(engine.world, body)
    render()
    wake()
    return toy
  }

  function enableDrag(toy: Toy, onTap?: (toy: Toy) => void) {
    const { body, element } = toy
    let grab: { constraint: Matter.Constraint; start: Point; moved: number } | null = null
    const at = (e: PointerEvent) => {
      const rect = board.getBoundingClientRect()
      return { x: e.clientX - rect.left, y: e.clientY - rect.top }
    }

    element.addEventListener('pointerdown', (e) => {
      if (grab) return
      e.preventDefault()
      element.setPointerCapture(e.pointerId)
      const start = at(e)
      const constraint = Constraint.create({
        pointA: start,
        bodyB: body,
        pointB: { x: start.x - body.position.x, y: start.y - body.position.y },
        stiffness: 0.16,
        damping: 0.12,
        length: 0,
      })
      grab = { constraint, start, moved: 0 }
      dragging++
      Composite.add(engine.world, constraint)
      wake()
    })
    element.addEventListener('pointermove', (e) => {
      if (!grab) return
      const p = at(e)
      grab.moved = Math.max(grab.moved, Math.hypot(p.x - grab.start.x, p.y - grab.start.y))
      grab.constraint.pointA = p
      if (reduced) advance(4)
    })
    const release = (tappable: boolean) => {
      if (!grab) return
      const { constraint, moved } = grab
      grab = null
      dragging--
      Composite.remove(engine.world, constraint)
      wake()
      if (tappable && moved < TAP_DISTANCE) onTap?.(toy)
    }
    element.addEventListener('pointerup', () => release(true))
    element.addEventListener('pointercancel', () => release(false))
  }

  const intersection = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting
    if (visible) wake()
  })
  intersection.observe(board)

  layout()
  const resize = new ResizeObserver(() => {
    layout()
    wake()
  })
  resize.observe(board)

  return {
    reduced,
    addSticker(name: string, width: number, options: ToyOptions): Toy | null {
      const art = getSticker(name)
      if (!art) return null
      const [vx, vy, vw, vh] = art.viewBox
      const scale = width / vw
      const template = document.createElement('template')
      template.innerHTML = art.svg
      const shape = template.content.querySelector<SVGPathElement>('.sticker-shape')!
      const outline = samplePath(shape.getAttribute('d')!, 8 * Math.max(1, vw / 150)).map((p) => ({
        x: (p.x - vx) * scale,
        y: (p.y - vy) * scale,
      }))
      const edge = (Number(shape.getAttribute('stroke-width')) * scale) / 2 + 1.5
      return add(art.svg, { width, height: vh * scale, unit: vw / width }, outline, edge, options)
    },
    addDoodle(doodle: Doodle, options: ToyOptions): Toy | null {
      const { html, width, height, outline } = doodleSticker(doodle)
      return add(html, { width, height, unit: 1 }, outline, DOODLE_EDGE, options)
    },
    remove(toy: Toy) {
      const index = toys.indexOf(toy)
      if (index < 0) return
      toys.splice(index, 1)
      Composite.remove(engine.world, toy.body)
      toy.element.remove()
      wake()
    },
    shake(strength = 1) {
      for (const { body } of toys) {
        Body.setVelocity(body, {
          x: (Math.random() - 0.5) * 16 * strength,
          y: (-8 - Math.random() * 11) * strength,
        })
        Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.3 * strength)
      }
      wake()
    },
    destroy() {
      visible = false
      cancelAnimationFrame(frame)
      intersection.disconnect()
      resize.disconnect()
      for (const { element } of toys) element.remove()
      toys.length = 0
      Engine.clear(engine)
    },
  }
}

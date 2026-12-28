import { useEffect, useRef } from 'react'
import { attachDrawing } from '../../lib/stickers/drawing'
import { createDoodle } from '../../lib/stickers/doodle'
import { getSticker } from '../../lib/stickers/sticker'
import './sticker-drop.css'

/** size は絵柄の縦横の平均 (px)。細長いものも丸いものも同じくらいの大きさに見える */
export type DropItem = {
  name: string
  size: number
  /** 押せるシールの読み上げ名。onTap と一緒に指定する */
  label?: string
  onTap?: (board: DropBoard) => void
}

type DropBoard = {
  drop: (item: DropItem) => void
  shake: (strength?: number) => void
}

/**
 * 画面に入ると、シールが上から落ちて積もる場所。
 * pick はブラウザで落とす直前に呼ぶので、毎回違うものを返してよい。
 */
export function StickerDrop({
  pick,
  className,
}: {
  pick: () => ReadonlyArray<DropItem>
  className?: string
}) {
  const boardRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pickRef = useRef(pick)
  pickRef.current = pick

  useEffect(() => {
    const board = boardRef.current!
    let cancelled = false
    const cleanups: Array<() => void> = []

    async function start() {
      const { createWorld } = await import('../../lib/stickers/world')
      if (cancelled) return
      const world = createWorld(board, { scrollable: true })
      cleanups.push(() => world.destroy())
      const scale = window.innerWidth < 640 ? 0.78 : 1
      let count = 0
      const drop = ({ name, size, label, onTap }: DropItem) => {
        const i = count++
        const [, , width, height] = getSticker(name)!.viewBox
        world.addSticker(name, size * scale * Math.sqrt(width / height), {
          x: board.clientWidth * (0.2 + 0.6 * ((0.3 + i * 0.618) % 1)),
          y: world.reduced ? 60 : -50,
          angle: ((i % 3) - 1) * 0.3,
          label,
          onTap: onTap && (() => onTap({ drop, shake: world.shake })),
        })
      }
      pickRef.current().forEach((item, i) => {
        const timer = window.setTimeout(() => drop(item), world.reduced ? 0 : i * 190)
        cleanups.push(() => window.clearTimeout(timer))
      })
      const drawing = attachDrawing(canvasRef.current!, {
        getPen: () => null,
        onDraw: (strokes) => {
          const { doodle, origin } = createDoodle(strokes)
          const xs = strokes.flatMap((s) => s.points.map((p) => p.x))
          world.addDoodle(doodle, {
            x: (origin.x + Math.max(...xs)) / 2,
            y: origin.y + 30,
            pop: true,
            velocity: { x: 0, y: -4 },
          })
        },
      })
      cleanups.push(() => drawing.destroy())
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return
        observer.disconnect()
        void start()
      },
      { threshold: 0.5 },
    )
    observer.observe(board)

    return () => {
      cancelled = true
      observer.disconnect()
      cleanups.forEach((fn) => fn())
    }
  }, [])

  return (
    <div className={`sticker-drop ${className ?? ''}`} ref={boardRef}>
      <canvas ref={canvasRef} className="drawing" aria-hidden />
    </div>
  )
}

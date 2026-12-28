import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Locale } from '../../lib/i18n/locale'
import type { WorkFrontmatter } from '../../lib/content/types'
import type { StickerWorld, Toy } from '../../lib/stickers/world'
import { getDict } from '../../lib/i18n/dict'
import { isAdminDevice } from '../../lib/admin/device'
import { fetchSharedDoodles, saveSharedDoodles } from '../../lib/stickers/shared'
import { pickCast } from '../../lib/stickers/cast'
import { attachDrawing } from '../../lib/stickers/drawing'
import {
  createDoodle,
  loadDoodles,
  MAX_DOODLES,
  PENS,
  storeDoodles,
  type Doodle,
} from '../../lib/stickers/doodle'
import { samplePath } from '../../lib/stickers/geometry'
import { DoodleDialog } from './DoodleDialog'
import { WorkDialog } from './WorkDialog'
import './sticker-board.css'

export type BoardWork = { slug: string; frontmatter: WorkFrontmatter }

const DEMO_PATH = 'M0 40L22 0L44 30L78 28L98 0L118 44C130 104 -8 108 2 46'
const DROP_INTERVAL = 380

type Speech = { text: string; x: number; y: number; key: number }

export function StickerBoard({
  locale,
  works,
  children,
}: {
  locale: Locale
  works: ReadonlyArray<BoardWork>
  children: ReactNode
}) {
  const dict = getDict(locale)
  const boardRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const worldRef = useRef<StickerWorld | null>(null)
  const mine = useRef(new Map<string, { doodle: Doodle; toy: Toy | null }>())
  const [pen, setPen] = useState<number | null>(null)
  const penRef = useRef<number | null>(null)
  const [speech, setSpeech] = useState<Speech | null>(null)
  const [openWork, setOpenWork] = useState<BoardWork | null>(null)
  const [openDoodle, setOpenDoodle] = useState<Doodle | null>(null)
  const [shared, setShared] = useState<ReadonlyArray<Doodle>>([])

  function selectPen(next: number | null) {
    penRef.current = next
    setPen(next)
  }

  useEffect(() => {
    const board = boardRef.current!
    const canvas = canvasRef.current!
    const coarse = window.matchMedia('(pointer: coarse)').matches
    selectPen(coarse ? null : 0)

    let world: StickerWorld | null = null
    let drawing: ReturnType<typeof attachDrawing> | null = null
    let cancelled = false
    const timers: number[] = []
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms))
    const saved = loadDoodles()
    mine.current = new Map(saved.map((doodle) => [doodle.id, { doodle, toy: null }]))

    const store = () => storeDoodles([...mine.current.values()].map((m) => m.doodle))
    const say = (toy: Toy, text: string) => {
      const { x, y } = toy.body.position
      const half = Math.min(125, board.clientWidth / 2 - 8)
      setSpeech({
        text,
        x: Math.max(half, Math.min(board.clientWidth - half, x)),
        y: Math.max(130, y - 44),
        key: Date.now(),
      })
    }

    async function start() {
      const [{ createWorld }] = await Promise.all([
        import('../../lib/stickers/world'),
        // 題字の大きさが決まってから障害物を置く
        document.fonts.load('100px "Yusei Magic"', 'trasta').catch(() => []),
      ])
      if (cancelled) return
      world = createWorld(board)
      worldRef.current = world
      const w = world
      const { clientWidth: width, clientHeight: height } = board
      const scale = width < 640 ? 0.68 : Math.min(1.25, 0.85 + width / 4000)
      const wait = w.reduced ? 0 : DROP_INTERVAL
      const dropX = (i: number) => {
        // 題字とカードの真上は避け、右側を中心に落とす
        const from = width < 640 ? 0.82 : 0.5
        return width * (from + (0.93 - from) * ((i * 0.618) % 1))
      }

      const cast = pickCast(width, height)
      cast.forEach((item, i) => {
        const work = works.find((it) => it.frontmatter.sticker === item.name)
        const line = item.say?.[locale]
        later(
          () => {
            w.addSticker(item.name, item.width * scale, {
              x: dropX(i),
              y: w.reduced ? 60 : -70 - (i % 3) * 30,
              angle: ((i % 5) - 2) * 0.2,
              label: work?.frontmatter.title,
              onTap: (toy) => {
                if (work) setOpenWork(work)
                else if (line) say(toy, line)
              },
            })
          },
          i * wait,
        )
      })

      const settled = cast.length * wait
      const dropMine = (doodle: Doodle, i: number) =>
        later(() => {
          const entry = mine.current.get(doodle.id)
          if (!entry) return
          entry.toy = w.addDoodle(doodle, {
            x: dropX(i),
            y: -80,
            label: dict.home.doodle.title,
            onTap: () => setOpenDoodle(doodle),
          })
        }, settled + i * 250)
      saved.forEach(dropMine)

      void fetchSharedDoodles().then((doodles) => {
        if (cancelled) return
        setShared(doodles)
        doodles
          .filter((d) => !mine.current.has(d.id))
          .forEach((doodle, i) =>
            later(
              () =>
                w.addDoodle(doodle, {
                  x: dropX(i + 3),
                  y: -80,
                  onTap: (toy) => say(toy, dict.home.doodle.by),
                }),
              settled + i * 250,
            ),
          )
      })

      drawing = attachDrawing(canvas, {
        getPen: () => penRef.current,
        onDraw: (strokes) => {
          const { doodle, origin } = createDoodle(strokes)
          if (mine.current.size >= MAX_DOODLES) {
            const oldest = mine.current.values().next().value
            if (oldest) {
              mine.current.delete(oldest.doodle.id)
              if (oldest.toy) w.remove(oldest.toy)
            }
          }
          const points = strokes.flatMap((s) => s.points)
          const spanX = Math.max(...points.map((p) => p.x)) - origin.x
          const spanY = Math.max(...points.map((p) => p.y)) - origin.y
          const toy = w.addDoodle(doodle, {
            x: origin.x + Math.max(24, spanX) / 2,
            y: origin.y + Math.max(24, spanY) / 2,
            pop: true,
            velocity: { x: 0, y: -5 },
            label: dict.home.doodle.title,
            onTap: () => setOpenDoodle(doodle),
          })
          mine.current.set(doodle.id, { doodle, toy })
          store()
        },
      })

      // 描けることに気づいてもらうため、初めての人にはトラを 1 匹描いてみせる
      if (saved.length === 0 && !w.reduced) {
        const k = width < 640 ? 0.62 : 0.95
        const outline = samplePath(DEMO_PATH, 7).map((p) => ({
          x: p.x * k + width * 0.62,
          y: p.y * k + height * 0.2,
        }))
        later(
          () =>
            drawing?.demo(outline, (strokes) => {
              const { doodle, origin } = createDoodle(strokes)
              w.addDoodle(doodle, {
                x: origin.x + 59 * k,
                y: origin.y + 46 * k,
                pop: true,
                velocity: { x: 0, y: -5 },
              })
            }),
          Math.min(settled, 5200),
        )
      }
    }
    void start()

    return () => {
      cancelled = true
      timers.forEach((t) => window.clearTimeout(t))
      drawing?.destroy()
      world?.destroy()
      worldRef.current = null
    }
    // 言語ごとに別ルートなので、マウント中に変わる値はない
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!speech) return
    const timer = window.setTimeout(() => setSpeech(null), 2800)
    return () => window.clearTimeout(timer)
  }, [speech])

  function peel(doodle: Doodle) {
    const entry = mine.current.get(doodle.id)
    if (entry?.toy) worldRef.current?.remove(entry.toy)
    mine.current.delete(doodle.id)
    storeDoodles([...mine.current.values()].map((m) => m.doodle))
    setOpenDoodle(null)
  }

  async function toggleShared(doodle: Doodle) {
    const next = shared.some((d) => d.id === doodle.id)
      ? shared.filter((d) => d.id !== doodle.id)
      : [...shared, doodle]
    await saveSharedDoodles(next)
    setShared(next)
    setOpenDoodle(null)
  }

  return (
    <div className="board" ref={boardRef}>
      <canvas ref={canvasRef} className="drawing" data-pen={pen ?? undefined} aria-hidden />
      <div className="board__tools">
        <div className="pens" role="group" aria-label={dict.home.pens.group}>
          {PENS.map((color, i) => (
            <button
              key={color}
              type="button"
              className="pens__pen"
              style={{ backgroundColor: i === 0 ? 'var(--ink)' : color }}
              aria-label={dict.home.pens.names[i]}
              aria-pressed={pen === i}
              // もう一度押すとペンを置く。指で触る端末でスクロールに戻れるようにするため
              onClick={() => selectPen(pen === i ? null : i)}
            />
          ))}
        </div>
        <button
          type="button"
          className="scribble board__shake"
          onClick={() => worldRef.current?.shake()}
        >
          {dict.home.shake}
        </button>
      </div>
      {children}
      {speech ? (
        <p
          key={speech.key}
          className="board__speech"
          role="status"
          style={{ left: speech.x, top: speech.y }}
        >
          {speech.text}
        </p>
      ) : null}
      {openWork ? (
        <WorkDialog locale={locale} work={openWork} onClose={() => setOpenWork(null)} />
      ) : null}
      {openDoodle ? (
        <DoodleDialog
          doodle={openDoodle}
          dict={dict.home}
          shared={shared.some((d) => d.id === openDoodle.id)}
          onToggleShared={isAdminDevice() ? () => toggleShared(openDoodle) : undefined}
          onPeel={() => peel(openDoodle)}
          onClose={() => setOpenDoodle(null)}
        />
      ) : null}
    </div>
  )
}

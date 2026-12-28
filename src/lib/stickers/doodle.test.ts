import { describe, expect, it } from 'vitest'
import { createDoodle, doodleSticker, parseDoodles } from './doodle'

const valid = { id: 'a', strokes: [{ pen: 0, p: [0, 0, 5, 5, 9, 0] }] }

describe('らくがき', () => {
  it('描いた位置を原点に寄せて、読み直せる形で残す', () => {
    const { doodle, origin } = createDoodle([
      { pen: 1, points: [{ x: 110, y: 220 }, { x: 150.4, y: 260 }, { x: 180, y: 230 }] },
    ])
    expect(origin).toEqual({ x: 110, y: 220 })
    expect(doodle.strokes).toEqual([{ pen: 1, p: [0, 0, 40, 40, 70, 10] }])
    expect(parseDoodles(JSON.parse(JSON.stringify([doodle])))).toEqual([doodle])
  })

  it('SVG に埋め込めない値を捨てる', () => {
    const broken = [
      null,
      { ...valid, id: '"><script>' },
      { ...valid, strokes: [] },
      { ...valid, strokes: [{ pen: 99, p: valid.strokes[0].p }] },
      { ...valid, strokes: [{ pen: 0, p: ['0"/>', 0, 5, 5, 9, 0] }] },
      { ...valid, strokes: [{ pen: 0, p: [0, 0, 5, 5, 9] }] },
      { ...valid, strokes: [{ pen: 0, p: [0, 0, 5, 5, 1e9, 0] }] },
    ]
    expect(parseDoodles([...broken, valid])).toEqual([valid])
    expect(parseDoodles('x')).toEqual([])
  })

  it('シールの SVG を作る', () => {
    expect(JSON.stringify(doodleSticker(parseDoodles([valid])[0]))).toContain('<svg')
  })
})

import type { ReactElement } from 'react'
import { TIGER_FACE, tigerFeatures } from '../stickers/tiger'

export const OG_FONT = 'Yusei Magic'

const TIGER = `data:image/svg+xml;base64,${btoa(
  `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="470" viewBox="40 10 600 470"><path d="${TIGER_FACE}" fill="#fff" stroke="#111" stroke-width="15" stroke-linejoin="round"/>${tigerFeatures(
    15,
    'open',
  )}</svg>`,
)}`

/** 長い題名でもトラと重ならない大きさにする */
function titleSize(title: string): number {
  const width = [...title].reduce((sum, c) => sum + (c.charCodeAt(0) < 0x2000 ? 0.55 : 1), 0)
  if (width <= 24) return 92
  if (width <= 39) return 76
  return 60
}

export function ogTemplate(title: string): ReactElement {
  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        width: '1200px',
        height: '630px',
        padding: '64px 76px',
        background: '#ffffff',
        color: '#111111',
        fontFamily: OG_FONT,
      }}
    >
      <div style={{ display: 'flex', width: '1040px', fontSize: titleSize(title), lineHeight: 1.35 }}>
        {title}
      </div>
      <div
        style={{
          position: 'absolute',
          left: '76px',
          bottom: '56px',
          display: 'flex',
          paddingBottom: '6px',
          borderBottom: '7px solid #ff4b33',
          fontSize: '40px',
          lineHeight: 1.2,
        }}
      >
        trasta.dev
      </div>
      <img
        src={TIGER}
        width={370}
        height={290}
        style={{ position: 'absolute', right: '56px', bottom: '-46px' }}
        alt=""
      />
    </div>
  )
}

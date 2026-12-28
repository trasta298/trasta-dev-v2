export const TIGER_FACE =
  'M206 438C160 422 128 396 106 370C86 340 90 292 100 255C115 215 145 172 162 150L190 62Q207 24 226 62L262 130L375 133L406 58Q422 30 440 62L468 128C512 175 560 225 575 275C587 330 550 400 490 447Z'
const TIGER_MARKS =
  'M315 135V258M298 174H342M300 207Q322 213 340 203M255 362Q287 424 322 340Q350 402 383 354M62 320Q106 295 148 312M86 398Q130 385 170 386M523 293L622 340M492 370Q530 370 602 408'
const EYES_OPEN = 'M214 264V304M420 264V304'
const EYES_CLOSED = 'M188 284Q214 308 240 284M394 284Q420 308 446 284'

/** 模様・口・ひげと目。'both' なら暗いテーマで目を閉じる (stickers.css) */
export function tigerFeatures(strokeWidth: number, eyes: 'both' | 'open' = 'both'): string {
  const line = (d: string) =>
    `<path d="${d}" fill="none" stroke="#111" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>`
  const closed = eyes === 'both' ? `<g class="eye-closed">${line(EYES_CLOSED)}</g>` : ''
  return `${line(TIGER_MARKS)}<g class="eye-open">${line(EYES_OPEN)}</g>${closed}`
}

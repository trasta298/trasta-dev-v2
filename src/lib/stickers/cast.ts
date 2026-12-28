import type { Locale } from '../i18n/locale'

type Cast = {
  /** src/stickers/ のファイル名 */
  name: string
  width: number
  say?: Record<Locale, string>
}

/**
 * トップに落とすシール。画面が狭いときは先頭の FIXED_COUNT 枚と、残りから選んだ分だけを使う。
 * 作品のシール (works の frontmatter `sticker`) は押すと作品の紹介が開き、`say` のあるものは一言しゃべる。
 */
export const HOME_CAST: ReadonlyArray<Cast> = [
  { name: 'tiger', width: 126, say: { ja: 'にゃー', en: 'meow' } },
  { name: 'keifu', width: 138 },
  { name: 'allial', width: 116, say: { ja: 'アリアル', en: 'Allial' } },
  {
    name: 'coefont',
    width: 136,
    say: { ja: '2020 年からここで働いています', en: 'where i have worked since 2020' },
  },
  { name: 'mikage', width: 86 },
  { name: 'millial', width: 116, say: { ja: 'ミリアル', en: 'Millial' } },
  {
    name: 'hamburg',
    width: 118,
    say: { ja: '御殿場で 2 回行った。さわやか umai', en: 'Sawayaka hamburg steak. went twice in Gotemba' },
  },
  { name: 'keyboard', width: 128, say: { ja: '分割キーボード', en: 'split keyboard' } },
  { name: 'tsuyaku', width: 110, say: { ja: 'いま作っているアプリです', en: 'the app i am building now' } },
  { name: 'trapstar', width: 92 },
  {
    name: 'mouse',
    width: 72,
    say: {
      ja: '手が小さいので、小さいマウスばかり買ってしまう',
      en: 'small hands, so i keep buying small mice',
    },
  },
  { name: 'immortal', width: 80, say: { ja: 'ついにイモータルに行きました', en: 'finally hit Immortal' } },
  { name: 'mic', width: 88, say: { ja: 'カラオケ', en: 'karaoke' } },
  { name: 'memoru', width: 88 },
  { name: 'ryunen', width: 132, say: { ja: 'なんだかんだ卒業しました', en: 'graduated, eventually' } },
  { name: 'suitcase', width: 74, say: { ja: 'キャリーケース', en: 'suitcase' } },
  {
    name: 'treehacks',
    width: 82,
    say: { ja: '英語が喋れないまま参加した', en: 'joined without speaking english' },
  },
  { name: 'party', width: 104, say: { ja: 'trasta_parrot', en: 'trasta_parrot' } },
  { name: 'game', width: 66, say: { ja: '携帯ゲーム機', en: 'handheld console' } },
  { name: 'root3', width: 78 },
  { name: 'vlog', width: 48, say: { ja: 'vlog を撮る', en: 'filming vlogs' } },
  { name: 'nascalay', width: 124 },
  { name: 'tigers', width: 76, say: { ja: '阪神が優勝した', en: 'the Hanshin Tigers won' } },
  { name: 'galaxy', width: 104, say: { ja: 'trasta_galaxy', en: 'trasta_galaxy' } },
  { name: 'shower', width: 88, say: { ja: '上から出るシャワー', en: 'rain shower' } },
  { name: 'mushikui', width: 140 },
  { name: 'champion', width: 82, say: { ja: '賞金で MacBook Air を買った', en: 'bought a MacBook Air with the prize' } },
  { name: 'atcoder', width: 80 },
  { name: 'linq', width: 96 },
]

const FIXED_COUNT = 7
/** シール 1 枚にこれだけの広さ (px²) を割り当てる */
const AREA_PER_STICKER = 34_000

export function pickCast(width: number, height: number): ReadonlyArray<Cast> {
  const count = Math.max(10, Math.round((width * height) / AREA_PER_STICKER))
  if (count >= HOME_CAST.length) return HOME_CAST
  const rest = HOME_CAST.slice(FIXED_COUNT)
  const picked = new Set<Cast>()
  while (picked.size < count - FIXED_COUNT) {
    picked.add(rest[Math.floor(Math.random() * rest.length)])
  }
  return [...HOME_CAST.slice(0, FIXED_COUNT), ...rest.filter((c) => picked.has(c))]
}

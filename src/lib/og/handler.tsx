import { ImageResponse, loadGoogleFont } from 'workers-og'
import { edgeCached } from '../edge/cache'
import { getPostBySlug } from '../content/blog'
import { getWorkBySlug } from '../content/works'
import type { Locale } from '../i18n/locale'
import { OG_FONT, ogTemplate } from './template'

const PATTERN = /^\/og\/(?:(en)\/)?(blog|works)\/([^/]+)\.png$/

type Match = {
  locale: Locale
  kind: 'blog' | 'works'
  slug: string
}

function matchOgPath(pathname: string): Match | null {
  const m = PATTERN.exec(pathname)
  if (!m) return null
  const [, en, kind, slug] = m
  return {
    locale: en === 'en' ? 'en' : 'ja',
    kind: kind as 'blog' | 'works',
    slug: decodeURIComponent(slug),
  }
}

function findTitle({ kind, slug, locale }: Match): string | null {
  if (kind === 'works') return getWorkBySlug(slug, locale)?.frontmatter.title ?? null
  const post = getPostBySlug(slug, locale)
  return post && !post.frontmatter.externalUrl ? post.frontmatter.title : null
}

export function isOgRequest(pathname: string): boolean {
  return PATTERN.test(pathname)
}

// タイトル等を変えると同じ URL で中身が変わるので immutable にはしない
const CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=3600, s-maxage=604800',
}

// Workers には日本語フォントがないので、使う文字だけを Google Fonts から取る
async function loadFont(title: string) {
  // loadGoogleFont は text をそのまま URL に連結するので、'#' などで切れないようにしておく
  const text = encodeURIComponent([...new Set(`${title}trasta.dev`)].join(''))
  const data = await loadGoogleFont({ family: 'Yusei Magic', weight: 400, text })
  return { name: OG_FONT, data, weight: 400 as const, style: 'normal' as const }
}

export async function handleOgRequest(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const match = matchOgPath(url.pathname)
  const title = match && findTitle(match)
  if (!title) return new Response('Not Found', { status: 404 })

  // タイトルをキーに含め、変えたら作り直されるようにする。design は見た目を変えたら上げる
  const key = `${url.origin}${url.pathname}?${new URLSearchParams({ title, design: '2' })}`
  return edgeCached('og', key, async () => {
    return new ImageResponse(ogTemplate(title), {
      width: 1200,
      height: 630,
      fonts: [await loadFont(title)],
      headers: CACHE_HEADERS,
    })
  })
}

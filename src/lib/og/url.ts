import type { Locale } from '../i18n/locale'

export function dynamicOgImage(
  kind: 'blog' | 'works',
  locale: Locale,
  slug: string,
): string {
  const localeSegment = locale === 'en' ? '/en' : ''
  return `/og${localeSegment}/${kind}/${encodeURIComponent(slug)}.png`
}

/** トップの画面を撮った静止画。落ちるシールを大きく変えたら撮り直す */
export const HOME_OG_IMAGE = '/images/og-home.png'

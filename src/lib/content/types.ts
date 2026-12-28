import type { ComponentType } from 'react'
import type { LazyBody } from './body'

export type BlogFrontmatter = {
  title: string
  description: string
  publishedAt: string
  updatedAt?: string
  tags: ReadonlyArray<string>
  category?: string
  draft?: boolean
  ogImage?: string
  xEmbeds?: ReadonlyArray<string>
  externalUrl?: string
  externalSite?: string
  /** 一覧に出すシール。src/stickers/ のファイル名 */
  sticker?: string
}

export type WorkFrontmatter = {
  title: string
  description: string
  publishedAt?: string
  tags: ReadonlyArray<string>
  repositoryUrl?: string
  websiteUrl?: string
  image?: string
  featured?: boolean
  /** 一覧とトップに出すシール。src/stickers/ のファイル名 */
  sticker?: string
}

export type BlogEntry = {
  slug: string
  frontmatter: BlogFrontmatter
  Component: ComponentType
  readingMinutes: number
}

export type WorkEntry = {
  slug: string
  frontmatter: WorkFrontmatter
} & LazyBody

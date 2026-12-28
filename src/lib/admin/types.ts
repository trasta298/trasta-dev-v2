/** sha は編集を始めた時点の公開中ファイル。まだ公開していない記事は null */
export type Draft = { source: string; sha: string | null }

export type AdminPost = { source: string | null; sha: string | null; draft: Draft | null }

export type AdminPostSummary = {
  slug: string
  title: string
  hasDraft: boolean
  published: boolean
}

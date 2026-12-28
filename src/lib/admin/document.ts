import { compile, createProcessor, evaluate } from '@mdx-js/mdx'
import type { MDXContent } from 'mdx/types'
import type { Root, RootContent } from 'mdast'
import remarkBreaks from 'remark-breaks'
import remarkFrontmatter from 'remark-frontmatter'
import remarkGfm from 'remark-gfm'
import * as runtime from 'react/jsx-runtime'
import { parseDocument } from 'yaml'
import { PHOTO_LAYOUTS, type PhotoLayout, type PhotoProps } from '../../components/embeds/Photo'
import type { BlogFrontmatter } from '../content/types'

/** 段落・見出し・写真などの 1 かたまり。gap は次のかたまりまでの空行をそのまま持つ */
export type Block = { id: number; source: string; gap: string }

/** 編集していない部分は 1 文字も変えずに書き戻せるように、元の文字列を切り分けて持つ */
export type PostDocument = { frontmatter: string; lead: string; blocks: Block[] }

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---(?=\r?\n|$)/
const DEFAULT_GAP = '\n\n'

const parser = createProcessor({ remarkPlugins: [remarkGfm] })

let nextId = 1
export function createBlock(source: string, gap = DEFAULT_GAP): Block {
  return { id: nextId++, source, gap }
}

/** 書きかけで構文が壊れているときは null */
function parseChildren(source: string): RootContent[] | null {
  try {
    return (parser.parse(source) as Root).children
  } catch {
    return null
  }
}

function splitBody(body: string): { lead: string; blocks: Block[] } {
  const nodes = parseChildren(body)
  if (!nodes) return { lead: '', blocks: body.trim() ? [createBlock(body, '')] : [] }
  const spans = nodes.map((n) => [n.position!.start.offset!, n.position!.end.offset!] as const)
  return {
    lead: spans.length > 0 ? body.slice(0, spans[0][0]) : body,
    blocks: spans.map(([start, end], i) =>
      createBlock(body.slice(start, end), body.slice(end, spans[i + 1]?.[0] ?? body.length)),
    ),
  }
}

export function parsePost(source: string): PostDocument {
  const match = FRONTMATTER.exec(source)
  const frontmatter = match?.[1] ?? ''
  return { frontmatter, ...splitBody(match ? source.slice(match[0].length) : source) }
}

export function serializePost({ frontmatter, lead, blocks }: PostDocument): string {
  const body = blocks.map((b) => b.source + b.gap).join('')
  return `---\n${frontmatter}\n---${lead}${body}`
}

/** 空行をまたぐ貼り付けなど、1 つの入力に複数のかたまりが入ったら分ける */
export function splitBlock(block: Block): Block[] {
  const { blocks } = splitBody(block.source.trim())
  if (blocks.length === 0) return []
  if (blocks.length === 1) return [{ ...block, source: blocks[0].source }]
  return blocks.map((b, i) =>
    i === blocks.length - 1 ? { ...b, gap: block.gap } : { ...b, gap: b.gap || DEFAULT_GAP },
  )
}

export type PostMeta = Pick<BlogFrontmatter, 'title' | 'description' | 'publishedAt' | 'tags'> & {
  sticker: string
}

export function readMeta(frontmatter: string): PostMeta {
  const data = (parseDocument(frontmatter).toJS() ?? {}) as Partial<BlogFrontmatter>
  return {
    title: data.title ?? '',
    description: data.description ?? '',
    publishedAt: data.publishedAt ?? '',
    tags: data.tags ?? [],
    sticker: data.sticker ?? '',
  }
}

export function writeMeta(frontmatter: string, patch: Partial<PostMeta>): string {
  const doc = parseDocument(frontmatter)
  for (const [key, value] of Object.entries(patch)) {
    if (value === '' && key === 'sticker') doc.delete(key)
    else doc.set(key, doc.createNode(value, { flow: true }))
  }
  return doc
    .toString({
      lineWidth: 0,
      flowCollectionPadding: false,
      defaultStringType: 'QUOTE_DOUBLE',
      defaultKeyType: 'PLAIN',
    })
    .trimEnd()
}

export function newPostSource(date: string): string {
  return `---\ntitle: ""\ndescription: ""\npublishedAt: "${date}"\ntags: []\n---\n\n`
}

export type MetaProblem = 'title' | 'description' | 'publishedAt'

export function findMetaProblem(meta: PostMeta): MetaProblem | null {
  if (!meta.title.trim()) return 'title'
  if (!meta.description.trim()) return 'description'
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.publishedAt)) return 'publishedAt'
  return null
}

/** MDX が 1 か所でも壊れているとサイト全体のビルドが止まるので、公開前に必ず通す */
export async function checkMdx(source: string): Promise<void> {
  await compile(source, { remarkPlugins: [remarkFrontmatter, remarkGfm, remarkBreaks] })
}

const rendered = new Map<string, Promise<MDXContent>>()

export function renderBlock(source: string): Promise<MDXContent> {
  let content = rendered.get(source)
  if (!content) {
    content = evaluate(source, { ...runtime, remarkPlugins: [remarkGfm, remarkBreaks] }).then(
      (m) => m.default,
    )
    rendered.set(source, content)
  }
  return content
}

export type EditablePhoto = Required<PhotoProps>

/** `<Photo />` か、画像 1 枚だけの段落なら写真として編集できる */
export function readPhoto(source: string): EditablePhoto | null {
  const nodes = parseChildren(source)
  if (nodes?.length !== 1) return null
  const [node] = nodes
  const empty: EditablePhoto = {
    src: '',
    alt: '',
    caption: '',
    layout: 'normal',
    src2: '',
    alt2: '',
  }

  if (node.type === 'paragraph' && node.children.length === 1) {
    const [image] = node.children
    return image.type === 'image' ? { ...empty, src: image.url, alt: image.alt ?? '' } : null
  }
  if (node.type !== 'mdxJsxFlowElement' || node.name !== 'Photo') return null
  const props: Record<string, string> = {}
  for (const attr of node.attributes) {
    if (attr.type !== 'mdxJsxAttribute' || typeof attr.value !== 'string') return null
    if (!(attr.name in empty)) return null
    props[attr.name] = attr.value
  }
  const layout = PHOTO_LAYOUTS.find((l) => l === props.layout) ?? 'normal'
  return { ...empty, ...props, layout: layout as PhotoLayout }
}

export function writePhoto(photo: EditablePhoto): string {
  const attr = (name: string, value: string) =>
    ` ${name}="${value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/\s*\n\s*/g, ' ')}"`
  let out = `<Photo${attr('src', photo.src)}${attr('alt', photo.alt)}`
  if (photo.layout !== 'normal') out += attr('layout', photo.layout)
  if (photo.src2) out += attr('src2', photo.src2) + attr('alt2', photo.alt2)
  if (photo.caption) out += attr('caption', photo.caption)
  return `${out} />`
}

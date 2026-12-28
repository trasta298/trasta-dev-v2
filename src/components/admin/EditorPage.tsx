import { Link } from '@tanstack/react-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AdminError,
  discardDraft,
  publishPost,
  saveDraft,
  uploadImage,
} from '../../lib/admin/client'
import { markAdminDevice } from '../../lib/admin/device'
import {
  checkMdx,
  createBlock,
  findMetaProblem,
  newPostSource,
  parsePost,
  readMeta,
  readPhoto,
  serializePost,
  splitBlock,
  writeMeta,
  writePhoto,
  type Block,
  type MetaProblem,
  type PostDocument,
  type PostMeta,
} from '../../lib/admin/document'
import type { AdminPost, Draft } from '../../lib/admin/types'
import { STICKER_NAMES } from '../../lib/stickers/sticker'
import { Sticker } from '../stickers/Sticker'
import '../article/article.css'
import './admin.css'
import { BlockEditor, type Caret } from './BlockEditor'

const AUTOSAVE_DELAY = 1500

const PROBLEM: Record<MetaProblem, string> = {
  title: 'タイトルを入れてください',
  description: '「記事の情報」の紹介文を入れてください',
  publishedAt: '「記事の情報」の日付を入れてください',
}

type Status = { text: string; error?: boolean }

function describeError(error: unknown): Status {
  const status = error instanceof AdminError ? error.status : null
  if (status === 409) {
    return { text: '編集中に、公開中の記事が別の場所で変わりました', error: true }
  }
  if (status === 0 || status === 403) {
    return { text: '保存できません。別のタブで管理画面を開いてログインし直してください', error: true }
  }
  return { text: '通信に失敗しました。もう一度試してください', error: true }
}

function today(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function EditorPage({ slug, post }: { slug: string; post: AdminPost }) {
  const [doc, setDoc] = useState<PostDocument>(() =>
    parsePost(post.draft?.source ?? post.source ?? newPostSource(today())),
  )
  const [active, setActive] = useState<{ id: number; caret: Caret } | null>(null)
  const [saveStatus, setSaveStatus] = useState<Status>({
    text: post.draft ? '下書き保存済み' : '',
  })
  const [hasDraft, setHasDraft] = useState(post.draft !== null)
  // 公開や写真の結果。自動保存の表示で消えないように分け、次に編集したら下げる
  const [notice, setNotice] = useState<Status | null>(null)
  const status = notice ?? saveStatus
  const [publishing, setPublishing] = useState(false)
  const meta = useMemo(() => readMeta(doc.frontmatter), [doc.frontmatter])
  const source = useMemo(() => serializePost(doc), [doc])
  const savedSource = useRef(source)
  // 下書きは、書き始めた時点の公開版を基準にする。公開版が進んでいたら公開時に 409 で気づける
  const base = useRef(post.draft ? post.draft.sha : post.sha)
  const saving = useRef<Promise<void>>(Promise.resolve())
  const fileInput = useRef<HTMLInputElement>(null)
  const pickFor = useRef<{ kind: 'insert' | 'second'; id: number | null }>({
    kind: 'insert',
    id: null,
  })
  const lastActive = useRef<number | null>(null)

  useEffect(markAdminDevice, [])

  const draft = (): Draft => ({ source, sha: base.current })

  useEffect(() => setNotice(null), [source])

  useEffect(() => {
    if (source === savedSource.current || publishing) return
    setSaveStatus({ text: '保存中' })
    const timer = window.setTimeout(() => {
      // 前の保存を追い越して古い内容で上書きしないよう、順番に送る
      saving.current = saving.current.then(async () => {
        try {
          await saveDraft(slug, draft(), meta.title)
          savedSource.current = source
          setHasDraft(true)
          setSaveStatus({ text: '下書き保存済み' })
        } catch (error) {
          setSaveStatus(describeError(error))
        }
      })
    }, AUTOSAVE_DELAY)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, publishing])

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (source !== savedSource.current) e.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [source])

  function focusBlock(id: number, caret: Caret) {
    lastActive.current = id
    setActive({ id, caret })
  }

  function setBlocks(update: (blocks: Block[]) => Block[]) {
    setDoc((d) => ({ ...d, blocks: withSafeGaps(update(d.blocks)) }))
  }

  function setMeta(patch: Partial<PostMeta>) {
    setDoc((d) => ({ ...d, frontmatter: writeMeta(d.frontmatter, patch) }))
  }

  function changeBlock(id: number, next: string) {
    setBlocks((blocks) => blocks.map((b) => (b.id === id ? { ...b, source: next } : b)))
  }

  function insertAfter(id: number | null, block: Block) {
    setBlocks((blocks) => {
      const index = id === null ? blocks.length - 1 : blocks.findIndex((b) => b.id === id)
      return [...blocks.slice(0, index + 1), block, ...blocks.slice(index + 1)]
    })
  }

  /** 編集を終えたかたまりを読み直す。空なら消し、複数に分かれていれば分ける */
  function leave(id: number) {
    setBlocks((blocks) => blocks.flatMap((b) => (b.id === id ? splitBlock(b) : [b])))
    setActive((a) => (a?.id === id ? null : a))
  }

  function split(id: number, before: string, after: string) {
    const next = createBlock(after)
    setBlocks((blocks) =>
      blocks.flatMap((b) =>
        b.id === id
          ? [
              { ...b, source: before, gap: '\n\n' },
              { ...next, gap: b.gap },
            ]
          : [b],
      ),
    )
    focusBlock(next.id, 'start')
  }

  function mergeUp(id: number) {
    const index = doc.blocks.findIndex((b) => b.id === id)
    const block = doc.blocks[index]
    const previous = doc.blocks[index - 1]
    if (!previous) return
    if (block.source !== '' && readPhoto(previous.source)) {
      focusBlock(previous.id, 'end')
      return
    }
    setBlocks((blocks) =>
      blocks.flatMap((b) => {
        if (b.id === id) return []
        return b.id === previous.id ? [{ ...b, source: b.source + block.source }] : [b]
      }),
    )
    focusBlock(previous.id, previous.source.length)
  }

  function step(id: number, direction: -1 | 1) {
    const index = doc.blocks.findIndex((b) => b.id === id)
    const target = doc.blocks[index + direction]
    if (!target) return
    leave(id)
    focusBlock(target.id, direction === 1 ? 'start' : 'end')
  }

  function move(id: number, direction: -1 | 1) {
    setBlocks((blocks) => {
      const from = blocks.findIndex((b) => b.id === id)
      const to = from + direction
      if (to < 0 || to >= blocks.length) return blocks
      const next = [...blocks]
      // 空行は場所に付いたものなので、文だけを入れ替える
      next[from] = { ...blocks[to], gap: blocks[from].gap }
      next[to] = { ...blocks[from], gap: blocks[to].gap }
      return next
    })
  }

  function writeAfter(id: number | null) {
    const block = createBlock('')
    insertAfter(id, block)
    focusBlock(block.id, 'start')
  }

  function pickPhoto(kind: 'insert' | 'second', id: number | null) {
    pickFor.current = { kind, id }
    fileInput.current?.click()
  }

  async function onFile(file: File) {
    const { kind, id } = pickFor.current
    setNotice({ text: '写真を送っています' })
    try {
      const src = await uploadImage(slug, file)
      setNotice(null)
      if (kind === 'second' && id !== null) {
        setBlocks((blocks) =>
          blocks.map((b) => {
            const photo = b.id === id ? readPhoto(b.source) : null
            return photo
              ? { ...b, source: writePhoto({ ...photo, layout: 'pair', src2: src }) }
              : b
          }),
        )
        return
      }
      const block = createBlock(
        writePhoto({ src, alt: '', caption: '', layout: 'normal', src2: '', alt2: '' }),
      )
      const exists = id !== null && doc.blocks.some((b) => b.id === id)
      insertAfter(exists ? id : null, block)
      focusBlock(block.id, 'end')
    } catch (error) {
      setNotice(
        error instanceof AdminError
          ? describeError(error)
          : { text: 'この写真は読み込めませんでした', error: true },
      )
    }
  }

  async function publish() {
    const problem = findMetaProblem(meta)
    if (problem) {
      setNotice({ text: PROBLEM[problem], error: true })
      return
    }
    setPublishing(true)
    setActive(null)
    setNotice({ text: '確認しています' })
    try {
      await checkMdx(source)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      setNotice({ text: `書き方に誤りがあります: ${message}`, error: true })
      setPublishing(false)
      return
    }
    try {
      await saving.current
      base.current = await publishPost(slug, draft(), meta.title)
      setHasDraft(false)
      savedSource.current = source
      setSaveStatus({ text: '' })
      setNotice({ text: '公開しました。数分でサイトに反映されます' })
    } catch (error) {
      setNotice(describeError(error))
    } finally {
      setPublishing(false)
    }
  }

  async function discard() {
    if (!window.confirm('この下書きを捨てて、公開中の内容に戻しますか？')) return
    try {
      await saving.current
      await discardDraft(slug)
      savedSource.current = source
      window.location.reload()
    } catch (error) {
      setNotice(describeError(error))
    }
  }

  return (
    <div className="post-page plain-paper page-wrap editor">
      <header className="post-page__head">
        <TitleField value={meta.title} onChange={(title) => setMeta({ title })} />
        <MetaFields meta={meta} onChange={setMeta} />
      </header>

      <div className="article-prose editor__body">
        {doc.blocks.map((block) => (
          <BlockEditor
            key={block.id}
            block={block}
            active={active?.id === block.id}
            caret={active?.caret ?? 'end'}
            onActivate={(caret) => focusBlock(block.id, caret)}
            onChange={(next) => changeBlock(block.id, next)}
            onSplit={(before, after) => split(block.id, before, after)}
            onMergeUp={() => mergeUp(block.id)}
            onStep={(direction) => step(block.id, direction)}
            onLeave={() => leave(block.id)}
            onMove={(direction) => move(block.id, direction)}
            onInsertAfter={() => writeAfter(block.id)}
            onRemove={() => {
              setBlocks((blocks) => blocks.filter((b) => b.id !== block.id))
              setActive(null)
            }}
            onPickSecond={() => pickPhoto('second', block.id)}
          />
        ))}
        <button type="button" className="editor__append" onClick={() => writeAfter(null)}>
          続きを書く
        </button>
      </div>

      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) void onFile(file)
        }}
      />

      <div className="editor-bar">
        <Link to="/admin" className="editor-bar__button bare">
          一覧
        </Link>
        <p className="editor-bar__status" role="status" data-error={status.error}>
          {status.text}
        </p>
        {post.source !== null && hasDraft ? (
          <button type="button" className="editor-bar__button" onClick={discard}>
            下書きを捨てる
          </button>
        ) : null}
        <button
          type="button"
          className="editor-bar__button"
          onClick={() => pickPhoto('insert', lastActive.current)}
        >
          写真を足す
        </button>
        <button
          type="button"
          className="editor-bar__button editor-bar__button--publish"
          disabled={publishing}
          onClick={publish}
        >
          公開する
        </button>
      </div>
    </div>
  )
}

/** 途中のかたまりは必ず空行で区切る。元からある空行の数は変えない */
function withSafeGaps(blocks: Block[]): Block[] {
  return blocks.map((b, i) =>
    i < blocks.length - 1 && !b.gap.includes('\n') ? { ...b, gap: '\n\n' } : b,
  )
}

function TitleField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <textarea
      className="post-page__title editor-title"
      value={value}
      rows={1}
      placeholder="タイトル"
      aria-label="タイトル"
      onChange={(e) => onChange(e.target.value.replace(/\n/g, ''))}
    />
  )
}

function MetaFields({
  meta,
  onChange,
}: {
  meta: PostMeta
  onChange: (patch: Partial<PostMeta>) => void
}) {
  // 「a, 」まで打った時点でタグに直すと、区切りが打てなくなる
  const [tags, setTags] = useState(meta.tags.join(', '))
  return (
    <details className="editor-meta">
      <summary>記事の情報</summary>
      <label className="editor-field">
        <span>紹介文（検索結果と共有時に出る）</span>
        <textarea
          rows={2}
          value={meta.description}
          onChange={(e) => onChange({ description: e.target.value.replace(/\n/g, '') })}
        />
      </label>
      <label className="editor-field">
        <span>日付</span>
        <input
          type="date"
          value={meta.publishedAt}
          onChange={(e) => onChange({ publishedAt: e.target.value })}
        />
      </label>
      <label className="editor-field">
        <span>タグ（カンマ区切り）</span>
        <input
          type="text"
          value={tags}
          onChange={(e) => {
            setTags(e.target.value)
            onChange({
              tags: e.target.value
                .split(/[,、]/)
                .map((t) => t.trim())
                .filter(Boolean),
            })
          }}
        />
      </label>
      <fieldset className="editor-stickers">
        <legend>シール</legend>
        {STICKER_NAMES.map((name) => (
          <button
            key={name}
            type="button"
            aria-label={name}
            aria-pressed={meta.sticker === name}
            onClick={() => onChange({ sticker: meta.sticker === name ? '' : name })}
          >
            <Sticker name={name} width={52} />
          </button>
        ))}
      </fieldset>
    </details>
  )
}

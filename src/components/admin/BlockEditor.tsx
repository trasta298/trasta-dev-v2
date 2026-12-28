import { useLayoutEffect, useMemo, useRef, type KeyboardEvent } from 'react'
import { readPhoto, writePhoto, type Block } from '../../lib/admin/document'
import { BlockView } from './BlockView'
import { PhotoFields } from './PhotoFields'

export type Caret = 'start' | 'end' | number

type BlockEditorProps = {
  block: Block
  active: boolean
  caret: Caret
  onActivate: (caret: Caret) => void
  onChange: (source: string) => void
  /** カーソル位置で分けて、次のかたまりへ移る */
  onSplit: (before: string, after: string) => void
  onMergeUp: () => void
  onStep: (direction: -1 | 1) => void
  onLeave: () => void
  onMove: (direction: -1 | 1) => void
  onInsertAfter: () => void
  onRemove: () => void
  onPickSecond: () => void
}

/** 改行が構文の一部になるもの。Enter で段落を分けない */
const MULTILINE = /^(\s*([-*+]|\d+[.)])\s|```|~~~|>|\||<|\s*\{)/

export function BlockEditor(props: BlockEditorProps) {
  const { block, active, onActivate } = props
  const photo = useMemo(() => readPhoto(block.source), [block.source])

  if (!active) {
    return (
      <div
        className={`editor-block${photo?.layout === 'side' ? ' editor-block--side' : ''}${photo?.layout === 'wide' ? ' editor-block--wide' : ''}`}
        role="button"
        tabIndex={0}
        aria-label="このかたまりを編集"
        onClickCapture={(e) => {
          e.preventDefault()
          e.stopPropagation()
          onActivate(caretFromClick(e.currentTarget, block.source, e.clientX, e.clientY))
        }}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' || e.target !== e.currentTarget) return
          e.preventDefault()
          onActivate('end')
        }}
      >
        <BlockView source={block.source} />
      </div>
    )
  }

  return (
    <div
      className="editor-block editor-block--active"
      onBlur={(e) => {
        // ファイル選択やタブ切り替えで外れたときは閉じない
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) props.onLeave()
      }}
    >
      {photo ? (
        <>
          <div inert>
            <BlockView source={block.source} />
          </div>
          <PhotoFields
            photo={photo}
            onChange={(next) => props.onChange(writePhoto(next))}
            onPickSecond={props.onPickSecond}
          />
        </>
      ) : (
        <SourceArea {...props} />
      )}
      <div className="editor-block__tools">
        <button type="button" onClick={() => props.onMove(-1)}>
          上へ
        </button>
        <button type="button" onClick={() => props.onMove(1)}>
          下へ
        </button>
        <button type="button" onClick={props.onInsertAfter}>
          下に書く
        </button>
        <button type="button" onClick={props.onRemove}>
          消す
        </button>
      </div>
    </div>
  )
}

function SourceArea({
  block,
  caret,
  onChange,
  onSplit,
  onMergeUp,
  onStep,
}: BlockEditorProps) {
  const ref = useRef<HTMLTextAreaElement>(null)

  useLayoutEffect(() => {
    const el = ref.current!
    el.focus({ preventScroll: true })
    const at = caret === 'start' ? 0 : caret === 'end' ? el.value.length : caret
    el.setSelectionRange(at, at)
    // 開いた瞬間だけカーソルを置く。入力中に動かさない
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useLayoutEffect(() => {
    const el = ref.current!
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [block.source])

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.nativeEvent.isComposing) return
    const el = e.currentTarget
    const { selectionStart: start, selectionEnd: end, value } = el
    if (e.key === 'Enter' && !e.shiftKey && !MULTILINE.test(value)) {
      e.preventDefault()
      onSplit(value.slice(0, start), value.slice(end))
    } else if (e.key === 'Backspace' && start === 0 && end === 0) {
      e.preventDefault()
      onMergeUp()
    } else if (e.key === 'ArrowUp' && start === 0 && end === 0) {
      e.preventDefault()
      onStep(-1)
    } else if (e.key === 'ArrowDown' && start === value.length && end === start) {
      e.preventDefault()
      onStep(1)
    }
  }

  const heading = /^(#{2,4}) /.exec(block.source)?.[1].length
  const code = /^(```|~~~|<|\||\{)/.test(block.source)

  return (
    <textarea
      ref={ref}
      className="editor-source"
      data-kind={heading ? `h${heading}` : code ? 'code' : undefined}
      value={block.source}
      rows={1}
      placeholder="本文を書く"
      aria-label="本文"
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={onKeyDown}
    />
  )
}

/** 装飾のない段落なら、クリックした文字の位置にカーソルを合わせる */
function caretFromClick(root: HTMLElement, source: string, x: number, y: number): Caret {
  const content = root.querySelector('.editor-block__content')
  const position = document.caretPositionFromPoint?.(x, y)
  if (!content || !position || content.textContent !== source) return 'end'
  const range = document.createRange()
  range.selectNodeContents(content)
  try {
    range.setEnd(position.offsetNode, position.offset)
  } catch {
    return 'end'
  }
  return range.toString().length
}

import { useState } from 'react'
import { doodleSticker, type Doodle } from '../../lib/stickers/doodle'
import type { getDict } from '../../lib/i18n/dict'
import { NoteDialog } from './NoteDialog'

export function DoodleDialog({
  doodle,
  dict,
  shared,
  onToggleShared,
  onPeel,
  onClose,
}: {
  doodle: Doodle
  dict: ReturnType<typeof getDict>['home']
  shared: boolean
  /** 管理者の端末でだけ渡す */
  onToggleShared?: () => Promise<void>
  onPeel: () => void
  onClose: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function toggle() {
    setBusy(true)
    setFailed(false)
    try {
      await onToggleShared?.()
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <NoteDialog label={dict.doodle.title} closeLabel={dict.close} onClose={onClose}>
      <div className="note__doodle">
        <div className="sticker" dangerouslySetInnerHTML={{ __html: doodleSticker(doodle).html }} />
        {failed ? (
          <p className="note__error" role="alert">
            {dict.failed}
          </p>
        ) : null}
        <div className="note__actions">
          {onToggleShared ? (
            <button
              type="button"
              className="scribble scribble--strong"
              disabled={busy}
              onClick={toggle}
            >
              {shared ? dict.doodle.unshare : dict.doodle.share}
            </button>
          ) : null}
          <button type="button" className="scribble" onClick={onPeel}>
            {dict.doodle.peel}
          </button>
        </div>
      </div>
    </NoteDialog>
  )
}

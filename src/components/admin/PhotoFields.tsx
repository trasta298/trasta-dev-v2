import type { EditablePhoto } from '../../lib/admin/document'
import type { PhotoLayout } from '../embeds/Photo'

const LAYOUTS: ReadonlyArray<readonly [PhotoLayout, string]> = [
  ['normal', '本文幅'],
  ['wide', '大きく'],
  ['side', '文字の横'],
  ['pair', '2枚並べ'],
]

export function PhotoFields({
  photo,
  onChange,
  onPickSecond,
}: {
  photo: EditablePhoto
  onChange: (photo: EditablePhoto) => void
  onPickSecond: () => void
}) {
  function setLayout(layout: PhotoLayout) {
    if (layout === 'pair' && !photo.src2) onPickSecond()
    else onChange({ ...photo, layout })
  }

  return (
    <div className="photo-fields">
      <div className="photo-fields__layouts" role="group" aria-label="写真の置き方">
        {LAYOUTS.map(([layout, label]) => (
          <button
            key={layout}
            type="button"
            aria-pressed={photo.layout === layout}
            onClick={() => setLayout(layout)}
          >
            {label}
          </button>
        ))}
      </div>
      <Field
        label="写真の下の説明"
        value={photo.caption}
        onChange={(caption) => onChange({ ...photo, caption })}
      />
      <Field
        label="写っているもの（画像が見えない人向け）"
        value={photo.alt}
        onChange={(alt) => onChange({ ...photo, alt })}
      />
      {photo.layout === 'pair' ? (
        <Field
          label="2 枚目に写っているもの"
          value={photo.alt2}
          onChange={(alt2) => onChange({ ...photo, alt2 })}
        />
      ) : null}
    </div>
  )
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="editor-field">
      <span>{label}</span>
      <input type="text" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}

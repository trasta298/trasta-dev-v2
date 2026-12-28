import './photo.css'

export const PHOTO_LAYOUTS = ['normal', 'wide', 'side', 'pair'] as const
export type PhotoLayout = (typeof PHOTO_LAYOUTS)[number]

export type PhotoProps = {
  src: string
  alt?: string
  caption?: string
  /** normal: 本文幅 / wide: 本文より広く / side: 文字の横 / pair: src2 と 2 枚並べ */
  layout?: PhotoLayout
  src2?: string
  alt2?: string
}

export function Photo({ src, alt = '', caption, layout = 'normal', src2, alt2 = '' }: PhotoProps) {
  return (
    <figure className={`photo photo--${layout}`}>
      <div className="photo__images">
        <img src={src} alt={alt} loading="lazy" decoding="async" />
        {layout === 'pair' && src2 ? (
          <img src={src2} alt={alt2} loading="lazy" decoding="async" />
        ) : null}
      </div>
      {caption ? <figcaption>{caption}</figcaption> : null}
    </figure>
  )
}

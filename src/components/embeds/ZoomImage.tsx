import { useEffect, useRef, useState, type ComponentProps, type CSSProperties } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { useLocale } from '../../lib/i18n/locale'
import { getDict } from '../../lib/i18n/dict'
import { Dialog } from '../dialog/Dialog'
import './zoom-image.css'

type OpenedImage = { src: string; width: number; height: number }

export function ZoomImage({ alt = '', ...props }: ComponentProps<'img'>) {
  const dict = getDict(useLocale())
  const ref = useRef<HTMLButtonElement>(null)
  const [opened, setOpened] = useState<OpenedImage | null>(null)

  function open() {
    const img = ref.current?.querySelector('img')
    if (!img?.naturalWidth) return
    setOpened({ src: img.currentSrc, width: img.naturalWidth, height: img.naturalHeight })
  }

  return (
    <>
      <button
        ref={ref}
        type="button"
        className="zoom"
        aria-label={dict.zoom(alt)}
        aria-haspopup="dialog"
        onClick={open}
      >
        <img loading="lazy" decoding="async" {...props} alt={alt} />
      </button>
      {opened
        ? // 段落の中に dialog は置けないので body に出す
          createPortal(
            <ImageViewer image={opened} alt={alt} onClose={() => setOpened(null)} />,
            document.body,
          )
        : null}
    </>
  )
}

function ImageViewer({
  image,
  alt,
  onClose,
}: {
  image: OpenedImage
  alt: string
  onClose: () => void
}) {
  const dict = getDict(useLocale())
  const scroller = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const [enlarged, setEnlarged] = useState(false)
  const [shrunk, setShrunk] = useState(false)

  useEffect(() => {
    const measure = () => {
      if (!enlarged && button.current) setShrunk(image.width > button.current.offsetWidth * 1.1)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [enlarged, image.width])

  const close = () => scroller.current?.closest('dialog')?.close()

  function toggle(e: React.MouseEvent) {
    if (!button.current || !scroller.current) return
    if (!shrunk) return close()

    // キーボードで押したときは座標がないので、画像の中央を基準にする
    const before = button.current.getBoundingClientRect()
    const x = e.detail ? e.clientX : before.left + before.width / 2
    const y = e.detail ? e.clientY : before.top + before.height / 2
    flushSync(() => setEnlarged(!enlarged))
    const after = button.current.getBoundingClientRect()
    scroller.current.scrollBy(
      after.left + ((x - before.left) / before.width) * after.width - x,
      after.top + ((y - before.top) / before.height) * after.height - y,
    )
  }

  return (
    <Dialog className="viewer" label={alt || dict.zoom(alt)} onClose={onClose}>
      <div
        ref={scroller}
        className="viewer__scroll"
        onClick={(e) => {
          if (e.target === e.currentTarget) close()
        }}
      >
        <button
          ref={button}
          type="button"
          className={`viewer__image${enlarged ? ' viewer__image--enlarged' : ''}`}
          style={{ '--w': image.width, '--h': image.height } as CSSProperties}
          aria-label={shrunk ? dict.zoom(alt) : dict.close}
          aria-pressed={shrunk ? enlarged : undefined}
          data-shrunk={shrunk || undefined}
          onClick={toggle}
        >
          <img src={image.src} alt={alt} />
        </button>
      </div>
    </Dialog>
  )
}

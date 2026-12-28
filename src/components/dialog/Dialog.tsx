import { useEffect, useRef, type ReactNode } from 'react'
import { useLocale } from '../../lib/i18n/locale'
import { getDict } from '../../lib/i18n/dict'
import './dialog.css'

export function Dialog({
  className,
  label,
  onClose,
  children,
}: {
  className: string
  label: string
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const dict = getDict(useLocale())

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      className={`dialog ${className}`}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) ref.current.close()
      }}
    >
      {children}
      <button
        type="button"
        className="dialog__close"
        aria-label={dict.close}
        onClick={() => ref.current?.close()}
      >
        <svg viewBox="0 0 16 16" aria-hidden>
          <path d="M2 2L14 14M14 2L2 14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </button>
    </dialog>
  )
}

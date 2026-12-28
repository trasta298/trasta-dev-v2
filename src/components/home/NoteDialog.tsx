import { useEffect, useRef, type ReactNode } from 'react'

export function NoteDialog({
  label,
  closeLabel,
  onClose,
  children,
}: {
  label: string
  closeLabel: string
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      className="note"
      aria-label={label}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) ref.current.close()
      }}
    >
      {children}
      <button
        type="button"
        className="note__close"
        aria-label={closeLabel}
        onClick={() => ref.current?.close()}
      >
        <svg viewBox="0 0 16 16" aria-hidden>
          <path d="M2 2L14 14M14 2L2 14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </button>
    </dialog>
  )
}

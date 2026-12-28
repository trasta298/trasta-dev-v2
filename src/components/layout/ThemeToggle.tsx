import { useEffect, useRef } from 'react'
import './theme-toggle.css'

function applyTheme(dark: boolean) {
  const root = document.documentElement
  root.classList.toggle('dark', dark)
  window.dispatchEvent(new Event('themechange'))
}

// Cookie ブロック環境では localStorage へのアクセス自体が SecurityError を投げる
function hasStoredTheme(): boolean {
  try {
    return window.localStorage.getItem('theme') !== null
  } catch {
    return false
  }
}

export function ThemeToggle({ label }: { label: string }) {
  const ref = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => {
      if (!hasStoredTheme()) applyTheme(media.matches)
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  function toggle() {
    const root = document.documentElement
    const dark = !root.classList.contains('dark')
    try {
      window.localStorage.setItem('theme', dark ? 'dark' : 'light')
    } catch {}

    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      applyTheme(dark)
      return
    }
    const rect = ref.current!.getBoundingClientRect()
    const x = rect.left + rect.width / 2
    const y = rect.top + rect.height / 2
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    root.style.setProperty('--theme-x', `${x}px`)
    root.style.setProperty('--theme-y', `${y}px`)
    root.style.setProperty('--theme-r', `${radius}px`)
    root.dataset.themeSwitching = ''
    const transition = document.startViewTransition(() => applyTheme(dark))
    void transition.finished.finally(() => delete root.dataset.themeSwitching)
  }

  // 太陽と月は両方描画して root のクラスで切り替える (hydration 前のちらつき防止)
  return (
    <button ref={ref} type="button" className="theme-toggle" onClick={toggle} aria-label={label}>
      <svg viewBox="0 0 36 36" className="theme-toggle__sun" aria-hidden>
        <circle cx="18" cy="18" r="7.5" fill="#ffb400" stroke="#111" strokeWidth="2.8" />
        <path
          d="M18 2V6M18 30V34M2 18H6M30 18H34M7 7L9.5 9.5M26.5 26.5L29 29M29 7L26.5 9.5M9.5 26.5L7 29"
          fill="none"
          stroke="#111"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </svg>
      <svg viewBox="0 0 36 36" className="theme-toggle__moon" aria-hidden>
        <path
          d="M24 5C13 6 9 17 15 25C20 31 28 30 32 25C22 26 17 15 24 5Z"
          fill="#ffe45c"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  )
}

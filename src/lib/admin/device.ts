const KEY = 'trasta-admin'

/**
 * 管理画面を開いたことのある端末に印を付け、公開ページに編集の入口を出す。
 * 表示の切り替えにだけ使う。権限の確認はサーバー側 (auth.ts) で毎回行う。
 */
export function markAdminDevice(): void {
  try {
    window.localStorage.setItem(KEY, '1')
  } catch {}
}

export function isAdminDevice(): boolean {
  try {
    return window.localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

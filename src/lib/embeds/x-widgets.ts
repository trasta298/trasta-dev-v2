const SCRIPT_URL = 'https://platform.x.com/widgets.js'

/** https://docs.x.com/x-for-websites/embedded-posts/guides/embedded-tweet-parameter-reference */
type TweetOptions = {
  theme: 'light' | 'dark'
  lang: string
  align: 'left' | 'center' | 'right'
  conversation: 'none'
  dnt: boolean
}

type XWidgets = {
  /** 削除済み・非公開のポストでは undefined になる */
  createTweet(
    id: string,
    target: HTMLElement,
    options: TweetOptions,
  ): Promise<HTMLElement | undefined>
}

declare global {
  interface Window {
    twttr?: { widgets?: XWidgets }
  }
}

let loading: Promise<XWidgets> | null = null

/** 記事に X のポストがあるときだけ、公式スクリプトを 1 回読み込む */
export function loadXWidgets(): Promise<XWidgets> {
  loading ??= new Promise<XWidgets>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () => {
      const widgets = window.twttr?.widgets
      if (widgets) resolve(widgets)
      else reject(new Error('x widgets did not initialize'))
    }
    script.onerror = () => reject(new Error('x widgets failed to load'))
    document.head.appendChild(script)
  }).catch((error) => {
    // 一時的な通信エラーなら、次のポストや明暗の切り替えで読み直せるようにする
    loading = null
    throw error
  })
  return loading
}

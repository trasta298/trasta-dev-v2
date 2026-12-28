import type { Locale } from './locale'

type Dict = {
  nav: { label: string; home: string; blog: string; works: string; about: string }
  theme: { label: string }
  close: string
  zoom: (alt: string) => string
  home: {
    lead: string
    shake: string
    pens: { group: string; names: ReadonlyArray<string> }
    doodle: { title: string; peel: string; share: string; unshare: string; by: string }
    more: string
    failed: string
  }
  blog: {
    title: string
    minutes: (n: number) => string
    updated: (date: string) => string
    edit: string
    translatedNoticeLabel: string
    translatedNoticeBody: string
    translatedNoticeOriginal: string
  }
  works: { title: string; site: string; source: string }
  about: {
    title: string
    bio: ReadonlyArray<string>
    interests: { title: string; items: ReadonlyArray<string> }
    stack: { title: string }
    links: { title: string; mail: string }
  }
  toc: { label: string; anchor: string }
  code: { copy: string; copied: string }
  share: { label: string; copy: string; copied: string; share: string; x: string }
  notFound: { title: string; lead: string; home: string; blog: string }
  error: { title: string; lead: string; retry: string }
  langSwitcher: { label: string }
}

export const DICT: Record<Locale, Dict> = {
  ja: {
    nav: {
      label: 'メニュー',
      home: 'トップ',
      blog: 'ブログ',
      works: 'つくったもの',
      about: 'どんな人',
    },
    theme: { label: '明るさを切り替える' },
    close: '閉じる',
    zoom: (alt) => (alt ? `${alt} を拡大` : '画像を拡大'),
    home: {
      lead: '新しくて面白そうなものを、ちょこちょこ作っています。',
      shake: 'ゆらす',
      pens: { group: 'ペン', names: ['黒', '赤', '青', '緑', '黄'] },
      doodle: {
        title: '描いたシール',
        peel: 'はがす',
        share: 'みんなに見せる',
        unshare: '自分だけにする',
        by: 'trasta が描きました',
      },
      more: 'くわしく見る',
      failed: '保存できませんでした。管理画面でログインし直してください。',
    },
    blog: {
      title: 'ブログ',
      minutes: (n) => `${n}分`,
      updated: (date) => `${date} 更新`,
      edit: '編集する',
      translatedNoticeLabel: '自動翻訳',
      translatedNoticeBody:
        'この記事は日本語版を自動翻訳した英訳です。表現のずれがある場合は日本語版を参照してください。',
      translatedNoticeOriginal: '日本語版を読む',
    },
    works: { title: 'つくったもの', site: 'サイトを開く', source: 'GitHub' },
    about: {
      title: 'どんな人？',
      bio: [
        '2000 年生まれ・兵庫出身。灘中高 → 東京科学大学を経て、いまは [CoeFont](https://coefont.com) で Software Engineer をしています (2020〜)。',
        '在学中は [東京科学大学デジタル創作同好会 traP](https://trap.jp) に所属し、元代表でした。',
        'プログラミングのきっかけは中学生の頃に Minecraft PE にハマったこと。mod 作りやサーバープラグインを書いているうちに、色々作るようになりました。何か新しいもの・面白いものを作るのがすきです。',
      ],
      interests: {
        title: '興味のあること',
        items: [
          'みんなに使ってもらえるものを作ること',
          '新しい技術を試すこと (最近は LLM 周り)',
          'マルチプレイのゲーム。遊ぶのも、作るのも',
          'ハッカソンやコンテスト的なノリの開発',
        ],
      },
      stack: { title: 'よく使う技術' },
      links: { title: 'リンク', mail: 'メール' },
    },
    toc: { label: '目次', anchor: 'この見出しへのリンク' },
    code: { copy: 'コードをコピー', copied: 'コードをコピーしました' },
    share: {
      label: '共有',
      copy: 'URL をコピー',
      copied: 'URL をコピーしました',
      share: '共有する',
      x: 'X で共有する',
    },
    notFound: {
      title: 'ここには何もない',
      lead: 'URL が変わったか、最初から存在しなかったようです。',
      home: 'トップへ戻る',
      blog: 'ブログを読む',
    },
    error: {
      title: 'こわれた',
      lead: '表示中に問題が起きました。一時的なものかもしれないので、もう一度試してみてください。',
      retry: 'もう一度試す',
    },
    langSwitcher: { label: '言語' },
  },
  en: {
    nav: { label: 'menu', home: 'home', blog: 'blog', works: 'works', about: 'about' },
    theme: { label: 'toggle theme' },
    close: 'close',
    zoom: (alt) => (alt ? `enlarge: ${alt}` : 'enlarge image'),
    home: {
      lead: 'i tinker on new things that look fun.',
      shake: 'shake',
      pens: { group: 'pens', names: ['black', 'red', 'blue', 'green', 'yellow'] },
      doodle: {
        title: 'your sticker',
        peel: 'peel off',
        share: 'show everyone',
        unshare: 'keep private',
        by: 'drawn by trasta',
      },
      more: 'read more',
      failed: 'could not save. please sign in again from the admin page.',
    },
    blog: {
      title: 'blog',
      minutes: (n) => `${n} min read`,
      updated: (date) => `updated ${date}`,
      edit: 'edit',
      translatedNoticeLabel: 'auto-translated',
      translatedNoticeBody:
        'This post is a machine translation of the Japanese original. If anything reads off, please refer to the Japanese version.',
      translatedNoticeOriginal: 'Read the Japanese version',
    },
    works: { title: 'things i made', site: 'open site', source: 'GitHub' },
    about: {
      title: 'who am i?',
      bio: [
        'Born in 2000 in Hyogo, Japan. Graduated from Nada High School and Institute of Science Tokyo. Software Engineer at [CoeFont](https://coefont.com) since 2020.',
        'During university i was part of [Digital Creators Club traP](https://trap.jp) and served as its president.',
        'Started programming in middle school after getting hooked on Minecraft PE, making mods and server plugins. That joy of building something new and fun has stuck around.',
      ],
      interests: {
        title: 'what i care about',
        items: [
          'building things that other people actually use',
          'trying new technology (lately, mostly LLMs)',
          'multiplayer games, both playing and making them',
          'hackathon-energy side projects',
        ],
      },
      stack: { title: 'stack i use' },
      links: { title: 'find me', mail: 'mail' },
    },
    toc: { label: 'contents', anchor: 'link to this section' },
    code: { copy: 'copy code', copied: 'code copied to clipboard' },
    share: {
      label: 'share',
      copy: 'copy url',
      copied: 'URL copied to clipboard',
      share: 'share',
      x: 'share on x',
    },
    notFound: {
      title: 'nothing here',
      lead: 'this URL has moved, or never existed.',
      home: 'back home',
      blog: 'read the blog',
    },
    error: {
      title: 'broken',
      lead: 'something went wrong while rendering this page. it may be temporary, so please try again.',
      retry: 'try again',
    },
    langSwitcher: { label: 'language' },
  },
}

export function getDict(locale: Locale): Dict {
  return DICT[locale]
}

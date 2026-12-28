# Technical Spec

## 技術スタック

- TanStack Start (React) / TypeScript / Vite
- Cloudflare Workers (`@cloudflare/vite-plugin`)。`main` への push で Workers Builds が自動でデプロイします。
- MDX はビルド時に同梱します。
- CSS は素の CSS と CSS variables です。
- シールの物理は Matter.js です。トップなど使うページでだけ読み込みます。

## ルーティング

```txt
/  /blog  /blog/$slug  /works  /works/$slug  /about
/en 以下に同じ構成の英語版
/admin  /admin/$slug          本人だけ
/admin/api/*                  管理画面の API
/api/doodles                  全員に見せるらくがき
/og/*                         共有画像
```

## Content Model

### Blog frontmatter

```ts
type BlogPost = {
  slug: string
  title: string
  description: string
  publishedAt: string
  updatedAt?: string
  tags: string[]
  ogImage?: string
  xEmbeds?: string[]
  sticker?: string
}
```

### Work frontmatter

```ts
type Work = {
  slug: string
  title: string
  description: string
  publishedAt?: string
  tags: string[]
  repositoryUrl?: string
  websiteUrl?: string
  image?: string
  featured?: boolean
  sticker?: string
}
```

## Markdown / MDX

MDXで以下のコンポーネントを使えるようにします。

```tsx
<Photo src="/images/blog/a.webp" alt="..." caption="..." layout="wide" />
<LinkCard href="https://example.com" title="..." description="..." />
<XPost id="..." />
<Callout type="note">...</Callout>
```

本文中の通常Markdownも読みやすく整えます。

- `h2` / `h3` から目次を生成します。
- headingには自動idを付与します。
- 外部リンクは安全に新規タブで開きます。
- 画像の置き方と説明は `Photo` で付けます。

## Code Block

コードブロックは実装の優先度が高いです。

- Shiki系のハイライトを使います。
- テーマはライト/ダーク両対応にします。
- ファイル名表示に対応します。
- 行番号は任意表示にします。
- コピー用ボタンを右上に固定します。
- 長いコードは横スクロールで読みます。
- モバイルではボタンが本文を隠さないようにします。

推奨UI:

```txt
┌ file: src/routes/index.tsx        copy ┐
│ const message = "hello";                │
└─────────────────────────────────────────┘
```

## Share

記事詳細ページに共有UIを置きます。

- `navigator.share` が使える端末ではネイティブ共有を優先します。
- それ以外はX共有リンクとURLコピーを表示します。
- URLコピー成功時は短い状態表示を出します。

## OGP

- frontmatter に `ogImage` があればそれを使い、なければ Workers 上でタイトルから作ります。
- トップなど記事以外のページは `public/images/og-home.png` を使います。

## X埋め込み

`XPost` は X 公式の埋め込み (`https://platform.x.com/widgets.js`) で表示します。X が公式の埋め込み以外からの取得を断るため、データを取って自前で描くことはしません。

- スクリプトは X のポストがある記事でだけ、近くまでスクロールしたときに読み込みます。
- 読み込むまでと、広告ブロックなどで読み込めないときは、`text` に書いた本文と元ポストへのリンクを表示します。
- `dnt` を付け、閲覧の情報を X のおすすめや広告に使わせません。

## Link Card

`LinkCard` コンポーネントを用意します。

MVPではメタデータ手入力を基本にします。

```tsx
<LinkCard
  href="https://example.com"
  title="Example"
  description="説明"
/>
```


## 管理画面

### 仕組み

- `/admin` 以下は Cloudflare Access で保護します。`workers.dev` など Access を通らない URL からも届くため、Worker 側でも `Cf-Access-Jwt-Assertion` の署名を毎回確かめます (`src/lib/admin/auth.ts`)。設定がなければ全員を断ります。
- 「公開する」は、記事と写真を 1 コミットにまとめて GitHub の `main` に積みます。デプロイは通常の push と同じ流れです。
- 編集を始めたあとに `main` の記事が変わっていたら、上書きせずに止めます。
- このリポジトリは公開なので、下書きと公開前の写真は Git ではなく KV (`SITE_KV`) に置きます。
- 本文は段落などのかたまりに分けて編集し、触っていないかたまりは元の文字列のまま書き戻します (`src/lib/admin/document.ts`)。
- 公開の前に全文を MDX としてコンパイルし、壊れていたら止めます。

開発サーバー (`pnpm dev`) には Access がないので素通しになります。下書きは手元の KV に入りますが、`GITHUB_TOKEN` を設定した状態で「公開する」を押すと本物の `main` に積まれます。

### 初回の設定

1. [Cloudflare Zero Trust](https://one.dash.cloudflare.com/) の Access で Self-hosted アプリケーションを作ります。対象は `trasta.dev/admin`、許可するのは自分のメールアドレスだけにします。
2. GitHub で fine-grained personal access token を作ります。対象はこのリポジトリだけ、権限は Contents の Read and write だけにします。
3. Workers の `trasta-dev` → Settings → Variables and Secrets に、次の 3 つを Secret として登録します。

| 名前 | 値 |
| --- | --- |
| `ACCESS_TEAM_DOMAIN` | `https://<チーム名>.cloudflareaccess.com` (末尾の `/` なし) |
| `ACCESS_AUD` | Access アプリケーションの Application Audience (AUD) Tag |
| `GITHUB_TOKEN` | 2 で作ったトークン |

KV は最初のデプロイで自動で作られます。設定する前でも公開ページは動き、`/admin` は 403 を返します。

## Testing

`pnpm test` で次を確かめます。

- 目次・frontmatter・メタデータ・サイトマップ・日付
- 編集画面: 全記事が無編集なら 1 文字も変わらず書き戻ること、Access の署名、公開時の競合、API の入力検証
- らくがき: 保存先から読んだ値の検証

## Accessibility

- 本文は十分なコントラストを確保します。
- キーボード操作で主要導線を使えるようにします。
- `prefers-reduced-motion` ではアニメーションを抑制します。
- コピーや共有の状態変化はスクリーンリーダーにも伝わるようにします。


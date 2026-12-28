// ダッシュボードで登録する値。設定していない環境でも動くように optional にし、使う側で確認する
declare namespace Cloudflare {
  interface Env {
    /** https://<team>.cloudflareaccess.com */
    ACCESS_TEAM_DOMAIN?: string
    /** Access アプリケーションの AUD タグ */
    ACCESS_AUD?: string
    /** このリポジトリの Contents に書き込める fine-grained token */
    GITHUB_TOKEN?: string
  }
}

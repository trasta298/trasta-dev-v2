import './admin.css'

export function AdminError() {
  return (
    <div className="page-wrap admin-error">
      <h1>開けませんでした</h1>
      <p>ログインの期限が切れているか、通信に失敗しています。</p>
      <button
        type="button"
        className="scribble scribble--strong"
        onClick={() => window.location.reload()}
      >
        読み込み直す
      </button>
    </div>
  )
}

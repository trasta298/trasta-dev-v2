const REPO = 'trasta298/trasta-dev-v2'
const BRANCH = 'main'

export class ConflictError extends Error {}

export type RepoFile = { path: string; content: string; encoding: 'utf-8' | 'base64' }

export type GitHub = ReturnType<typeof createGitHub>

export function createGitHub(token: string | undefined, fetcher: typeof fetch = fetch) {
  async function call(path: string, init?: { method: string; body: unknown }): Promise<Response> {
    return fetcher(`https://api.github.com/repos/${REPO}${path}`, {
      method: init?.method ?? 'GET',
      headers: {
        accept: 'application/vnd.github+json',
        'user-agent': 'trasta-dev-admin',
        'x-github-api-version': '2022-11-28',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: init ? JSON.stringify(init.body) : undefined,
    })
  }

  async function json<T>(path: string, init?: { method: string; body: unknown }): Promise<T> {
    const res = await call(path, init)
    if (!res.ok) {
      throw new Error(`GitHub ${init?.method ?? 'GET'} ${path}: ${res.status} ${await res.text()}`)
    }
    return res.json()
  }

  async function readFile(
    path: string,
    ref: string = BRANCH,
  ): Promise<{ content: string; sha: string } | null> {
    const res = await call(`/contents/${path}?ref=${ref}`)
    if (res.status === 404) return null
    if (!res.ok) throw new Error(`GitHub GET ${path}: ${res.status} ${await res.text()}`)
    const file: { content: string; sha: string } = await res.json()
    const bytes = Uint8Array.from(atob(file.content.replace(/\n/g, '')), (c) => c.charCodeAt(0))
    return { content: new TextDecoder().decode(bytes), sha: file.sha }
  }

  /**
   * 複数ファイルを 1 コミットにまとめて main に積む。
   * 編集を始めたあとに `guard` のファイルが変わっていたら、上書きせず ConflictError にする。
   * 返り値は `guard` のファイルの新しい sha。
   */
  async function commit(
    message: string,
    files: ReadonlyArray<RepoFile>,
    guard: { path: string; sha: string | null },
  ): Promise<string | null> {
    const head = (await json<{ object: { sha: string } }>(`/git/ref/heads/${BRANCH}`)).object.sha
    const current = await readFile(guard.path, head)
    if ((current?.sha ?? null) !== guard.sha) throw new ConflictError(guard.path)

    const parent = await json<{ tree: { sha: string } }>(`/git/commits/${head}`)
    const tree = await Promise.all(
      files.map(async ({ path, content, encoding }) => {
        const blob = await json<{ sha: string }>('/git/blobs', {
          method: 'POST',
          body: { content, encoding },
        })
        return { path, mode: '100644', type: 'blob', sha: blob.sha }
      }),
    )
    const { sha: treeSha } = await json<{ sha: string }>('/git/trees', {
      method: 'POST',
      body: { base_tree: parent.tree.sha, tree },
    })
    const { sha } = await json<{ sha: string }>('/git/commits', {
      method: 'POST',
      body: { message, tree: treeSha, parents: [head] },
    })
    // force しないので、この間に別の push があれば 422 で止まる
    const res = await call(`/git/refs/heads/${BRANCH}`, {
      method: 'PATCH',
      body: { sha, force: false },
    })
    if (res.status === 422) throw new ConflictError(BRANCH)
    if (!res.ok) throw new Error(`GitHub PATCH ref: ${res.status} ${await res.text()}`)
    return tree.find((t) => t.path === guard.path)?.sha ?? guard.sha
  }

  return { readFile, commit }
}

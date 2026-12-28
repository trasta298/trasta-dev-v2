import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  checkMdx,
  createBlock,
  findMetaProblem,
  newPostSource,
  parsePost,
  readMeta,
  readPhoto,
  serializePost,
  splitBlock,
  writeMeta,
  writePhoto,
} from './document'

const dir = 'src/content/blog'
const posts = readdirSync(dir)
  .filter((f) => f.endsWith('.mdx'))
  .map((f) => [f, readFileSync(`${dir}/${f}`, 'utf8')] as const)

describe('記事の往復', () => {
  it.each(posts)('%s は編集しなければ 1 文字も変わらない', (_, source) => {
    expect(serializePost(parsePost(source))).toBe(source)
  })

  it.each(posts)('%s は公開前の確認を通る', async (_, source) => {
    await expect(checkMdx(source)).resolves.toBeUndefined()
  })

  it('1 段落だけ直すと、ほかの部分はそのまま残る', () => {
    const source = '---\ntitle: "a"   # メモ\n---\n\n一つ目\n\n\n*  リスト\n*  二つ目\n\n最後\n'
    const doc = parsePost(source)
    expect(doc.blocks.map((b) => b.source)).toEqual(['一つ目', '*  リスト\n*  二つ目', '最後'])
    doc.blocks[2].source = '直した'
    expect(serializePost(doc)).toBe(source.replace('最後', '直した'))
  })

  it('構文が壊れていても中身を失わない', () => {
    const source = '---\ntitle: "a"\n---\n\n<Photo src="\n\n次の段落\n'
    expect(serializePost(parsePost(source))).toBe(source)
  })

  it('新しい記事に書き足した形が公開できる MDX になる', async () => {
    const doc = parsePost(newPostSource('2026-01-02'))
    doc.frontmatter = writeMeta(doc.frontmatter, { title: '題', description: '紹介' })
    doc.blocks = [createBlock('一つ目'), createBlock('二つ目')]
    const source = serializePost(doc)
    expect(source).toBe(
      '---\ntitle: "題"\ndescription: "紹介"\npublishedAt: "2026-01-02"\ntags: []\n---\n\n一つ目\n\n二つ目\n\n',
    )
    await expect(checkMdx(source)).resolves.toBeUndefined()
  })
})

describe('splitBlock', () => {
  it('空行を含む貼り付けを分け、最後の空行は元のものを引き継ぐ', () => {
    const result = splitBlock(createBlock('一つ目\n\n二つ目', '\n'))
    expect(result.map((b) => [b.source, b.gap])).toEqual([
      ['一つ目', '\n\n'],
      ['二つ目', '\n'],
    ])
  })

  it('空になったら消える', () => {
    expect(splitBlock(createBlock('  '))).toEqual([])
  })
})

describe('記事の情報', () => {
  it('書き換えた項目以外を保つ', () => {
    const before = 'title: "前"\ndescription: "d"\npublishedAt: "2026-01-02"\ntags: ["a", "b"]\nfeatured: true'
    const after = writeMeta(before, { title: '後: "引用"', sticker: 'tiger' })
    expect(after).toBe(
      'title: "後: \\"引用\\""\ndescription: "d"\npublishedAt: "2026-01-02"\ntags: ["a", "b"]\nfeatured: true\nsticker: "tiger"',
    )
    expect(readMeta(after)).toMatchObject({ title: '後: "引用"', tags: ['a', 'b'], sticker: 'tiger' })
    expect(writeMeta(after, { sticker: '', title: '前' })).toBe(before)
  })

  it('足りない項目を見つける', () => {
    const meta = readMeta('title: "a"\ndescription: "b"\npublishedAt: "2026-01-02"')
    expect(findMetaProblem(meta)).toBeNull()
    expect(findMetaProblem({ ...meta, title: ' ' })).toBe('title')
    expect(findMetaProblem({ ...meta, description: '' })).toBe('description')
    expect(findMetaProblem({ ...meta, publishedAt: '' })).toBe('publishedAt')
  })
})

describe('写真', () => {
  it('引用符や & を含む説明も元に戻る', () => {
    const photo = {
      src: '/images/blog/a.webp',
      alt: '"A" & B <C> {d}',
      caption: '説明',
      layout: 'pair' as const,
      src2: '/images/blog/b.webp',
      alt2: '',
    }
    expect(readPhoto(writePhoto(photo))).toEqual(photo)
  })

  it('画像だけの段落も写真として扱う', () => {
    expect(readPhoto('![説明](/images/blog/a.webp)')).toMatchObject({
      src: '/images/blog/a.webp',
      alt: '説明',
      layout: 'normal',
    })
    expect(readPhoto('文字と ![説明](/a.webp)')).toBeNull()
    expect(readPhoto('<Photo src={x} alt="" />')).toBeNull()
  })
})

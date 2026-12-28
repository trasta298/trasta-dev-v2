import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { isAccessGranted } from './auth'

const teamDomain = 'https://team.example.com'
const config = { teamDomain, audience: 'aud' }

let sign: (o?: { aud?: string; iss?: string; exp?: string; key?: CryptoKey }) => Promise<string>
let otherKey: CryptoKey

beforeAll(async () => {
  const { publicKey, privateKey } = await generateKeyPair('RS256')
  otherKey = (await generateKeyPair('RS256')).privateKey
  const jwk = { ...(await exportJWK(publicKey)), kid: 'k', alg: 'RS256' }
  vi.stubGlobal('fetch', async () => Response.json({ keys: [jwk] }))
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  sign = ({ aud = 'aud', iss = teamDomain, exp = '1h', key = privateKey } = {}) =>
    new SignJWT({})
      .setProtectedHeader({ alg: 'RS256', kid: 'k' })
      .setIssuer(iss)
      .setAudience(aud)
      .setExpirationTime(exp)
      .sign(key)
})

afterAll(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const request = (token?: string) =>
  new Request('https://trasta.dev/admin', {
    headers: token ? { 'cf-access-jwt-assertion': token } : {},
  })

describe('isAccessGranted', () => {
  it('正しい署名を通す', async () => {
    expect(await isAccessGranted(request(await sign()), config)).toBe(true)
  })

  it('設定がなければ、正しい署名でも通さない', async () => {
    const token = await sign()
    expect(await isAccessGranted(request(token), {})).toBe(false)
    expect(await isAccessGranted(request(token), { teamDomain })).toBe(false)
    expect(await isAccessGranted(request(token), { audience: 'aud' })).toBe(false)
  })

  it('トークンなし・別アプリ・別チーム・期限切れ・別の鍵を通さない', async () => {
    expect(await isAccessGranted(request(), config)).toBe(false)
    expect(await isAccessGranted(request('x.y.z'), config)).toBe(false)
    expect(await isAccessGranted(request(await sign({ aud: 'other' })), config)).toBe(false)
    expect(await isAccessGranted(request(await sign({ iss: 'https://x.test' })), config)).toBe(false)
    expect(await isAccessGranted(request(await sign({ exp: '-1h' })), config)).toBe(false)
    expect(await isAccessGranted(request(await sign({ key: otherKey })), config)).toBe(false)
  })
})

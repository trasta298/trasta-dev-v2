import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose'

type AccessConfig = { teamDomain?: string; audience?: string }

const keySets = new Map<string, JWTVerifyGetKey>()

function keysFor(teamDomain: string): JWTVerifyGetKey {
  let keys = keySets.get(teamDomain)
  if (!keys) {
    keys = createRemoteJWKSet(new URL('/cdn-cgi/access/certs', teamDomain))
    keySets.set(teamDomain, keys)
  }
  return keys
}

/**
 * Cloudflare Access を通った要求かどうか。workers.dev など Access を通らない URL からも
 * 届くので、ヘッダーの有無ではなく署名を確かめる。未設定なら誰も通さない。
 */
export async function isAccessGranted(
  request: Request,
  { teamDomain, audience }: AccessConfig,
): Promise<boolean> {
  const token = request.headers.get('cf-access-jwt-assertion')
  if (!teamDomain || !audience || !token) return false
  try {
    await jwtVerify(token, keysFor(teamDomain), { issuer: teamDomain, audience })
    return true
  } catch (error) {
    console.warn('access token rejected', error)
    return false
  }
}

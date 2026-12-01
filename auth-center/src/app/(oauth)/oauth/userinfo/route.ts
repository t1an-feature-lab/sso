import { db } from '@/server/db'
import { NextResponse } from 'next/server'
import { createHash } from 'node:crypto'

export async function GET(request: Request) {
  const headers = new Headers({ 'Cache-Control': 'no-store' })
  const authorization = request.headers.get('authorization') ?? ''
  const accessToken = authorization.toLowerCase().startsWith('bearer ')
    ? authorization.slice('Bearer '.length).trim()
    : ''

  if (!accessToken) {
    headers.set('WWW-Authenticate', 'Bearer')
    return new NextResponse(null, { status: 401, headers })
  }

  // 把token算hash
  const tokenHash = createHash('sha256').update(accessToken).digest('hex')

  const token = await db.applicationToken.findFirst({
    where: {
      tokenHash,
      type: 'access',
      expiresAt: { gt: new Date() },
      authorization: { application: { status: 'active' } }
    },
    select: {
      scopes: true,
      authorization: {
        select: {
          user: {
            select: {
              id: true,
              username: true,
              avatarUpdatedAt: true,
              loginAccount: true
            }
          }
        }
      }
    }
  })

  // token不存在可能是过期、被撤销、或者传错
  if (!token) {
    headers.set('WWW-Authenticate', 'Bearer error="invalid_token"')
    return NextResponse.json(
      { error: 'invalid_token' },
      { status: 401, headers }
    )
  }

  const hasOpenId = token.scopes.includes('openid')
  const hasProfile = token.scopes.includes('profile')
  const hasAccount = token.scopes.includes('account')
  const canReadUserInfo = hasOpenId || hasProfile || hasAccount

  if (!canReadUserInfo) {
    headers.set('WWW-Authenticate', 'Bearer error="insufficient_scope"')
    return NextResponse.json(
      { error: 'insufficient_scope' },
      { status: 403, headers }
    )
  }

  // 这个数据结构是数据库查询后返回的自定义数据
  const { user } = token.authorization
  const issuer = (
    process.env.AUTH_CENTER_ORIGIN ?? 'http://localhost:3000'
  ).replace(/\/+$/, '')

  return NextResponse.json(
    {
      // user.id 和 /oauth/token 签发的 id_token 一致
      // sub字段是oidc规范要求的
      sub: user.id,
      ...(hasProfile ? { preferred_username: user.username } : {}),
      ...(hasProfile && user.avatarUpdatedAt
        ? { picture: `${issuer}/api/users/${user.id}/avatar` }
        : {}),
      ...(hasAccount ? { login_account: user.loginAccount } : {})
    },
    { headers }
  )
}

export const POST = GET

import { Prisma } from '@/generated/prisma/client'
import { db } from '@/server/db'
import { NextResponse } from 'next/server'
import { createHash, createPrivateKey, randomBytes, sign } from 'node:crypto'

// 旧式缓存头，oauth协议规定带上
const headers = { 'Cache-Control': 'no-store', Pragma: 'no-cache' }

function callbackError(error: string, status = 400) {
  return NextResponse.json(
    { error },
    {
      status,
      headers:
        status === 401
          ? { ...headers, 'WWW-Authenticate': 'Basic realm="oauth/token"' }
          : headers
    }
  )
}

export async function POST(request: Request) {
  const params = new URLSearchParams(await request.text())
  // 有authorization_code和refresh_token两种类型
  const grantType = params.get('grant_type')
  const code = params.get('code')
  const refreshToken = params.get('refresh_token')
  const redirectUri = params.get('redirect_uri') ?? ''
  const requestedScope = params.get('scope')
  // pkce随机值
  const verifier = params.get('code_verifier') ?? ''
  // 在发现文档中定义的token_endpoint_auth_methods_supported，有两种方式获取client id和secret，分别是client_secret_post和client_secret_basic
  // client_secret_basic对应的就是Authorization: Basic <编码后的 client_id:client_secret>
  const authorization = request.headers.get('authorization')

  // 获取clientId、clientSecret（分别是两种方式，1是params，2是header的authorization中
  let clientId = params.get('client_id') ?? ''
  let clientSecret = params.get('client_secret') ?? ''

  if (authorization !== null) {
    const prefix = 'basic '
    if (!authorization.toLowerCase().startsWith(prefix)) {
      return callbackError('invalid_client', 401)
    }
    const encoded = authorization.slice(prefix.length)
    const credentials = Buffer.from(encoded, 'base64').toString('utf8')
    const colon = credentials.indexOf(':')
    if (colon === -1) return callbackError('invalid_client', 401)
    clientId = credentials.slice(0, colon)
    clientSecret = credentials.slice(colon + 1)
  }

  // 不允许重复值
  const hasDuplicateParams = new Set(params.keys()).size !== params.size
  // 判断请求是否同时带了 Authorization 请求头和表单里的 client_secret
  const hasMixedAuth = authorization !== null && params.has('client_secret')

  // =================== 字段校验【开始】 =======================
  if (!clientId || !clientSecret) {
    return callbackError('invalid_client', 401)
  }

  if (!grantType || hasDuplicateParams || hasMixedAuth) {
    return callbackError('invalid_request')
  }

  if (grantType !== 'authorization_code' && grantType !== 'refresh_token') {
    return callbackError('unsupported_grant_type')
  }
  // =================== 字段校验【结束】 =======================

  // 是否是code换access token
  const isCode = grantType === 'authorization_code'
  // 换token的值，如果是authorization_code的话是code，如果是refresh_token的话是refreshToken
  let credential: string

  if (isCode) {
    if (!code || !redirectUri || !verifier) {
      return callbackError('invalid_request')
    }
    credential = code
  } else {
    if (!refreshToken) {
      return callbackError('invalid_request')
    }
    credential = refreshToken
  }

  try {
    // 1. 验证客户端密钥与应用状态
    const secretHash = createHash('sha256').update(clientSecret).digest('hex')
    const application = await db.application.findFirst({
      where: { clientId, clientSecrets: { some: { secretHash } } },
      select: { id: true, status: true }
    })

    if (!application) return callbackError('invalid_client', 401)
    if (application.status !== 'active')
      return callbackError('unauthorized_client')

    const credentialHash = createHash('sha256').update(credential).digest('hex')

    return await db.$transaction(
      async (tx) => {
        // 2. 校验换票凭证并读取原授权
        let authorizationId: string
        let grantedScopes: string[]
        let nonce: string | null = null

        if (isCode) {
          // 将 verifier 转成 S256 challenge，与授权时保存的值匹配
          const codeChallenge = createHash('sha256')
            .update(verifier)
            .digest('base64url')
          const savedCode = await tx.authorizationCode.findFirstOrThrow({
            where: {
              codeHash: credentialHash,
              authorization: { applicationId: application.id },
              redirectUri,
              codeChallenge,
              usedAt: null,
              expiresAt: { gt: new Date() }
            }
          })

          authorizationId = savedCode.authorizationId
          grantedScopes = savedCode.scopes
          nonce = savedCode.nonce
        } else {
          const savedRefreshToken = await tx.applicationToken.findFirstOrThrow({
            where: {
              tokenHash: credentialHash,
              authorization: { applicationId: application.id },
              type: 'refresh',
              expiresAt: { gt: new Date() }
            }
          })

          authorizationId = savedRefreshToken.authorizationId
          // 刷新令牌保存的 scopes 决定本次刷新最多能拿到哪些权限
          grantedScopes = savedRefreshToken.scopes
        }

        // 3. 确定新令牌的 scopes，刷新请求只能在原范围内选择
        let scopes = grantedScopes
        if (!isCode && requestedScope) {
          scopes = [...new Set(requestedScope.split(' ').filter(Boolean))]
        }

        if (
          !scopes.length ||
          scopes.some((scope) => !grantedScopes.includes(scope))
        ) {
          return callbackError('invalid_scope')
        }

        // 4. 锁定授权并确认换票凭证仍有效
        // 先锁授权记录，避免换票与撤权并发时签发已经撤销的权限
        const grant = await tx.userApplicationAuthorization.update({
          where: {
            id: authorizationId,
            scopes: { hasEvery: scopes }
          },
          data: { lastUsedAt: new Date() },
          select: { id: true, userId: true }
        })

        const now = new Date()

        if (isCode) {
          // 只有尚未使用且未过期的授权码才能被消费一次
          await tx.authorizationCode.update({
            where: {
              codeHash: credentialHash,
              usedAt: null,
              expiresAt: { gt: now }
            },
            data: { usedAt: now }
          })
        } else {
          // 拿到授权锁后，再确认刷新令牌仍然存在且有效
          await tx.applicationToken.findUniqueOrThrow({
            where: {
              tokenHash: credentialHash,
              type: 'refresh',
              expiresAt: { gt: now }
            },
            select: { id: true }
          })
        }

        // 5. 签发令牌，数据库保存令牌哈希和实际 scopes
        const accessToken = randomBytes(32).toString('base64url')
        const accessTokenLifetime = 3600

        await tx.applicationToken.create({
          data: {
            authorizationId: grant.id,
            tokenHash: createHash('sha256').update(accessToken).digest('hex'),
            type: 'access',
            scopes,
            expiresAt: new Date(now.getTime() + accessTokenLifetime * 1000)
          }
        })

        // 获批 offline_access 的授权码换票会发放刷新令牌
        let issuedRefreshToken: string | undefined
        if (isCode && scopes.includes('offline_access')) {
          issuedRefreshToken = randomBytes(32).toString('base64url')

          await tx.applicationToken.create({
            data: {
              authorizationId: grant.id,
              tokenHash: createHash('sha256')
                .update(issuedRefreshToken)
                .digest('hex'),
              type: 'refresh',
              scopes,
              expiresAt: new Date(now.getTime() + 30 * 24 * 3600_000)
            }
          })
        }

        // OIDC 授权码换票会额外签发 ID Token，客户端使用公钥验签
        let idToken: string | undefined
        if (isCode && scopes.includes('openid')) {
          const privateKey = createPrivateKey({
            key: Buffer.from(process.env.PRIVATE_KEY ?? '', 'base64'),
            format: 'der',
            type: 'pkcs8'
          })
          const issuer = (
            process.env.AUTH_CENTER_ORIGIN ?? 'http://localhost:3000'
          ).replace(/\/+$/, '')

          const iat = Math.floor(now.getTime() / 1000)
          const header = Buffer.from('{"alg":"RS256"}').toString('base64url')
          const profile = scopes.includes('profile')
            ? await tx.user.findUnique({
                where: { id: grant.userId },
                select: { username: true, avatarUpdatedAt: true }
              })
            : null
          const payload = Buffer.from(
            JSON.stringify({
              iss: issuer,
              sub: grant.userId,
              aud: clientId,
              iat,
              exp: iat + 300,
              ...(nonce !== null ? { nonce } : {}),
              ...(profile ? { preferred_username: profile.username } : {}),
              ...(profile?.avatarUpdatedAt
                ? { picture: `${issuer}/api/users/${grant.userId}/avatar` }
                : {})
            })
          ).toString('base64url')

          const input = `${header}.${payload}`
          const signature = sign('RSA-SHA256', Buffer.from(input), privateKey)
          idToken = `${input}.${signature.toString('base64url')}`
        }

        // 6. 返回本次签发的令牌和权限
        return NextResponse.json(
          {
            access_token: accessToken,
            token_type: 'Bearer',
            expires_in: accessTokenLifetime,
            scope: scopes.join(' '),
            refresh_token: issuedRefreshToken,
            // oidc专属，oauth返回是undefined，会被过滤
            id_token: idToken
          },
          { headers }
        )
      },
      { isolationLevel: 'ReadCommitted' }
    )
  } catch (error) {
    // 查不到有效凭证或所属授权时，Prisma 会抛出 P2025
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      return callbackError('invalid_grant')
    }
    return callbackError('server_error', 500)
  }
}

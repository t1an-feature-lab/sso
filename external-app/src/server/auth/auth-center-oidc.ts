import 'server-only'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import { User, type AuthCenterTokens } from '../models/user'
import { getSession } from './session'

function getAuthCenterIssuer(): string {
  return (process.env.AUTH_CENTER_ORIGIN ?? 'http://localhost:3000').replace(
    /\/+$/,
    ''
  )
}

export function getAuthCenterOIDCAuthorizationUrl(
  redirectUri: string,
  state: string,
  codeChallenge: string,
  nonce: string
): string {
  const clientId = process.env.AUTH_CENTER_OIDC_CLIENT_ID

  if (!clientId) {
    throw new Error('缺少 AUTH_CENTER_OIDC_CLIENT_ID')
  }

  const url = new URL('/oauth/authorize', getAuthCenterIssuer())

  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid profile',
    state,
    nonce,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256'
  }).toString()

  return url.toString()
}

export function validateAuthCenterOIDCIssuer(iss: string | null): void {
  // Auth Center 回调目前不附带 iss 参数，仅在存在时校验发行者是否一致
  if (iss !== null && iss !== getAuthCenterIssuer()) {
    throw new Error('Auth Center 授权服务器校验失败')
  }
}

export async function getAuthCenterOIDCIdentity(
  code: string,
  redirectUri: string,
  iss: string | null,
  codeVerifier: string,
  nonce: string
) {
  validateAuthCenterOIDCIssuer(iss)

  const clientId = process.env.AUTH_CENTER_OIDC_CLIENT_ID
  const clientSecret = process.env.AUTH_CENTER_OIDC_CLIENT_SECRET

  if (!clientId || !clientSecret) {
    throw new Error(
      '缺少 AUTH_CENTER_OIDC_CLIENT_ID 或 AUTH_CENTER_OIDC_CLIENT_SECRET'
    )
  }

  const issuer = getAuthCenterIssuer()
  const requestedAt = Date.now()

  const tokenResponse = await fetch(new URL('/oauth/token', issuer), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      code_verifier: codeVerifier
    }),
    cache: 'no-store',
    redirect: 'error'
  })

  if (!tokenResponse.ok) {
    throw new Error(`Auth Center 授权码交换失败，HTTP ${tokenResponse.status}`)
  }

  const token = await tokenResponse.json()
  if (!token?.access_token || typeof token.expires_in !== 'number') {
    throw new Error('Auth Center 未返回有效的 Access Token')
  }
  if (!token?.id_token) {
    throw new Error('Auth Center 未返回 ID Token')
  }

  const keys = createRemoteJWKSet(new URL('/.well-known/jwks.json', issuer))

  const { payload: user } = await jwtVerify<{
    sub: string
    nonce: string
    preferred_username?: string
    picture?: string
  }>(token.id_token, keys, {
    algorithms: ['RS256'],
    issuer,
    audience: clientId,
    requiredClaims: ['sub', 'exp', 'iat', 'nonce']
  }).catch(() => {
    throw new Error('Auth Center ID Token 校验失败')
  })

  if (
    user.nonce !== nonce ||
    (Array.isArray(user.aud) && user.aud.length !== 1)
  ) {
    throw new Error('Auth Center ID Token 校验失败')
  }

  if (typeof user.sub !== 'string' || !user.sub) {
    throw new Error('Auth Center 用户标识无效')
  }

  return {
    providerUserId: user.sub,
    username: user.preferred_username || user.sub,
    avatarUrl: user.picture || null,
    authCenterOIDCTokens: {
      accessToken: token.access_token,
      refreshToken: token.refresh_token ?? null,
      accessTokenExpiresAt: requestedAt + token.expires_in * 1000
    }
  }
}

export async function refreshAuthCenterOIDCTokens(
  refreshToken: string
): Promise<AuthCenterTokens> {
  const clientId = process.env.AUTH_CENTER_OIDC_CLIENT_ID
  const clientSecret = process.env.AUTH_CENTER_OIDC_CLIENT_SECRET

  if (!clientId || !clientSecret) {
    throw new Error(
      '缺少 AUTH_CENTER_OIDC_CLIENT_ID 或 AUTH_CENTER_OIDC_CLIENT_SECRET'
    )
  }

  const requestedAt = Date.now()

  const response = await fetch(new URL('/oauth/token', getAuthCenterIssuer()), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'refresh_token',
      refresh_token: refreshToken
    }),
    cache: 'no-store',
    redirect: 'error'
  })

  const token = await response.json().catch(() => null)

  if (
    !response.ok ||
    token?.error ||
    !token?.access_token ||
    typeof token.expires_in !== 'number'
  ) {
    throw new Error(
      token?.error === 'invalid_grant'
        ? 'Auth Center 授权已失效，请重新授权'
        : '刷新 Auth Center token 失败'
    )
  }

  return {
    accessToken: token.access_token,
    refreshToken: token.refresh_token ?? refreshToken,
    accessTokenExpiresAt: requestedAt + token.expires_in * 1000
  }
}

export async function getAuthCenterOIDCProfile() {
  const session = await getSession()

  if (!session) {
    return null
  }

  const user = await User.findByPk(session.userId)
  if (!user?.authCenterOIDCTokens?.accessToken) return null

  const issuer = getAuthCenterIssuer()
  let tokens = user.authCenterOIDCTokens

  let response = await fetch(new URL('/oauth/userinfo', issuer), {
    headers: {
      Authorization: `Bearer ${tokens.accessToken}`
    },
    cache: 'no-store',
    redirect: 'error'
  })

  if (response.status === 401) {
    if (!tokens.refreshToken) {
      throw new Error('请重新授权 Auth Center，以获取刷新令牌')
    }

    tokens = await refreshAuthCenterOIDCTokens(tokens.refreshToken)
    await user.update({ authCenterOIDCTokens: tokens })

    response = await fetch(new URL('/oauth/userinfo', issuer), {
      headers: {
        Authorization: `Bearer ${tokens.accessToken}`
      },
      cache: 'no-store',
      redirect: 'error'
    })
  }

  if (response.status === 401) {
    throw new Error('Auth Center 认证仍失败，请重新授权')
  }

  if (!response.ok) {
    throw new Error(`Auth Center UserInfo 请求失败：${response.status}`)
  }

  const profile = await response.json()

  if (
    typeof profile?.sub !== 'string' ||
    !profile.sub ||
    profile.sub !== user.providerUserId
  ) {
    throw new Error('Auth Center 用户身份不匹配')
  }

  return profile
}

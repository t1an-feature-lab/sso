import 'server-only'
import { User, type AuthCenterTokens } from '../models/user'
import { getSession } from './session'

function getAuthCenterIssuer(): string {
  return (process.env.AUTH_CENTER_ORIGIN ?? 'http://localhost:3000').replace(
    /\/+$/,
    ''
  )
}

export function getAuthCenterOAuthAuthorizationUrl(
  redirectUri: string,
  state: string,
  codeChallenge: string
): string {
  const clientId = process.env.AUTH_CENTER_OAUTH_CLIENT_ID

  if (!clientId) {
    throw new Error('缺少 AUTH_CENTER_OAUTH_CLIENT_ID')
  }

  const url = new URL('/oauth/authorize', getAuthCenterIssuer())

  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    prompt: 'select_account consent',
    scope: 'profile offline_access',
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256'
  }).toString()

  return url.toString()
}

export function validateAuthCenterOAuthIssuer(iss: string | null): void {
  // Auth Center 回调目前不附带 iss 参数，仅在存在时校验发行者是否一致
  if (iss !== null && iss !== getAuthCenterIssuer()) {
    throw new Error('Auth Center 授权服务器校验失败')
  }
}

export async function getAuthCenterOAuthIdentity(
  code: string,
  redirectUri: string,
  iss: string | null,
  codeVerifier: string
) {
  validateAuthCenterOAuthIssuer(iss)

  const clientId = process.env.AUTH_CENTER_OAUTH_CLIENT_ID
  const clientSecret = process.env.AUTH_CENTER_OAUTH_CLIENT_SECRET

  if (!clientId || !clientSecret) {
    throw new Error(
      '缺少 AUTH_CENTER_OAUTH_CLIENT_ID 或 AUTH_CENTER_OAUTH_CLIENT_SECRET'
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

  const authCenterOAuthTokens: AuthCenterTokens = {
    accessToken: token.access_token,
    refreshToken: token.refresh_token ?? null,
    accessTokenExpiresAt: requestedAt + token.expires_in * 1000
  }

  const userResponse = await fetch(new URL('/oauth/userinfo', issuer), {
    headers: {
      Authorization: `Bearer ${token.access_token}`
    },
    cache: 'no-store',
    redirect: 'error'
  })

  if (!userResponse.ok) {
    throw new Error(`获取 Auth Center 用户信息失败，HTTP ${userResponse.status}`)
  }

  const user = await userResponse.json()
  if (typeof user?.sub !== 'string' || !user.sub) {
    throw new Error('Auth Center 用户标识无效')
  }

  return {
    providerUserId: user.sub,
    username: user.preferred_username || user.sub,
    avatarUrl: user.picture || null,
    authCenterOAuthTokens
  }
}

export async function refreshAuthCenterOAuthTokens(
  refreshToken: string
): Promise<AuthCenterTokens> {
  const clientId = process.env.AUTH_CENTER_OAUTH_CLIENT_ID
  const clientSecret = process.env.AUTH_CENTER_OAUTH_CLIENT_SECRET

  if (!clientId || !clientSecret) {
    throw new Error(
      '缺少 AUTH_CENTER_OAUTH_CLIENT_ID 或 AUTH_CENTER_OAUTH_CLIENT_SECRET'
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

export async function getAuthCenterOAuthProfile() {
  const session = await getSession()

  if (!session) {
    return null
  }

  const user = await User.findByPk(session.userId)
  if (!user?.authCenterOAuthTokens?.accessToken) return null

  const issuer = getAuthCenterIssuer()
  let tokens = user.authCenterOAuthTokens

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

    tokens = await refreshAuthCenterOAuthTokens(tokens.refreshToken)
    await user.update({ authCenterOAuthTokens: tokens })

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

import { getCurrentSessionHash } from '@/server/auth'
import { db } from '@/server/db'
import { oauthScopes, oidcScopes } from '@/server/oauth/scope'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { createHash, randomBytes } from 'node:crypto'

export function GET(request: Request) {
  return authorize(new URL(request.url).searchParams)
}

export async function POST(request: Request) {
  return authorize(new URLSearchParams(await request.text()))
}

// 待处理授权请求的有效时长，单位是s
const requestTtl = 300

async function authorize(params: URLSearchParams) {
  // oauth规范：授权请求的参数不能重复
  if (new Set(params.keys()).size !== params.size) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 })
  }

  // 判断当前是新授权还是继续之前的授权，恢复授权请求表示用户刚登录回来
  if (params.has('request_id')) {
    const id = params.get('request_id')
    // 恢复授权的话只能是一个参数
    if (!id || params.size !== 1) {
      return NextResponse.json({ error: 'invalid_request' }, { status: 400 })
    }
    return resumeAuthorization(id)
  }

  // url params
  const clientId = params.get('client_id')
  const redirectUri = params.get('redirect_uri')
  const state = params.get('state')
  const responseType = params.get('response_type')
  const codeChallenge = params.get('code_challenge') ?? ''
  const codeChallengeMethod = params.get('code_challenge_method')
  const requestedScopes = [
    ...new Set((params.get('scope') ?? '').split(' ').filter(Boolean))
  ]
  const isOidc = requestedScopes.includes('openid')
  const prompts = (params.get('prompt') ?? '').split(' ').filter(Boolean)
  // OIDC 离线访问需要这次请求显式要求用户同意
  const scopes = isOidc && !prompts.includes('consent')
    ? requestedScopes.filter((scope) => scope !== 'offline_access')
    : requestedScopes
  const nonce = isOidc ? params.get('nonce') : null

  if (!clientId) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 })
  }

  const app = await db.application.findUnique({
    where: { clientId },
    select: { id: true, status: true, redirectUris: true }
  })

  // redirectUri在oauth可以省略，但是oidc规范不能省，以及oauth规定redirectUri可以是多个值
  if (!app || !redirectUri || !app.redirectUris.includes(redirectUri)) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 })
  }

  const callbackError = (error: string) => {
    const callback = new URL(redirectUri)
    callback.searchParams.set('error', error)
    // state需要原样返回
    if (state) callback.searchParams.set('state', state)
    return NextResponse.redirect(callback, 302)
  }

  // ================== 参数校验【开始】 ====================
  if (app.status !== 'active') {
    return callbackError('unauthorized_client')
  }
  // oauth和oidc的规范，response_type=code 表示这次授权完成后要返回授权码
  if (responseType !== 'code') {
    return callbackError(
      responseType ? 'unsupported_response_type' : 'invalid_request'
    )
  }
  // code_challenge_method必须是S256，然后code_challenge必须是43个base64url的字符
  if (
    codeChallengeMethod !== 'S256' ||
    !/^[A-Za-z0-9_-]{43}$/.test(codeChallenge)
  ) {
    return callbackError('invalid_request')
  }

  // 本次请求允许使用的 scope 白名单，有openid就按照oidc处理，没有就按照普通oauth处理
  const supportedScopes = new Set<string>(isOidc ? oidcScopes : oauthScopes)
  if (
    scopes.length === 0 ||
    scopes.some((scope) => !supportedScopes.has(scope))
  ) {
    return callbackError('invalid_scope')
  }

  // 允许的prompt
  const allowedPrompts = ['select_account', 'consent', 'none']
  if (
    prompts.some((prompt) => !allowedPrompts.includes(prompt)) ||
    (prompts.includes('none') && prompts.length > 1)
  ) {
    return callbackError('invalid_request')
  }
  // ================== 参数校验【结束】 ====================

  /**
   * 浏览器凭证，用来确认用户登录后或者切换账号后，还是之前的那个浏览器
   * - 发起授权时：服务端把 browserSecret 放进 HttpOnly Cookie，数据库只保存它的 SHA-256 哈希 browserHash
   * - 恢复授权时：浏览器自动带回 Cookie，服务端重新计算哈希，确认它和数据库里的记录匹配
   * 因为是oauth规范要求授权入口防止跨站请求伪造
   */
  const browserSecret = randomBytes(32).toString('base64url')
  const pending = await db.authorizationRequest.create({
    data: {
      applicationId: app.id,
      browserHash: createHash('sha256').update(browserSecret).digest('hex'),
      redirectUri,
      scopes,
      state,
      nonce,
      codeChallenge,
      prompts,
      expiresAt: new Date(Date.now() + requestTtl * 1000)
    },
    select: { id: true }
  })

  const query = new URLSearchParams({ request_id: pending.id })
  // 302状态码表示当前请求已处理，请用 GET 打开 Location 指定的地址
  const response = new NextResponse(null, {
    status: 302,
    headers: {
      // GET /oauth/authorize?request_id=abc
      Location: `/oauth/authorize?${query}`,
      'Cache-Control': 'no-store'
    }
  })

  response.cookies.set(`sso_oauth_${pending.id}`, browserSecret, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: requestTtl
  })

  return response
}

async function resumeAuthorization(id: string) {
  const cookieName = `sso_oauth_${id}`
  const browserSecret = (await cookies()).get(cookieName)?.value
  if (!browserSecret) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 })
  }

  const browserHash = createHash('sha256').update(browserSecret).digest('hex')
  const pending = await db.authorizationRequest.findFirst({
    where: {
      // 判断browserSecret是否一致
      browserHash,
      expiresAt: { gt: new Date() }
    },
    include: {
      application: { select: { status: true, redirectUris: true } }
    }
  })

  if (
    !pending ||
    pending.id !== id ||
    pending.application.status !== 'active' ||
    !pending.application.redirectUris.includes(pending.redirectUri)
  ) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 })
  }

  const sessionHash = await getCurrentSessionHash()
  const session = sessionHash && (await db.session.findFirst({
    where: { tokenHash: sessionHash, expiresAt: { gt: new Date() } },
    select: { tokenHash: true }
  }))
  const silent = pending.prompts.includes('none')
  const noStore = { 'Cache-Control': 'no-store' }
  const { redirectUri, state } = pending

  function finishAuthorization(param: 'code' | 'error', value: string) {
    const callback = new URL(redirectUri)
    callback.searchParams.delete(param === 'code' ? 'error' : 'code')
    callback.searchParams.set(param, value)
    if (state !== null) callback.searchParams.set('state', state)
    const response = NextResponse.redirect(callback, { status: 302, headers: noStore })
    response.cookies.delete(cookieName)
    return response
  }

  const sessionChanged = pending.sessionHash !== null && pending.sessionHash !== sessionHash
  if (silent && (!session || sessionChanged)) {
    const { count } = await db.authorizationRequest.deleteMany({
      where: {
        id: pending.id,
        browserHash,
        expiresAt: { gt: new Date() },
        application: { status: 'active', redirectUris: { has: pending.redirectUri } }
      }
    })
    if (count !== 1) {
      return NextResponse.json({ error: 'invalid_request' }, { status: 400 })
    }
    return finishAuthorization('error', 'login_required')
  }

  if (pending.sessionHash && (!session || sessionChanged)) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 })
  }

  const query = new URLSearchParams({ request_id: pending.id })

  // 用户未登录，到登录页，然后标记back地址
  if (!session || !sessionHash) {
    // /oauth/authorize?request_id=abc
    const next = `/oauth/authorize?${query}`
    return new NextResponse(null, {
      status: 302,
      headers: {
        ...noStore,
        // /login?next=%2Foauth%2Fauthorize%3Frequest_id%3Dabc
        Location: `/login?${new URLSearchParams({ next })}`
      }
    })
  }

  // 判断是否需要打开账号选择页面
  // pending.sessionHash 不存在，就会去select_account页面后，选择完账号，还会跳转到/oauth/anthorize接口
  // 用户确认账号后，选账号页的服务端先写入 sessionHash
  if (!pending.sessionHash && pending.prompts.includes('select_account')) {
    return new NextResponse(null, {
      status: 302,
      headers: { ...noStore, Location: `/oauth/select-account?${query}` }
    })
  }

  // 直接使用当前账号时，在进入权限确认前绑定会话
  // 上面说过如果指定prompt有select_account，就会强制去账号选择页面
  // 当前逻辑是如果用户登录了，就不会去select_account页面了，就不会再次跳转回到/oauth/authorize了
  if (!pending.sessionHash) {
    const { count } = await db.authorizationRequest.updateMany({
      where: {
        id: pending.id,
        browserHash,
        sessionHash: null,
        expiresAt: { gt: new Date() }
      },
      // sessionHash的值就是当前用户的token的hash
      data: { sessionHash }
    })
    if (count !== 1) {
      return NextResponse.json({ error: 'invalid_request' }, { status: 400 })
    }
  }

  // 如果没有强制要求去确认页，只有首次授权或申请新权限时需要同意。已授予本次权限时，可以跳过权限确认
  if (!pending.prompts.includes('consent')) {
    const outcome = await db.$transaction(async (tx) => {
      // 与授权确认页按相同顺序锁定请求和授权记录
      const [request] = await tx.$queryRaw<{ id: string }[]>`
        SELECT pending.id
        FROM authorization_requests AS pending
        JOIN applications AS app ON app.id = pending.application_id
        WHERE pending.id = ${pending.id}::uuid
          AND pending.browser_hash = ${browserHash}
          AND pending.session_hash = ${sessionHash}
          AND pending.expires_at > CURRENT_TIMESTAMP
          AND app.status = 'active'
          AND pending.redirect_uri = ANY(app.redirect_uris)
        FOR UPDATE OF pending
      `
      if (!request) return { type: 'invalid' } as const

      const activeSession = await tx.session.findFirst({
        where: { tokenHash: sessionHash, expiresAt: { gt: new Date() } },
        select: { userId: true }
      })
      if (!activeSession && !silent) return { type: 'invalid' } as const

      // 锁定授权记录，避免用户缩减权限时签发带已移除权限的授权码
      const [grant] = activeSession
        ? await tx.$queryRaw<{ id: string; scopes: string[] }[]>`
          SELECT id, COALESCE(scopes, ARRAY[]::text[]) AS scopes
          FROM user_application_authorizations
          WHERE application_id = ${pending.applicationId}::uuid
            AND user_id = ${activeSession.userId}::uuid
          FOR SHARE
        `
        : []
      const coveredGrant = grant && pending.scopes.every((scope) => grant.scopes.includes(scope)) ? grant : null
      if (!coveredGrant && !silent) return { type: 'consent' } as const

      const { count } = await tx.authorizationRequest.deleteMany({
        where: { id: request.id, expiresAt: { gt: new Date() } }
      })
      if (count !== 1) return { type: 'invalid' } as const
      if (!coveredGrant) {
        return { type: 'error', error: activeSession ? 'consent_required' : 'login_required' } as const
      }

      const code = randomBytes(32).toString('base64url')
      await tx.authorizationCode.create({
        data: {
          codeHash: createHash('sha256').update(code).digest('hex'),
          authorizationId: coveredGrant.id,
          redirectUri: pending.redirectUri,
          scopes: pending.scopes,
          nonce: pending.nonce,
          codeChallenge: pending.codeChallenge,
          expiresAt: new Date(Date.now() + 10 * 60_000)
        }
      })
      return { type: 'code', code } as const
    }, { isolationLevel: 'ReadCommitted' })

    if (outcome.type === 'invalid') {
      return NextResponse.json({ error: 'invalid_request' }, { status: 400 })
    }
    if (outcome.type === 'error') return finishAuthorization('error', outcome.error)
    if (outcome.type === 'code') return finishAuthorization('code', outcome.code)
  }

  return new NextResponse(null, {
    status: 302,
    headers: { ...noStore, Location: `/oauth/consent?${query}` }
  })
}

import { createHash, randomBytes } from 'node:crypto'

const clientId = '4640a6c6572a4a55f8745dbf7339e620' // 填写应用的 Client ID
const redirectUri = 'http://localhost:3002/api/auth/ac/callback' // 改成应用登记的完整回调地址

if (!clientId || !redirectUri) {
  console.error('请先在文件顶部填写 Client ID 和回调地址')
  process.exit(1)
}

function createAuthorizationUrl() {
  const verifier = randomBytes(32).toString('base64url')
  const url = new URL('http://localhost:3000/oauth/authorize')

  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid profile',
    prompt: 'select_account consent',
    state: randomBytes(16).toString('hex'),
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256'
  }).toString()

  return url
}

const url = createAuthorizationUrl()

try {
  const start = await fetch(url, {
    redirect: 'manual',
    signal: AbortSignal.timeout(10_000)
  })
  if (start.status !== 302) {
    throw new Error(`发起授权返回 HTTP ${start.status}，预期 302`)
  }

  const location = start.headers.get('location')
  if (!location) throw new Error('发起授权的响应缺少 Location')

  const resumeUrl = new URL(location, url)
  const requestId = resumeUrl.searchParams.get('request_id')
  if (resumeUrl.origin !== url.origin || resumeUrl.pathname !== url.pathname || !requestId) {
    const error = resumeUrl.searchParams.get('error')
    throw new Error(error ? `授权入口返回 ${error}` : '发起授权后没有返回 request_id')
  }

  const cookie = start.headers.getSetCookie()
    .find((value) => value.startsWith(`sso_oauth_${requestId}=`))
    ?.split(';', 1)[0]
  if (!cookie) throw new Error('发起授权的响应缺少授权 Cookie')
  console.log('通过：授权入口返回 302、request_id 和授权 Cookie')

  const resume = await fetch(resumeUrl, {
    redirect: 'manual',
    headers: { Cookie: cookie },
    signal: AbortSignal.timeout(10_000)
  })
  const loginLocation = resume.headers.get('location')
  if (resume.status !== 302 || !loginLocation) {
    throw new Error(`恢复授权返回 HTTP ${resume.status}，预期 302 跳转到登录页`)
  }

  const loginUrl = new URL(loginLocation, url)
  if (
    loginUrl.origin !== url.origin ||
    loginUrl.pathname !== '/login' ||
    loginUrl.searchParams.get('next') !== resumeUrl.pathname + resumeUrl.search
  ) {
    throw new Error('恢复授权后没有跳到带正确 next 参数的登录页')
  }

  console.log('通过：携带授权 Cookie 恢复请求，未登录时跳转到登录页')
  console.log(`浏览器测试地址：${createAuthorizationUrl().href}`)
} catch (error) {
  const causes = error.cause instanceof AggregateError ? error.cause.errors : [error.cause]
  if (causes.some((cause) => cause?.code === 'ECONNREFUSED')) {
    console.error(`测试失败：无法连接 ${url.origin}，请先启动 Auth Center`)
  } else {
    const codes = causes.map((cause) => cause?.code).filter(Boolean)
    console.error(`测试失败：${error.message}${codes.length ? `（${codes.join(', ')}）` : ''}`)
  }
  process.exitCode = 1
}

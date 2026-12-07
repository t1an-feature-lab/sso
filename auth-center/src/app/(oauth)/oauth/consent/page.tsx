import { Avatar } from '@astryxdesign/core/Avatar'
import { Center } from '@astryxdesign/core/Center'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Icon } from '@astryxdesign/core/Icon'
import { applicationIdenticon } from '@/common/application-identicon'
import { getOAuthScopeDetails } from '@/common/oauth-scope-details'
import { M3AuthCard } from '@/components/m3-auth-card'
import type { Prisma } from '@/generated/prisma/client'
import { getCurrentSessionHash, getCurrentUser } from '@/server/auth'
import { db } from '@/server/db'
import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { createHash, randomBytes } from 'node:crypto'
import type { ReactNode } from 'react'
import { ConsentActions } from './consent-actions'
import './consent.css'

export const metadata = {
  title: '确认应用权限 · Auth Center'
}

function ExchangeIcon() {
  return (
    <svg viewBox='0 0 20 20' width='18' height='18' fill='none' stroke='currentColor' strokeWidth='1.75' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
      <path d='M5 7h10' />
      <path d='m12.5 4.5 2.5 2.5-2.5 2.5' />
      <path d='M15 13H5' />
      <path d='m7.5 10.5-2.5 2.5 2.5 2.5' />
    </svg>
  )
}

function KeyScopeIcon() {
  return (
    <svg viewBox='0 0 20 20' width='18' height='18' fill='none' stroke='currentColor' strokeWidth='1.75' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
      <circle cx='7.5' cy='10' r='3.5' />
      <path d='M11 10h6' />
      <path d='M14.5 10v2.5' />
      <path d='M17 10v2' />
    </svg>
  )
}

function ProfileScopeIcon() {
  return (
    <svg viewBox='0 0 20 20' width='18' height='18' fill='none' stroke='currentColor' strokeWidth='1.75' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
      <circle cx='10' cy='6.75' r='3' />
      <path d='M4.25 16.25a5.75 5.75 0 0 1 11.5 0' />
    </svg>
  )
}

function EmailScopeIcon() {
  return (
    <svg viewBox='0 0 20 20' width='18' height='18' fill='none' stroke='currentColor' strokeWidth='1.75' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
      <circle cx='10' cy='10' r='2.75' />
      <path d='M12.75 10v.75a2.25 2.25 0 0 0 4.5 0V10a7.25 7.25 0 1 0-3.2 6.02' />
    </svg>
  )
}

function OfflineScopeIcon() {
  return (
    <svg viewBox='0 0 20 20' width='18' height='18' fill='none' stroke='currentColor' strokeWidth='1.75' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
      <path d='M16.5 9.5a6.5 6.5 0 0 0-11.2-4.4L3.5 7' />
      <path d='M3.5 3.5V7H7' />
      <path d='M3.5 10.5a6.5 6.5 0 0 0 11.2 4.4l1.8-1.9' />
      <path d='M16.5 16.5V13H13' />
    </svg>
  )
}

function DefaultScopeIcon() {
  return (
    <svg viewBox='0 0 20 20' width='18' height='18' fill='none' stroke='currentColor' strokeWidth='1.75' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
      <path d='M10 2.75 4 5.25v4.5c0 3.72 2.55 6.95 6 7.75 3.45-.8 6-4.03 6-7.75v-4.5l-6-2.5Z' />
      <path d='m7.5 10 1.75 1.75 3.5-3.5' />
    </svg>
  )
}

interface ScopeMeta {
  title: string
  description: string
  icon: ReactNode
}

const scopeIcons: Record<string, ReactNode> = {
  openid: <KeyScopeIcon />,
  profile: <ProfileScopeIcon />,
  email: <EmailScopeIcon />,
  offline_access: <OfflineScopeIcon />
}

function getScopeMeta(scope: string): ScopeMeta {
  return {
    ...getOAuthScopeDetails(scope),
    icon: Object.hasOwn(scopeIcons, scope) ? scopeIcons[scope] : <DefaultScopeIcon />
  }
}

// 页面打开和表单提交时都检查同一笔授权请求
async function getAuthorizationRequest(
  id: string,
  tx: Prisma.TransactionClient = db
) {
  const browserSecret = (await cookies()).get(`sso_oauth_${id}`)?.value
  if (!browserSecret) return null

  const pending = await tx.authorizationRequest.findFirst({
    where: {
      browserHash: createHash('sha256').update(browserSecret).digest('hex'),
      expiresAt: { gt: new Date() }
    },
    include: {
      application: {
        select: { id: true, name: true, status: true, redirectUris: true, logoUpdatedAt: true }
      }
    }
  })

  if (
    !pending ||
    pending.id !== id ||
    pending.application.status !== 'active' ||
    !pending.application.redirectUris.includes(pending.redirectUri) ||
    pending.prompts.includes('none')
  ) {
    return null
  }

  return pending
}

export default async function ConsentPage({
  searchParams
}: {
  searchParams: Promise<{ request_id?: string | string[] }>
}) {
  const { request_id: id } = await searchParams
  if (typeof id !== 'string' || !id) notFound()

  const pending = await getAuthorizationRequest(id)
  const user = await getCurrentUser()
  const sessionHash = await getCurrentSessionHash()

  // authorize 或账号选择页已经绑定会话，这里只允许该会话继续
  if (
    !pending ||
    !user ||
    !sessionHash ||
    pending.sessionHash !== sessionHash
  ) {
    return (
      <main>
        <Center
          minHeight='100dvh'
          padding={4}
        >
          <EmptyState
            icon={
              <Icon
                icon='clock'
                size='lg'
              />
            }
            title='授权请求已失效'
            description='请返回应用，重新发起授权'
            headingLevel={1}
          />
        </Center>
      </main>
    )
  }

  const requestId = pending.id
  const query = new URLSearchParams({ request_id: requestId })
  const consentPath = `/oauth/consent?${query}`

  async function submitConsent(formData: FormData) {
    'use server'

    const decision = formData.get('decision')
    if (decision !== 'allow' && decision !== 'deny') notFound()

    const currentSessionHash = await getCurrentSessionHash()
    if (!currentSessionHash) redirect(consentPath)

    const destination = await db.$transaction(async (tx) => {
      const currentRequest = await getAuthorizationRequest(requestId, tx)
      if (
        !currentRequest ||
        currentRequest.sessionHash !== currentSessionHash
      ) {
        return null
      }

      // Cookie 里的会话还要在数据库中有效
      const session = await tx.session.findFirst({
        where: {
          tokenHash: currentSessionHash,
          expiresAt: { gt: new Date() }
        },
        select: { userId: true }
      })
      if (!session) return null

      const selected = formData.getAll('scope')
      if (
        decision === 'allow' &&
        selected.some(
          (scope) =>
            typeof scope !== 'string' ||
            scope === 'openid' ||
            !currentRequest.scopes.includes(scope)
        )
      ) {
        return null
      }

      // 先消费待处理请求，同一笔请求只能同意或拒绝一次
      const { count } = await tx.authorizationRequest.deleteMany({
        where: {
          id: currentRequest.id,
          sessionHash: currentSessionHash,
          expiresAt: { gt: new Date() }
        }
      })
      if (count !== 1) return null

      const callback = new URL(currentRequest.redirectUri)
      if (currentRequest.state !== null) {
        callback.searchParams.set('state', currentRequest.state)
      }

      if (decision === 'deny') {
        callback.searchParams.delete('code')
        callback.searchParams.set('error', 'access_denied')
        return callback.toString()
      }

      // OIDC 登录保留 openid，其余权限以本次勾选为准
      const scopes = currentRequest.scopes.filter(
        (scope) => scope === 'openid' || selected.includes(scope)
      )

      const key = {
        applicationId: currentRequest.applicationId,
        userId: session.userId
      }

      // 首次授权创建记录，已有记录则合并历史批准和本次批准的权限
      const { count: created } =
        await tx.userApplicationAuthorization.createMany({
          data: { ...key, scopes },
          skipDuplicates: true
        })

      // 与权限缩减互斥，基于锁定后的当前权限合并本次批准的权限
      const [grant] = await tx.$queryRaw<{ id: string; scopes: string[] }[]>`
        SELECT id, COALESCE(scopes, ARRAY[]::text[]) AS scopes
        FROM user_application_authorizations
        WHERE application_id = ${key.applicationId}::uuid
          AND user_id = ${key.userId}::uuid
        FOR UPDATE
      `
      if (!grant) throw new Error('Authorization grant disappeared before approval')

      if (!created) {
        await tx.userApplicationAuthorization.update({
          where: { id: grant.id },
          data: {
            scopes: [...new Set([...grant.scopes, ...scopes])],
            authorizedAt: new Date()
          }
        })
      }

      const code = randomBytes(32).toString('base64url')

      await tx.authorizationCode.create({
        data: {
          codeHash: createHash('sha256').update(code).digest('hex'),
          authorizationId: grant.id,
          redirectUri: currentRequest.redirectUri,
          scopes,
          nonce: currentRequest.nonce,
          codeChallenge: currentRequest.codeChallenge,
          expiresAt: new Date(Date.now() + 10 * 60_000)
        }
      })

      callback.searchParams.delete('error')
      callback.searchParams.set('code', code)
      return callback.toString()
    }, { isolationLevel: 'ReadCommitted' })

    if (!destination) redirect(consentPath)

    // 事务成功后再清 Cookie 和跳转
    const cookieStore = await cookies()
    cookieStore.delete(`sso_oauth_${requestId}`)
    redirect(destination)
  }

  const fallbackLogoUrl = applicationIdenticon(pending.application.id)
  const appLogoUrl = pending.application.logoUpdatedAt
    ? `/api/applications/${pending.application.id}/logo?request_id=${encodeURIComponent(requestId)}&v=${pending.application.logoUpdatedAt.getTime()}`
    : fallbackLogoUrl

  return (
    <M3AuthCard
      leading={
        <div
          className='consent-connection'
          aria-hidden='true'
        >
          <span className='consent-avatar-frame'>
            <Avatar
              src={appLogoUrl}
              fallbackSrc={fallbackLogoUrl}
              name={pending.application.name}
              size={48}
              shape='circle'
              tooltip={false}
            />
          </span>
          <span className='consent-connector'>
            <ExchangeIcon />
          </span>
          <span className='consent-avatar-frame'>
            <Avatar
              src={user.avatarUrl || undefined}
              name={user.username}
              size={48}
              shape='circle'
              tooltip={false}
            />
          </span>
        </div>
      }
      title='确认应用权限'
      titleId='consent-title'
      subtitle={
        <p className='login-subtitle'>
          <span className='login-destination'>{pending.application.name}</span>
          {' 请求使用你的账号'}
        </p>
      }
    >
      <form
        action={submitConsent}
        aria-labelledby='consent-title'
        className='consent-form'
      >
        {pending.scopes.length > 0 ? (
          <fieldset className='consent-fieldset'>
            <legend className='consent-legend'>应用申请的权限</legend>

            <ul className='consent-scope-list'>
              {pending.scopes.map((scope) => {
                const meta = getScopeMeta(scope)
                return (
                  <li
                    key={scope}
                    className='consent-scope-item'
                  >
                    {scope === 'openid' ? (
                      <div className='consent-scope-row'>
                        <span className='consent-scope-icon'>{meta.icon}</span>
                        <span className='consent-scope-copy'>
                          <span className='consent-scope-title'>{meta.title}</span>
                          <span className='consent-scope-desc'>{meta.description}</span>
                        </span>
                        <span className='consent-required-badge'>登录所需</span>
                      </div>
                    ) : (
                      <label className='consent-scope-row consent-scope-option'>
                        <span className='consent-scope-icon'>{meta.icon}</span>
                        <span className='consent-scope-copy'>
                          <span className='consent-scope-title'>{meta.title}</span>
                          <span className='consent-scope-desc'>{meta.description}</span>
                        </span>
                        <input
                          type='checkbox'
                          name='scope'
                          value={scope}
                          defaultChecked
                          className='consent-checkbox'
                        />
                      </label>
                    )}
                  </li>
                )
              })}
            </ul>
          </fieldset>
        ) : (
          <div className='consent-empty'>此应用未申请额外权限</div>
        )}

        <p className='consent-footnote'>授权后可随时在个人控制台管理或撤销权限</p>

        <ConsentActions />
      </form>
    </M3AuthCard>
  )
}

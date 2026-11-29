import { Avatar } from '@astryxdesign/core/Avatar'
import { Center } from '@astryxdesign/core/Center'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Icon } from '@astryxdesign/core/Icon'
import { M3AuthCard } from '@/components/m3-auth-card'
import { getCurrentSessionHash, getCurrentUser } from '@/server/auth'
import { db } from '@/server/db'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { createHash } from 'node:crypto'
import { AccountPickerButton } from './account-picker-button'
import './select-account.css'

export const metadata = {
  title: '选择账号 · Auth Center'
}

function UserCircleIcon() {
  return (
    <svg viewBox='0 0 24 24' width='22' height='22' fill='none' stroke='currentColor' strokeWidth='1.6' aria-hidden='true'>
      <circle cx='12' cy='12' r='9' />
      <circle cx='12' cy='9.5' r='3' />
      <path d='M6.5 18.2a6.2 6.2 0 0 1 11 0' strokeLinecap='round' />
    </svg>
  )
}

// 页面和提交时都要检查这笔授权请求
async function getAuthorizationRequest(id: string) {
  const browserSecret = (await cookies()).get(`sso_oauth_${id}`)?.value
  if (!browserSecret) return null

  const pending = await db.authorizationRequest.findFirst({
    where: {
      browserHash: createHash('sha256').update(browserSecret).digest('hex'),
      expiresAt: { gt: new Date() }
    },
    include: {
      application: {
        select: { name: true, status: true, redirectUris: true }
      }
    }
  })

  if (
    !pending ||
    pending.id !== id ||
    pending.application.status !== 'active' ||
    !pending.application.redirectUris.includes(pending.redirectUri) ||
    !pending.prompts.includes('select_account') ||
    pending.prompts.includes('none')
  ) {
    return null
  }

  return pending
}

export default async function SelectAccountPage({
  searchParams
}: {
  searchParams: Promise<{ request_id?: string | string[] }>
}) {
  const { request_id: id } = await searchParams
  if (typeof id !== 'string' || !id) notFound()

  const pending = await getAuthorizationRequest(id)
  if (!pending) {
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
  const authorizePath = `/oauth/authorize?${query}`
  const pickerPath = `/oauth/select-account?${query}`

  // 已经选过账号，交回 authorize 继续处理
  if (pending.sessionHash) redirect(authorizePath)

  const user = await getCurrentUser()
  const sessionHash = await getCurrentSessionHash()

  if (!user || !sessionHash) {
    redirect(`/login?${new URLSearchParams({ next: authorizePath })}`)
  }

  // 保存页面显示时的会话指纹，防止旧页面误确认后来切换的账号
  const displayedSession = createHash('sha256')
    .update(sessionHash)
    .digest('hex')

  async function continueWithCurrentAccount() {
    'use server'

    const currentRequest = await getAuthorizationRequest(requestId)
    if (!currentRequest) redirect(pickerPath)
    if (currentRequest.sessionHash) redirect(authorizePath)

    const currentUser = await getCurrentUser()
    const currentSessionHash = await getCurrentSessionHash()
    if (!currentUser || !currentSessionHash) redirect(pickerPath)

    const currentSession = createHash('sha256')
      .update(currentSessionHash)
      .digest('hex')

    // 会话已经换了，重新显示当前账号，让用户再确认一次
    if (currentSession !== displayedSession) redirect(pickerPath)

    const { count } = await db.authorizationRequest.updateMany({
      where: {
        id: currentRequest.id,
        sessionHash: null,
        expiresAt: { gt: new Date() }
      },
      data: { sessionHash: currentSessionHash }
    })

    if (count !== 1) redirect(pickerPath)

    redirect(authorizePath)
  }

  const switchAccountPath = `/login?${new URLSearchParams({
    mode: 'switch-account',
    next: pickerPath
  })}`

  const accountSecondary = user.phone || (user.role === 'admin' ? '管理员账号' : '')

  return (
    <M3AuthCard
      title='选择账号'
      titleId='select-account-title'
      subtitle={
        <p className='login-subtitle'>
          继续前往 <span className='login-destination'>{pending.application.name}</span>
        </p>
      }
    >
      <ul className='account-picker-list'>
        <li className='account-picker-row'>
          <form
            action={continueWithCurrentAccount}
            aria-labelledby='select-account-title'
            className='account-picker-form'
          >
            <AccountPickerButton>
              <span className='account-picker-leading'>
                <Avatar
                  src={user.avatarUrl || undefined}
                  name={user.username}
                  size={32}
                  tooltip={false}
                />
              </span>
              <span className='account-picker-meta'>
                <span className='account-picker-name'>{user.username}</span>
                {accountSecondary && <span className='account-picker-sub'>{accountSecondary}</span>}
              </span>
            </AccountPickerButton>
          </form>
        </li>
        <li className='account-picker-row'>
          <Link href={switchAccountPath} className='account-picker-item'>
            <span className='account-picker-leading'>
              <UserCircleIcon />
            </span>
            <span className='account-picker-name'>使用其他账号</span>
          </Link>
        </li>
      </ul>
    </M3AuthCard>
  )
}

'use client'

import { useEffect, useState, type MouseEvent } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { VStack } from '@astryxdesign/core/Layout'
import type { Provider } from '@/common/provider'
import { useAppToast } from '@/components/app-toast'

export default function LoginButtons() {
  const toast = useAppToast()
  const [loadingProvider, setLoadingProvider] = useState<Provider | null>(null)

  useEffect(() => {
    const url = new URL(window.location.href)
    const message = url.searchParams.get('loginError')

    if (!message) return

    // 先消费结果，避免刷新或开发模式重复触发提示
    url.searchParams.delete('loginError')
    window.history.replaceState(window.history.state, '', url.toString())

    toast({ type: 'error', body: message })
  }, [toast])

  useEffect(() => {
    const resetLoading = () => setLoadingProvider(null)
    window.addEventListener('pageshow', resetLoading)
    return () => window.removeEventListener('pageshow', resetLoading)
  }, [])

  function handleLogin(event: MouseEvent<HTMLButtonElement>, provider: Provider) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }

    setLoadingProvider(provider)
  }

  const googleIconFill = (brand: string) =>
    loadingProvider === 'google' ? 'currentColor' : brand

  const renderAuthCenterIcon = (provider: Provider) => {
    const isLoading = loadingProvider === provider
    return (
      <svg viewBox='2 1 20 22' width={16} height={16} aria-hidden='true'>
        <path
          d='M12 2 3.75 5v6c0 5.05 3.52 9.45 8.25 10.5 4.73-1.05 8.25-5.45 8.25-10.5V5L12 2Z'
          fill={isLoading ? 'currentColor' : 'light-dark(#225bff, #8ab4f8)'}
        />
        <circle
          cx='12'
          cy='9.6'
          r='2.25'
          fill={isLoading ? 'currentColor' : 'light-dark(#fff, #17284a)'}
        />
        <path
          d='M10.85 11.2h2.3l.4 4.1h-3.1l.4-4.1Z'
          fill={isLoading ? 'currentColor' : 'light-dark(#fff, #17284a)'}
        />
      </svg>
    )
  }

  return (
    <VStack
      gap={3}
      hAlign='stretch'
    >
      <Button
        as='a'
        // 核心：点击a link跳转页面
        href='/api/auth/github/login'
        isLoading={loadingProvider === 'github'}
        isDisabled={loadingProvider !== null && loadingProvider !== 'github'}
        onClick={(event) => handleLogin(event, 'github')}
        label='Login with GitHub'
        variant='secondary'
        size='lg'
        icon={
          <svg
            viewBox='0 0 24 24'
            fill='currentColor'
            width={16}
            height={16}
            aria-hidden='true'
          >
            <path d='M12 .297C5.37.297 0 5.67 0 12.297c0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.043-1.61-4.043-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.09-.745.083-.729.083-.729 1.205.084 1.838 1.237 1.838 1.237 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23a11.52 11.52 0 0 1 3-.404c1.02.005 2.045.138 3 .404 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12' />
          </svg>
        }
      />
      <Button
        as='a'
        href='/api/auth/google/login'
        isLoading={loadingProvider === 'google'}
        isDisabled={loadingProvider !== null && loadingProvider !== 'google'}
        onClick={(event) => handleLogin(event, 'google')}
        label='Login with Google'
        variant='secondary'
        size='lg'
        icon={
          <svg
            viewBox='0 0 24 24'
            fill='currentColor'
            width={16}
            height={16}
            aria-hidden='true'
          >
            <path
              d='M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z'
              fill={googleIconFill('#4285F4')}
            />
            <path
              d='M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z'
              fill={googleIconFill('#34A853')}
            />
            <path
              d='M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z'
              fill={googleIconFill('#FBBC05')}
            />
            <path
              d='M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z'
              fill={googleIconFill('#EA4335')}
            />
          </svg>
        }
      />
      <Button
        as='a'
        href='/api/auth/auth-center-oauth/login'
        isLoading={loadingProvider === 'auth-center-oauth'}
        isDisabled={loadingProvider !== null && loadingProvider !== 'auth-center-oauth'}
        onClick={(event) => handleLogin(event, 'auth-center-oauth')}
        label='Login with Auth Center OAuth'
        variant='secondary'
        size='lg'
        icon={renderAuthCenterIcon('auth-center-oauth')}
      />
      <Button
        as='a'
        href='/api/auth/auth-center-oidc/login'
        isLoading={loadingProvider === 'auth-center-oidc'}
        isDisabled={loadingProvider !== null && loadingProvider !== 'auth-center-oidc'}
        onClick={(event) => handleLogin(event, 'auth-center-oidc')}
        label='Login with Auth Center OIDC'
        variant='secondary'
        size='lg'
        icon={renderAuthCenterIcon('auth-center-oidc')}
      />
    </VStack>
  )
}

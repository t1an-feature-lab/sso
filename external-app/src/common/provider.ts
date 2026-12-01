export const providers = ['github', 'google', 'auth-center-oauth', 'auth-center-oidc'] as const

export type Provider = (typeof providers)[number]

export function getProvider(value: string): Provider {
  const provider = providers.find((name) => name === value)
  if (!provider) throw new Error('不支持的登录方式')
  return provider
}

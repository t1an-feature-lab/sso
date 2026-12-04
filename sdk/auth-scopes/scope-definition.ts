export type ScopeDefinition = {
  name: string
  description: string
  group: string
  supportedIdentities: readonly ('user' | 'app')[]
  defaultRequireApproval?: boolean
}

export type AppScopes = Record<string, ScopeDefinition>

export type AppScopeKey<T extends AppScopes> = keyof T
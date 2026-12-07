export type ScopeRoute =
  | string
  | {
      method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
      path: string
      summary?: string
    }

export type ScopeDefinition = {
  name: string
  description: string
  group: string
  supportedIdentities: readonly ('user' | 'app')[]
  routes?: readonly ScopeRoute[]
}

export type AppScopes = Record<string, ScopeDefinition>

export type AppScopeKey<T extends AppScopes> = keyof T
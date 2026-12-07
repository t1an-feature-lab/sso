"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  buildScopeCatalog,
  deriveNamespacePrefix,
  getCatalogScopeByKey,
  INITIAL_INTERNAL_APPS,
  normalizePermissionGrants,
  normalizeScopeEndpoint,
  randomShortHash,
  type GitHubSyncCredential,
  type InternalApp,
  type InternalAppClientSecret,
  type ScopeIdentity,
} from "@/common/internal-apps-mock";

const STORAGE_KEY = "sso:admin:internal-apps:v10";

let appsState: InternalApp[] = INITIAL_INTERNAL_APPS;
let hydratedFromStorage = false;
const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function persist(nextApps: InternalApp[]) {
  appsState = nextApps;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextApps));
    } catch {
      // Ignore storage quota errors in demo mode
    }
  }
  emitChange();
}

function normalizeApp(app: InternalApp): InternalApp {
  return {
    ...app,
    namespacePrefix: app.namespacePrefix || deriveNamespacePrefix(app.appKey),
    tokenTtlMinutes: app.tokenTtlMinutes ?? 15,
    apiPathPrefix: app.apiPathPrefix || "/api",
    publicPaths: Array.isArray(app.publicPaths) ? app.publicPaths : ["/health"],
    trustedOrigins: Array.isArray(app.trustedOrigins) ? app.trustedOrigins : [app.baseUrl],
    scopeManifestPath: app.scopeManifestPath || "scopes.json",
    repoUrl: app.repoUrl || `https://github.com/org/${app.id}`,
    branchFilter: app.branchFilter || "main",
    publishedScopes: Array.isArray(app.publishedScopes)
      ? app.publishedScopes.map((scope) => ({
          ...scope,
          routes: Array.isArray(scope.routes)
            ? scope.routes.map((route) => normalizeScopeEndpoint(route))
            : [],
        }))
      : [],
    scopeSyncHistory: Array.isArray(app.scopeSyncHistory) ? app.scopeSyncHistory : [],
    clientSecrets: Array.isArray(app.clientSecrets) ? app.clientSecrets : [],
    syncCredentials: Array.isArray(app.syncCredentials) ? app.syncCredentials : [],
    activeSessions: Array.isArray(app.activeSessions) ? app.activeSessions : [],
    activeTokens: Array.isArray(app.activeTokens)
      ? app.activeTokens.map((token) => ({
          ...token,
          secretLastFour: token.secretLastFour || app.clientSecrets?.[0]?.lastFour || "0000",
        }))
      : [],
  };
}

function hydrateOnce() {
  if (hydratedFromStorage || typeof window === "undefined") return;
  hydratedFromStorage = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      const validApps = (parsed as InternalApp[]).filter(
        (item) =>
          item &&
          typeof item.baseUrl === "string" &&
          typeof item.appKey === "string" &&
          Boolean(item.permissions) &&
          Array.isArray(item.permissions.user) &&
          Array.isArray(item.permissions.app),
      );
      if (validApps.length > 0) {
        appsState = validApps.map(normalizeApp);
      }
    }
  } catch {
    // Ignore malformed local data and keep initial seed
  } finally {
    emitChange();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return appsState;
}

function getServerSnapshot() {
  return INITIAL_INTERNAL_APPS;
}

function getHydratedSnapshot() {
  return hydratedFromStorage;
}

function getServerHydratedSnapshot() {
  return false;
}

function updateAppById(id: string, updater: (app: InternalApp) => InternalApp) {
  const now = new Date().toISOString();
  persist(
    appsState.map((app) => (app.id === id ? { ...updater(app), updatedAt: now } : app)),
  );
}

export type CreateInternalAppInput = {
  name: string;
  appKey: string;
  description: string;
  baseUrl: string;
};

export type UpdateInternalAppConfigInput = {
  tokenTtlMinutes: number;
  apiPathPrefix: string;
  publicPaths: string[];
  baseUrl: string;
  trustedOrigins: string[];
};

export type CreateSyncCredentialInput = {
  name: string;
  type: GitHubSyncCredential["type"];
  subjectPattern?: string;
};

export function createApp(input: CreateInternalAppInput): InternalApp {
  const now = new Date().toISOString();
  const cleanKey = input.appKey.trim();
  const slugBase = cleanKey.replace(/^internal\./, "").replace(/[^a-z0-9-]/gi, "-").toLowerCase();
  const uniqueSuffix = appsState.some((item) => item.id === slugBase)
    ? `-${Date.now().toString(36).slice(-4)}`
    : "";
  const id = `${slugBase || "app"}${uniqueSuffix}`;
  const cleanBaseUrl = input.baseUrl.trim().replace(/\/+$/, "");
  const namespacePrefix = deriveNamespacePrefix(cleanKey);
  const secretTail = randomShortHash().slice(0, 4);

  const created: InternalApp = {
    id,
    appKey: cleanKey,
    namespacePrefix,
    name: input.name.trim(),
    description:
      input.description.trim() || "通过 Traefik ForwardAuth 与认证中心接入的内部子应用",
    status: "active",
    baseUrl: cleanBaseUrl,
    tokenTtlMinutes: 15,
    apiPathPrefix: "/api",
    publicPaths: ["/health"],
    trustedOrigins: [cleanBaseUrl],
    scopeManifestPath: "scopes.json",
    repoUrl: `https://github.com/org/${slugBase || id}`,
    branchFilter: "main",
    publishedScopes: [],
    scopeSyncHistory: [],
    permissions: {
      user: ["openid", "profile"],
      app: [],
    },
    clientSecrets: [
      {
        id: `sec-${id}-${Date.now().toString(36)}`,
        lastFour: secretTail,
        secretPreview: `ac_sec_${namespacePrefix.slice(0, 6)}_${randomShortHash()}${secretTail}`,
        createdBy: "admin",
        createdAt: now,
        lastUsedAt: null,
      },
    ],
    syncCredentials: [],
    activeSessions: [],
    activeTokens: [],
    createdAt: now,
    updatedAt: now,
  };

  persist([created, ...appsState]);
  return created;
}

export function updateAppConfig(id: string, input: UpdateInternalAppConfigInput) {
  updateAppById(id, (app) => ({
    ...app,
    ...input,
  }));
}

export function updateAppMeta(
  id: string,
  patch: Partial<Pick<InternalApp, "name" | "description" | "status">>,
) {
  updateAppById(id, (app) => ({
    ...app,
    ...patch,
  }));
}

export function toggleAppStatus(id: string) {
  updateAppById(id, (app) => ({
    ...app,
    status: app.status === "active" ? "disabled" : "active",
  }));
}

export function deleteApp(id: string) {
  persist(appsState.filter((app) => app.id !== id));
}

export function grantScopes(appId: string, identity: ScopeIdentity, keys: string[]) {
  if (keys.length === 0) return;
  const catalog = buildScopeCatalog(appsState);
  updateAppById(appId, (app) => ({
    ...app,
    permissions: normalizePermissionGrants(
      {
        ...app.permissions,
        [identity]: [...app.permissions[identity], ...keys],
      },
      catalog,
    ),
  }));
}

export function revokeScopes(appId: string, identity: ScopeIdentity, keys: string[]) {
  if (keys.length === 0) return;
  const keySet = new Set(keys);
  const catalog = buildScopeCatalog(appsState);
  updateAppById(appId, (app) => {
    const filtered = app.permissions[identity].filter((key) => {
      if (!keySet.has(key)) return true;
      if (identity === "user" && getCatalogScopeByKey(key, catalog)?.isRequiredForUser) {
        return true;
      }
      return false;
    });
    return {
      ...app,
      permissions: normalizePermissionGrants(
        {
          ...app.permissions,
          [identity]: filtered,
        },
        catalog,
      ),
    };
  });
}

export type UpdateCiCdConfigInput = {
  repoUrl: string;
  branchFilter: string;
  scopeManifestPath: string;
};

export function updateCiCdConfig(appId: string, input: UpdateCiCdConfigInput) {
  const cleanedPath = input.scopeManifestPath.trim().replace(/^\/+/, "");
  const cleanedRepo = input.repoUrl.trim().replace(/\/+$/, "");
  const cleanedBranch = input.branchFilter.trim() || "main";
  if (!cleanedPath || !cleanedRepo) return;
  updateAppById(appId, (app) => ({
    ...app,
    repoUrl: cleanedRepo,
    branchFilter: cleanedBranch,
    scopeManifestPath: cleanedPath,
  }));
}

export function createClientSecret(appId: string): InternalAppClientSecret {
  const now = new Date().toISOString();
  const tail = randomShortHash().slice(0, 4);
  const appPrefix =
    appsState
      .find((item) => item.id === appId)
      ?.namespacePrefix.slice(0, 6) || appId.slice(0, 6);

  const created: InternalAppClientSecret = {
    id: `sec-${Date.now().toString(36)}`,
    lastFour: tail,
    secretPreview: `ac_sec_${appPrefix}_${randomShortHash()}${randomShortHash()}${tail}`,
    createdBy: "admin",
    createdAt: now,
    lastUsedAt: null,
  };

  updateAppById(appId, (app) => ({
    ...app,
    clientSecrets: [created, ...app.clientSecrets],
  }));
  return created;
}

export function deleteClientSecret(appId: string, secretId: string) {
  updateAppById(appId, (app) => ({
    ...app,
    clientSecrets: app.clientSecrets.filter((secret) => secret.id !== secretId),
  }));
}

export function createSyncCredential(
  appId: string,
  input: CreateSyncCredentialInput,
): GitHubSyncCredential {
  const now = new Date().toISOString();
  const tail = randomShortHash().slice(0, 4);
  const appPrefix =
    appsState
      .find((item) => item.id === appId)
      ?.namespacePrefix.slice(0, 6) || appId.slice(0, 6);

  const created: GitHubSyncCredential = {
    id: `cred-${Date.now().toString(36)}`,
    name: input.name.trim(),
    type: input.type,
    subjectPattern: input.type === "oidc_federation" ? input.subjectPattern?.trim() : undefined,
    tokenLastFour: input.type === "deploy_token" ? tail : undefined,
    secretPreview:
      input.type === "deploy_token"
        ? `ac_sync_${appPrefix}_${randomShortHash()}${tail}`
        : undefined,
    lastUsedAt: null,
    expiresAt: input.type === "deploy_token" ? "2027-12-01T00:00:00+08:00" : null,
    createdAt: now,
  };

  updateAppById(appId, (app) => ({
    ...app,
    syncCredentials: [created, ...app.syncCredentials],
  }));
  return created;
}

export function revokeSyncCredential(appId: string, credentialId: string) {
  updateAppById(appId, (app) => ({
    ...app,
    syncCredentials: app.syncCredentials.filter((credential) => credential.id !== credentialId),
  }));
}

export function revokeUserSession(appId: string, sessionId: string) {
  const targetApp = appsState.find((app) => app.id === appId);
  const targetSession = targetApp?.activeSessions.find((session) => session.id === sessionId);
  if (!targetSession) return;

  const now = new Date().toISOString();
  persist(
    appsState.map((app) => {
      const hasMatchingSession = app.activeSessions.some(
        (session) =>
          session.id === sessionId ||
          (session.userId === targetSession.userId &&
            session.sessionMask === targetSession.sessionMask),
      );
      if (!hasMatchingSession) return app;
      return {
        ...app,
        activeSessions: app.activeSessions.filter(
          (session) =>
            session.id !== sessionId &&
            !(
              session.userId === targetSession.userId &&
              session.sessionMask === targetSession.sessionMask
            ),
        ),
        updatedAt: now,
      };
    }),
  );
}

export function revokeAllUserSessions(appId: string) {
  const targetApp = appsState.find((app) => app.id === appId);
  if (!targetApp || targetApp.activeSessions.length === 0) return;

  const sharedPairs = new Set(
    targetApp.activeSessions.map((session) => `${session.userId}:${session.sessionMask}`),
  );
  const now = new Date().toISOString();

  persist(
    appsState.map((app) => {
      if (app.id === appId) {
        return {
          ...app,
          activeSessions: [],
          updatedAt: now,
        };
      }
      const nextSessions = app.activeSessions.filter(
        (session) => !sharedPairs.has(`${session.userId}:${session.sessionMask}`),
      );
      if (nextSessions.length === app.activeSessions.length) return app;
      return {
        ...app,
        activeSessions: nextSessions,
        updatedAt: now,
      };
    }),
  );
}

export function revokeAppToken(appId: string, tokenId: string) {
  updateAppById(appId, (app) => ({
    ...app,
    activeTokens: app.activeTokens.filter((token) => token.id !== tokenId),
  }));
}

export function revokeAllAppTokens(appId: string) {
  updateAppById(appId, (app) => ({
    ...app,
    activeTokens: [],
  }));
}

export function resetDemoData() {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage clear errors
    }
  }
  appsState = INITIAL_INTERNAL_APPS;
  emitChange();
}

export function useInternalAppsStore() {
  const apps = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const hydrated = useSyncExternalStore(
    subscribe,
    getHydratedSnapshot,
    getServerHydratedSnapshot,
  );

  useEffect(() => {
    hydrateOnce();
  }, []);

  return {
    apps,
    hydrated,
    getAppById: (id: string) => apps.find((app) => app.id === id),
    createApp,
    updateAppConfig,
    updateAppMeta,
    toggleAppStatus,
    deleteApp,
    grantScopes,
    revokeScopes,
    updateCiCdConfig,
    createClientSecret,
    deleteClientSecret,
    createSyncCredential,
    revokeSyncCredential,
    revokeUserSession,
    revokeAllUserSessions,
    revokeAppToken,
    revokeAllAppTokens,
    resetDemoData,
  };
}

"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  bumpPatchVersion,
  getCatalogScopeByKey,
  INITIAL_INTERNAL_APPS,
  normalizePermissionGrants,
  randomShortHash,
  type CiCdCredential,
  type CiCdWebhookConfig,
  type InternalApp,
  type ScopeIdentity,
  type SsoAuthMode,
} from "@/common/internal-apps-mock";

const STORAGE_KEY = "sso:admin:internal-apps:v5";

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
    deployment: {
      ...app.deployment,
      autoSync: app.deployment.autoSync ?? true,
    },
    cicd: {
      ...app.cicd,
      webhook: {
        ...app.cicd.webhook,
        autoSync: app.cicd.webhook.autoSync ?? true,
        requireApproval: app.cicd.webhook.requireApproval ?? true,
      },
    },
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
          Boolean(item.deployment) &&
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
  authMode: SsoAuthMode;
  baseUrl: string;
};

export type UpdateInternalAppConfigInput = {
  authMode: SsoAuthMode;
  sessionMaxAgeMinutes: number;
  autoProvisionUser: boolean;
  requireMfaForAdmin: boolean;
  trustedOrigins: string[];
  baseUrl: string;
  callbackPath: string;
  logoutWebhookUrl: string;
};

export type CreateCredentialInput = {
  name: string;
  type: CiCdCredential["type"];
  provider: CiCdCredential["provider"];
  subjectPattern?: string;
  scopes: string[];
};

export function createApp(input: CreateInternalAppInput): InternalApp {
  const now = new Date().toISOString();
  const slugBase = input.appKey.replace(/^internal\./, "").replace(/[^a-z0-9-]/gi, "-").toLowerCase();
  const uniqueSuffix = appsState.some((item) => item.id === slugBase) ? `-${Date.now().toString(36).slice(-4)}` : "";
  const id = `${slugBase || "app"}${uniqueSuffix}`;
  const cleanBaseUrl = input.baseUrl.trim().replace(/\/+$/, "");
  const commitHash = randomShortHash();

  const created: InternalApp = {
    id,
    appKey: input.appKey.trim(),
    name: input.name.trim(),
    description: input.description.trim() || "通过 Auth Center 统一身份认证与权限编排接入的内部子应用",
    status: "active",
    authMode: input.authMode,
    sessionMaxAgeMinutes: 480,
    autoProvisionUser: true,
    requireMfaForAdmin: true,
    trustedOrigins: [cleanBaseUrl],
    baseUrl: cleanBaseUrl,
    callbackPath: "/api/auth/sso/callback",
    logoutWebhookUrl: `${cleanBaseUrl}/api/auth/sso/logout`,
    deployment: {
      configVersion: "v0.1.0",
      commitHash,
      syncStatus: "synced",
      autoSync: true,
      lastSyncedAt: now,
      lastSyncedBy: "admin",
      pendingChangesCount: 0,
    },
    permissions: {
      user: ["openid", "profile"],
      app: [],
    },
    cicd: {
      webhook: {
        enabled: false,
        repoUrl: `https://git.internal.local/platform/${slugBase || id}`,
        configPath: "auth-center.yaml",
        branchFilter: "main",
        webhookUrl: `https://auth.internal.local/api/internal-apps/${id}/cicd/webhook`,
        signingSecret: `whsec_${id.replace(/[^a-z0-9]/g, "")}_${randomShortHash()}`,
        autoSync: true,
        requireApproval: true,
        lastDeliveryAt: null,
        lastDeliveryStatus: null,
      },
      credentials: [],
      releases: [
        {
          id: `rel-${id}-${Date.now()}`,
          version: "v0.1.0",
          trigger: "manual",
          status: "succeeded",
          operator: "admin",
          commitHash,
          summary: "初始化子应用基础配置与默认 Scopes",
          createdAt: now,
          durationSeconds: 8,
        },
      ],
    },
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
    deployment: {
      ...app.deployment,
      syncStatus: app.deployment.syncStatus === "synced" ? "pending" : app.deployment.syncStatus,
      pendingChangesCount: Math.max(1, app.deployment.pendingChangesCount),
    },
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
  updateAppById(appId, (app) => {
    const nextPermissions = normalizePermissionGrants({
      ...app.permissions,
      [identity]: [...app.permissions[identity], ...keys],
    });
    return {
      ...app,
      permissions: nextPermissions,
      deployment: {
        ...app.deployment,
        syncStatus: "pending",
        pendingChangesCount: app.deployment.pendingChangesCount + 1,
      },
    };
  });
}

export function revokeScopes(appId: string, identity: ScopeIdentity, keys: string[]) {
  if (keys.length === 0) return;
  const keySet = new Set(keys);
  updateAppById(appId, (app) => {
    const filtered = app.permissions[identity].filter((key) => {
      if (!keySet.has(key)) return true;
      if (identity === "user" && getCatalogScopeByKey(key)?.isRequiredForUser) {
        return true;
      }
      return false;
    });
    const nextPermissions = normalizePermissionGrants({
      ...app.permissions,
      [identity]: filtered,
    });
    return {
      ...app,
      permissions: nextPermissions,
      deployment: {
        ...app.deployment,
        syncStatus: "pending",
        pendingChangesCount: app.deployment.pendingChangesCount + 1,
      },
    };
  });
}

export function applyScopeGrants(
  appId: string,
  patch: { user?: string[]; app?: string[] },
  mode: "merge" | "replace",
) {
  updateAppById(appId, (app) => {
    const rawUser =
      patch.user === undefined
        ? app.permissions.user
        : mode === "replace"
          ? patch.user
          : [...app.permissions.user, ...patch.user];
    const rawApp =
      patch.app === undefined
        ? app.permissions.app
        : mode === "replace"
          ? patch.app
          : [...app.permissions.app, ...patch.app];

    return {
      ...app,
      permissions: normalizePermissionGrants({
        user: rawUser,
        app: rawApp,
      }),
      deployment: {
        ...app.deployment,
        syncStatus: "pending",
        pendingChangesCount: app.deployment.pendingChangesCount + 1,
      },
    };
  });
}

export function toggleAutoSync(appId: string) {
  updateAppById(appId, (app) => ({
    ...app,
    deployment: {
      ...app.deployment,
      autoSync: !app.deployment.autoSync,
    },
  }));
}

export function publishConfig(appId: string) {
  const now = new Date().toISOString();
  const commitHash = randomShortHash();
  updateAppById(appId, (app) => {
    const nextVersion = bumpPatchVersion(app.deployment.configVersion);
    return {
      ...app,
      deployment: {
        ...app.deployment,
        configVersion: nextVersion,
        commitHash,
        syncStatus: "synced",
        lastSyncedAt: now,
        lastSyncedBy: "admin",
        pendingChangesCount: 0,
      },
      cicd: {
        ...app.cicd,
        releases: [
          {
            id: `rel-${Date.now().toString(36)}`,
            version: nextVersion,
            trigger: "manual",
            status: "succeeded",
            operator: "admin",
            commitHash,
            summary: "同步最新配置与 Scopes 并完成发布",
            createdAt: now,
            durationSeconds: 14,
          },
          ...app.cicd.releases,
        ],
      },
    };
  });
}

export function rollbackRelease(appId: string, version: string, commitHash: string) {
  const now = new Date().toISOString();
  updateAppById(appId, (app) => ({
    ...app,
    deployment: {
      ...app.deployment,
      configVersion: version,
      commitHash,
      syncStatus: "synced",
      lastSyncedAt: now,
      lastSyncedBy: "admin",
      pendingChangesCount: 0,
    },
    cicd: {
      ...app.cicd,
      releases: [
        {
          id: `rel-${Date.now().toString(36)}`,
          version,
          trigger: "rollback",
          status: "succeeded",
          operator: "admin",
          commitHash,
          summary: `回滚配置至历史版本 ${version}`,
          createdAt: now,
          durationSeconds: 14,
        },
        ...app.cicd.releases,
      ],
    },
  }));
}

export function updateWebhookConfig(appId: string, webhook: CiCdWebhookConfig) {
  updateAppById(appId, (app) => ({
    ...app,
    cicd: {
      ...app.cicd,
      webhook,
    },
  }));
}

export function testWebhookDelivery(appId: string) {
  const now = new Date().toISOString();
  updateAppById(appId, (app) => ({
    ...app,
    cicd: {
      ...app.cicd,
      webhook: {
        ...app.cicd.webhook,
        lastDeliveryAt: now,
        lastDeliveryStatus: "ok",
      },
    },
  }));
}

export function createCredential(appId: string, input: CreateCredentialInput): CiCdCredential {
  const now = new Date().toISOString();
  const tail = randomShortHash().slice(0, 4);
  const created: CiCdCredential = {
    id: `cred-${Date.now().toString(36)}`,
    name: input.name.trim(),
    type: input.type,
    provider: input.provider,
    subjectPattern: input.type === "oidc_federation" ? input.subjectPattern?.trim() : undefined,
    tokenLastFour: input.type === "deploy_token" ? tail : undefined,
    secretPreview: input.type === "deploy_token" ? `ac_live_${appId.slice(0, 6)}_${randomShortHash()}${tail}` : undefined,
    scopes: input.scopes,
    lastUsedAt: null,
    expiresAt: input.type === "deploy_token" ? "2027-12-01T00:00:00+08:00" : null,
    createdAt: now,
  };

  updateAppById(appId, (app) => ({
    ...app,
    cicd: {
      ...app.cicd,
      credentials: [created, ...app.cicd.credentials],
    },
  }));
  return created;
}

export function rotateCredential(appId: string, credentialId: string) {
  const tail = randomShortHash().slice(0, 4);
  updateAppById(appId, (app) => ({
    ...app,
    cicd: {
      ...app.cicd,
      credentials: app.cicd.credentials.map((credential) => {
        if (credential.id !== credentialId || credential.type !== "deploy_token") return credential;
        return {
          ...credential,
          tokenLastFour: tail,
          secretPreview: `ac_live_${appId.slice(0, 6)}_${randomShortHash()}${tail}`,
        };
      }),
    },
  }));
}

export function revokeCredential(appId: string, credentialId: string) {
  updateAppById(appId, (app) => ({
    ...app,
    cicd: {
      ...app.cicd,
      credentials: app.cicd.credentials.filter((credential) => credential.id !== credentialId),
    },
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
    applyScopeGrants,
    toggleAutoSync,
    publishConfig,
    rollbackRelease,
    updateWebhookConfig,
    testWebhookDelivery,
    createCredential,
    rotateCredential,
    revokeCredential,
    resetDemoData,
  };
}

import type { StatusDotVariant } from "@astryxdesign/core/StatusDot";

export type InternalAppStatus = "active" | "disabled";
export type SsoAuthMode = "session_cookie" | "token_exchange" | "hybrid";
export type ScopeIdentity = "user" | "app";
export type EnvSyncStatus = "synced" | "pending" | "drifted" | "failed";
export type ReleaseTrigger = "manual" | "gitops" | "webhook" | "rollback";

export type ScopeProviderKind = "platform" | "app";
export type ScopeIdentityFilter = "all" | ScopeIdentity;

export const PLATFORM_SCOPE_PROVIDER_ID = "platform";

export type CatalogScope = {
  key: string;
  name: string;
  description: string;
  providerId: string;
  providerName: string;
  providerKind: ScopeProviderKind;
  supportedIdentities: readonly ScopeIdentity[];
  requireApproval?: boolean;
  isRequiredForUser?: boolean;
};

type PublishedScopeDef = Omit<CatalogScope, "providerId" | "providerName" | "providerKind">;

export type AppPermissionGrants = {
  user: string[];
  app: string[];
};

export type ScopeTemplate = {
  id: string;
  name: string;
  description: string;
  scopes: AppPermissionGrants;
};

export type AppDeploymentState = {
  configVersion: string;
  commitHash: string;
  syncStatus: EnvSyncStatus;
  autoSync: boolean;
  lastSyncedAt: string;
  lastSyncedBy: string;
  pendingChangesCount: number;
};

export type ReleaseStageStep = {
  id: string;
  label: string;
  status: "done" | "failed" | "skipped";
};

export type CiCdReleaseRecord = {
  id: string;
  version: string;
  trigger: ReleaseTrigger;
  status: "succeeded" | "failed";
  operator: string;
  commitHash: string;
  summary: string;
  createdAt: string;
  durationSeconds: number;
};

export type CiCdCredential = {
  id: string;
  name: string;
  type: "oidc_federation" | "deploy_token";
  provider: "GitHub Actions" | "GitLab CI" | "Internal Runner";
  subjectPattern?: string;
  tokenLastFour?: string;
  secretPreview?: string;
  scopes: string[];
  lastUsedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
};

export type CiCdWebhookConfig = {
  enabled: boolean;
  repoUrl: string;
  configPath: string;
  branchFilter: string;
  webhookUrl: string;
  signingSecret: string;
  autoSync: boolean;
  requireApproval: boolean;
  lastDeliveryAt: string | null;
  lastDeliveryStatus: "ok" | "error" | null;
};

export type InternalApp = {
  id: string;
  appKey: string;
  name: string;
  description: string;
  ownerTeam?: string;
  ownerName?: string;
  status: InternalAppStatus;
  authMode: SsoAuthMode;
  sessionMaxAgeMinutes: number;
  autoProvisionUser: boolean;
  requireMfaForAdmin: boolean;
  trustedOrigins: string[];
  baseUrl: string;
  callbackPath: string;
  logoutWebhookUrl: string;
  deployment: AppDeploymentState;
  permissions: AppPermissionGrants;
  cicd: {
    webhook: CiCdWebhookConfig;
    credentials: CiCdCredential[];
    releases: CiCdReleaseRecord[];
  };
  createdAt: string;
  updatedAt: string;
};

export const AUTH_MODE_LABELS: Record<SsoAuthMode, string> = {
  session_cookie: "共享会话 Cookie",
  token_exchange: "Token 交换",
  hybrid: "混合模式",
};

export const SYNC_STATUS_META: Record<EnvSyncStatus, { label: string; dotVariant: StatusDotVariant }> = {
  synced: { label: "已同步", dotVariant: "success" },
  pending: { label: "待发布", dotVariant: "warning" },
  drifted: { label: "配置漂移", dotVariant: "warning" },
  failed: { label: "同步失败", dotVariant: "error" },
};

export const SCOPE_IDENTITY_LABELS: Record<ScopeIdentity, string> = {
  user: "用户身份",
  app: "应用身份",
};

const PLATFORM_PUBLISHED_SCOPES: readonly PublishedScopeDef[] = [
  {
    key: "openid",
    name: "身份标识",
    description: "确认当前登录用户唯一身份并校验会话有效性",
    supportedIdentities: ["user"],
    isRequiredForUser: true,
  },
  {
    key: "profile",
    name: "基础资料",
    description: "读取用户名、头像与所属部门等基础资料",
    supportedIdentities: ["user"],
  },
  {
    key: "account",
    name: "登录账号",
    description: "读取绑定登录账号与手机号脱敏标识",
    supportedIdentities: ["user"],
  },
  {
    key: "offline_access",
    name: "离线刷新令牌",
    description: "允许在用户离线时通过 Refresh Token 续期访问令牌",
    supportedIdentities: ["user"],
  },
  {
    key: "contact:user.base:readonly",
    name: "读取成员基础信息",
    description: "获取企业成员姓名、工号、头像与在职状态",
    supportedIdentities: ["user", "app"],
  },
  {
    key: "contact:department:readonly",
    name: "读取组织部门架构",
    description: "读取部门树结构、层级关系与部门负责人信息",
    supportedIdentities: ["user", "app"],
  },
  {
    key: "contact:user.phone:readonly",
    name: "读取成员手机号",
    description: "读取企业成员完整手机号等敏感联系方式",
    supportedIdentities: ["user", "app"],
    requireApproval: true,
  },
];

const APP_PROVIDER_FALLBACK_NAMES: Readonly<Record<string, string>> = {
  base: "Base 多维表格",
  "agent-builder": "Agent Builder",
  "docs-hub": "内部知识库",
  "analytics-studio": "数据指标平台",
};

const APP_PUBLISHED_SCOPES: Readonly<Record<string, readonly PublishedScopeDef[]>> = {
  base: [
    {
      key: "base:record:read",
      name: "读取多维表格记录",
      description: "查看工作区中的多维表格数据表、视图与记录",
      supportedIdentities: ["user", "app"],
    },
    {
      key: "base:record:write",
      name: "编辑多维表格记录",
      description: "新增、修改或删除多维表格字段与数据行内容",
      supportedIdentities: ["user", "app"],
    },
    {
      key: "base:table:manage",
      name: "管理数据表与视图结构",
      description: "创建或删除数据表、调整字段定义与工作区权限策略",
      supportedIdentities: ["user", "app"],
      requireApproval: true,
    },
    {
      key: "base:export",
      name: "批量导出表格数据",
      description: "导出完整表格为 CSV 或 JSON 归档文件",
      supportedIdentities: ["user", "app"],
      requireApproval: true,
    },
    {
      key: "base:sync",
      name: "后台全量事件同步",
      description: "允许应用服务端定时拉取并同步全量表格变更事件",
      supportedIdentities: ["app"],
      requireApproval: true,
    },
  ],
  "docs-hub": [
    {
      key: "docs:doc:read",
      name: "阅读知识空间与文档",
      description: "阅读全员公开文档与所属团队空间内容",
      supportedIdentities: ["user", "app"],
    },
    {
      key: "docs:doc:write",
      name: "新建与编辑文档内容",
      description: "新建页面、维护版本目录与提交评论",
      supportedIdentities: ["user", "app"],
    },
    {
      key: "docs:space:manage",
      name: "管理知识空间与协作成员",
      description: "调整知识空间可见性、外部分享策略与归档配置",
      supportedIdentities: ["user"],
      requireApproval: true,
    },
  ],
  "agent-builder": [
    {
      key: "agent:config:read",
      name: "读取智能体编排配置",
      description: "查看工作区下的智能体编排图谱、工具集与运行记录",
      supportedIdentities: ["user", "app"],
    },
    {
      key: "agent:run",
      name: "触发智能体对话与执行",
      description: "在工作区中发起智能体对话与异步执行任务",
      supportedIdentities: ["user", "app"],
    },
    {
      key: "sandbox:exec",
      name: "沙箱容器脚本执行",
      description: "允许智能体在隔离容器内运行脚本与终端命令",
      supportedIdentities: ["user", "app"],
      requireApproval: true,
    },
    {
      key: "model:credential:manage",
      name: "管理模型路由与上游凭据",
      description: "配置模型路由策略、调用配额与上游服务 API 密钥",
      supportedIdentities: ["user"],
      requireApproval: true,
    },
  ],
  "analytics-studio": [
    {
      key: "metrics:dashboard:read",
      name: "查询经营指标看板",
      description: "访问脱敏后的业务聚合指标与趋势分析看板",
      supportedIdentities: ["user", "app"],
    },
    {
      key: "warehouse:sql:query",
      name: "执行明文数仓 SQL 查询",
      description: "执行自定义数仓查询并读取明细数据表字段",
      supportedIdentities: ["user", "app"],
      requireApproval: true,
    },
  ],
};

export function buildScopeCatalog(
  apps: readonly Pick<InternalApp, "id" | "name">[],
): CatalogScope[] {
  const catalog: CatalogScope[] = PLATFORM_PUBLISHED_SCOPES.map((scope) => ({
    ...scope,
    providerId: PLATFORM_SCOPE_PROVIDER_ID,
    providerName: "平台",
    providerKind: "platform",
  }));
  const seen = new Set<string>();

  function appendApp(appId: string, providerName: string) {
    const scopes = APP_PUBLISHED_SCOPES[appId];
    if (!scopes || seen.has(appId)) return;
    seen.add(appId);
    for (const scope of scopes) {
      catalog.push({
        ...scope,
        providerId: appId,
        providerName,
        providerKind: "app",
      });
    }
  }

  for (const app of apps) {
    appendApp(app.id, app.name);
  }
  if (apps.length === 0) {
    for (const appId of Object.keys(APP_PUBLISHED_SCOPES)) {
      appendApp(appId, APP_PROVIDER_FALLBACK_NAMES[appId] ?? appId);
    }
  }
  return catalog;
}

const CATALOG_SCOPE_MAP = new Map(buildScopeCatalog([]).map((item) => [item.key, item]));

export const SCOPE_TEMPLATES: readonly ScopeTemplate[] = [
  {
    id: "sso-basic",
    name: "统一登录基础包",
    description: "满足内部子应用接入统一登录并展示个人基础资料与账号标识",
    scopes: {
      user: ["openid", "profile", "account"],
      app: [],
    },
  },
  {
    id: "base-automation",
    name: "多维表格自动化助手",
    description: "支持用户态表格协作及服务端定时读写同步多维表格数据",
    scopes: {
      user: ["openid", "profile", "base:record:read", "base:record:write"],
      app: ["base:record:read", "base:record:write", "base:sync"],
    },
  },
  {
    id: "docs-collab",
    name: "知识库协作与检索",
    description: "覆盖文档协同编辑与后台知识检索索引构建所需的通讯录及文档权限",
    scopes: {
      user: ["openid", "profile", "contact:user.base:readonly", "docs:doc:read", "docs:doc:write"],
      app: ["contact:user.base:readonly", "docs:doc:read"],
    },
  },
  {
    id: "ai-agent-runner",
    name: "智能体编排与执行",
    description: "支持工作台发起智能体对话、沙箱命令执行以及读取多维表格上下文",
    scopes: {
      user: ["openid", "profile", "agent:config:read", "agent:run"],
      app: ["agent:config:read", "agent:run", "sandbox:exec", "base:record:read"],
    },
  },
];

export const TRIGGER_LABELS: Record<ReleaseTrigger, string> = {
  manual: "手动发布",
  gitops: "GitOps 同步",
  webhook: "Webhook 触发",
  rollback: "版本回滚",
};

export const INITIAL_INTERNAL_APPS: InternalApp[] = [
  {
    id: "base",
    appKey: "internal.base",
    name: "Base 多维表格",
    description: "企业多维表格与协作数据工作台，通过统一会话校验与细粒度数据权限接入 Auth Center",
    ownerTeam: "协作效率组",
    ownerName: "林致远",
    status: "active",
    authMode: "hybrid",
    sessionMaxAgeMinutes: 480,
    autoProvisionUser: true,
    requireMfaForAdmin: true,
    trustedOrigins: ["https://base.internal.local"],
    baseUrl: "https://base.internal.local",
    callbackPath: "/api/auth/sso/callback",
    logoutWebhookUrl: "https://base.internal.local/api/auth/sso/logout",
    deployment: {
      configVersion: "v2.4.1",
      commitHash: "9f3c2a1",
      syncStatus: "pending",
      autoSync: true,
      lastSyncedAt: "2026-12-03T14:30:00+08:00",
      lastSyncedBy: "林致远",
      pendingChangesCount: 2,
    },
    permissions: {
      user: [
        "openid",
        "profile",
        "account",
        "contact:user.base:readonly",
        "base:record:read",
        "base:record:write",
      ],
      app: [
        "contact:user.base:readonly",
        "base:record:read",
        "base:record:write",
        "base:sync",
      ],
    },
    cicd: {
      webhook: {
        enabled: true,
        repoUrl: "https://git.internal.local/platform/base",
        configPath: "deploy/auth-center.yaml",
        branchFilter: "main",
        webhookUrl: "https://auth.internal.local/api/internal-apps/base/cicd/webhook",
        signingSecret: "whsec_base_9d2f81c4a0e75b3d",
        autoSync: true,
        requireApproval: true,
        lastDeliveryAt: "2026-12-03T10:15:02+08:00",
        lastDeliveryStatus: "ok",
      },
      credentials: [
        {
          id: "cred-base-gh",
          name: "Base GitHub Release Runner",
          type: "oidc_federation",
          provider: "GitHub Actions",
          subjectPattern: "repo:internal/base:ref:refs/heads/main",
          scopes: ["config:write", "scopes:sync", "release:publish"],
          lastUsedAt: "2026-12-03T14:29:10+08:00",
          expiresAt: null,
          createdAt: "2026-11-12T09:00:00+08:00",
        },
        {
          id: "cred-base-token",
          name: "Base Sync CLI",
          type: "deploy_token",
          provider: "Internal Runner",
          tokenLastFour: "8f2a",
          secretPreview: "ac_live_base_49d1e8c7a3b08f2a",
          scopes: ["config:write", "scopes:sync"],
          lastUsedAt: "2026-12-02T16:40:00+08:00",
          expiresAt: "2027-06-01T00:00:00+08:00",
          createdAt: "2026-11-18T11:30:00+08:00",
        },
      ],
      releases: [
        {
          id: "rel-base-1",
          version: "v2.4.1",
          trigger: "manual",
          status: "succeeded",
          operator: "林致远",
          commitHash: "9f3c2a1",
          summary: "同步 base:export 审批策略并更新回调地址",
          createdAt: "2026-12-03T14:30:00+08:00",
          durationSeconds: 18,
        },
        {
          id: "rel-base-2",
          version: "v2.4.1",
          trigger: "gitops",
          status: "succeeded",
          operator: "GitHub Actions",
          commitHash: "9f3c2a1",
          summary: "通过 deploy/auth-center.yaml 自动同步接入配置",
          createdAt: "2026-12-03T10:15:00+08:00",
          durationSeconds: 12,
        },
        {
          id: "rel-base-3",
          version: "v2.4.0",
          trigger: "manual",
          status: "succeeded",
          operator: "admin",
          commitHash: "7b81e04",
          summary: "开启管理员 MFA 校验并下发最新会话配置",
          createdAt: "2026-12-01T18:20:00+08:00",
          durationSeconds: 24,
        },
      ],
    },
    createdAt: "2026-11-10T09:00:00+08:00",
    updatedAt: "2026-12-03T14:30:00+08:00",
  },
  {
    id: "agent-builder",
    appKey: "internal.agent-builder",
    name: "Agent Builder",
    description: "内部智能体编排与沙箱运行平台，支持运行时 Token 交换与沙箱执行权限控制",
    ownerTeam: "AI 平台组",
    ownerName: "陈思羽",
    status: "active",
    authMode: "token_exchange",
    sessionMaxAgeMinutes: 240,
    autoProvisionUser: true,
    requireMfaForAdmin: true,
    trustedOrigins: ["https://agent.internal.local"],
    baseUrl: "https://agent.internal.local",
    callbackPath: "/api/auth/callback",
    logoutWebhookUrl: "https://agent.internal.local/api/auth/logout-hook",
    deployment: {
      configVersion: "v1.8.0",
      commitHash: "4c19d7e",
      syncStatus: "synced",
      autoSync: true,
      lastSyncedAt: "2026-12-03T11:45:00+08:00",
      lastSyncedBy: "GitLab Runner",
      pendingChangesCount: 0,
    },
    permissions: {
      user: ["openid", "profile", "agent:config:read", "agent:run", "base:record:read"],
      app: ["agent:config:read", "agent:run", "sandbox:exec", "base:record:read"],
    },
    cicd: {
      webhook: {
        enabled: true,
        repoUrl: "https://git.internal.local/ai/agent-builder",
        configPath: ".auth-center/app.yaml",
        branchFilter: "release/*",
        webhookUrl: "https://auth.internal.local/api/internal-apps/agent-builder/cicd/webhook",
        signingSecret: "whsec_agent_6b12f90e44c2d198",
        autoSync: true,
        requireApproval: true,
        lastDeliveryAt: "2026-12-03T11:45:03+08:00",
        lastDeliveryStatus: "ok",
      },
      credentials: [
        {
          id: "cred-agent-gitlab",
          name: "GitLab Deploy Pipeline",
          type: "oidc_federation",
          provider: "GitLab CI",
          subjectPattern: "project_path:ai/agent-builder:ref_type:branch:ref:main",
          scopes: ["config:write", "scopes:sync", "release:publish"],
          lastUsedAt: "2026-12-03T11:44:50+08:00",
          expiresAt: null,
          createdAt: "2026-11-15T14:20:00+08:00",
        },
      ],
      releases: [
        {
          id: "rel-agent-1",
          version: "v1.8.0",
          trigger: "webhook",
          status: "succeeded",
          operator: "GitLab Runner",
          commitHash: "4c19d7e",
          summary: "新增 sandbox:exec 审批开关并缩短 Token 交换有效期",
          createdAt: "2026-12-03T11:45:00+08:00",
          durationSeconds: 15,
        },
        {
          id: "rel-agent-2",
          version: "v1.7.3",
          trigger: "manual",
          status: "succeeded",
          operator: "admin",
          commitHash: "2a90b11",
          summary: "同步可信来源与单点登出通知地址",
          createdAt: "2026-12-02T19:00:00+08:00",
          durationSeconds: 21,
        },
      ],
    },
    createdAt: "2026-11-14T10:30:00+08:00",
    updatedAt: "2026-12-03T11:45:00+08:00",
  },
  {
    id: "docs-hub",
    appKey: "internal.docs-hub",
    name: "内部知识库",
    description: "研发规范、架构设计文档与全员公告中心，基于共享会话 Cookie 实现免密单点登录",
    ownerTeam: "工程效能组",
    ownerName: "周晏清",
    status: "active",
    authMode: "session_cookie",
    sessionMaxAgeMinutes: 720,
    autoProvisionUser: true,
    requireMfaForAdmin: false,
    trustedOrigins: ["https://docs.internal.local"],
    baseUrl: "https://docs.internal.local",
    callbackPath: "/sso/callback",
    logoutWebhookUrl: "https://docs.internal.local/sso/logout",
    deployment: {
      configVersion: "v3.1.2",
      commitHash: "1e56f90",
      syncStatus: "synced",
      autoSync: true,
      lastSyncedAt: "2026-11-29T18:00:00+08:00",
      lastSyncedBy: "周晏清",
      pendingChangesCount: 0,
    },
    permissions: {
      user: [
        "openid",
        "profile",
        "contact:user.base:readonly",
        "docs:doc:read",
        "docs:doc:write",
      ],
      app: ["contact:user.base:readonly", "docs:doc:read"],
    },
    cicd: {
      webhook: {
        enabled: true,
        repoUrl: "https://git.internal.local/infra/docs-hub",
        configPath: "auth-center.yaml",
        branchFilter: "main",
        webhookUrl: "https://auth.internal.local/api/internal-apps/docs-hub/cicd/webhook",
        signingSecret: "whsec_docs_11aa84c392b0fe71",
        autoSync: true,
        requireApproval: false,
        lastDeliveryAt: "2026-11-29T15:00:02+08:00",
        lastDeliveryStatus: "ok",
      },
      credentials: [
        {
          id: "cred-docs-gh",
          name: "Docs Hub CI OIDC",
          type: "oidc_federation",
          provider: "GitHub Actions",
          subjectPattern: "repo:internal/docs-hub:ref:refs/heads/main",
          scopes: ["config:write", "release:publish"],
          lastUsedAt: "2026-11-29T14:59:40+08:00",
          expiresAt: null,
          createdAt: "2026-10-20T08:00:00+08:00",
        },
      ],
      releases: [
        {
          id: "rel-docs-1",
          version: "v3.1.2",
          trigger: "manual",
          status: "succeeded",
          operator: "周晏清",
          commitHash: "1e56f90",
          summary: "同步 v3.1.2 文档权限配置",
          createdAt: "2026-11-29T18:00:00+08:00",
          durationSeconds: 14,
        },
      ],
    },
    createdAt: "2026-10-18T12:00:00+08:00",
    updatedAt: "2026-11-29T18:00:00+08:00",
  },
  {
    id: "analytics-studio",
    appKey: "internal.analytics-studio",
    name: "数据指标平台",
    description: "经营分析看板与 SQL 自助查询工作台，目前处于停用整改阶段，等待漂移配置收敛",
    ownerTeam: "数据智能组",
    ownerName: "沈若琳",
    status: "disabled",
    authMode: "hybrid",
    sessionMaxAgeMinutes: 180,
    autoProvisionUser: false,
    requireMfaForAdmin: true,
    trustedOrigins: ["https://bi.internal.local"],
    baseUrl: "https://bi.internal.local",
    callbackPath: "/auth/callback",
    logoutWebhookUrl: "https://bi.internal.local/auth/logout",
    deployment: {
      configVersion: "v0.9.4",
      commitHash: "88f10d4",
      syncStatus: "drifted",
      autoSync: false,
      lastSyncedAt: "2026-12-02T09:30:00+08:00",
      lastSyncedBy: "沈若琳",
      pendingChangesCount: 1,
    },
    permissions: {
      user: ["openid", "metrics:dashboard:read"],
      app: ["metrics:dashboard:read"],
    },
    cicd: {
      webhook: {
        enabled: false,
        repoUrl: "https://git.internal.local/data/analytics-studio",
        configPath: "auth-center.yaml",
        branchFilter: "main",
        webhookUrl: "https://auth.internal.local/api/internal-apps/analytics-studio/cicd/webhook",
        signingSecret: "whsec_bi_07c4e91f88a34510",
        autoSync: false,
        requireApproval: true,
        lastDeliveryAt: "2026-11-26T16:40:00+08:00",
        lastDeliveryStatus: "error",
      },
      credentials: [
        {
          id: "cred-bi-token",
          name: "BI Deploy Key",
          type: "deploy_token",
          provider: "Internal Runner",
          tokenLastFour: "c19e",
          secretPreview: "ac_live_bi_71a9b3d02f4ec19e",
          scopes: ["config:write"],
          lastUsedAt: "2026-11-26T16:44:00+08:00",
          expiresAt: "2027-03-01T00:00:00+08:00",
          createdAt: "2026-11-05T14:00:00+08:00",
        },
      ],
      releases: [
        {
          id: "rel-bi-1",
          version: "v0.9.4",
          trigger: "manual",
          status: "succeeded",
          operator: "沈若琳",
          commitHash: "c338a12",
          summary: "收紧 warehouse:sql 角色范围至管理员",
          createdAt: "2026-12-02T09:30:00+08:00",
          durationSeconds: 16,
        },
        {
          id: "rel-bi-2",
          version: "v0.9.3",
          trigger: "webhook",
          status: "failed",
          operator: "Webhook",
          commitHash: "88f10d4",
          summary: "回调地址与仓库声明存在差异，产生配置漂移",
          createdAt: "2026-11-26T16:45:00+08:00",
          durationSeconds: 9,
        },
      ],
    },
    createdAt: "2026-11-02T11:00:00+08:00",
    updatedAt: "2026-12-02T09:30:00+08:00",
  },
];

export function getOverallSyncState(app: InternalApp): EnvSyncStatus {
  return app.deployment.syncStatus;
}

export function bumpPatchVersion(version: string): string {
  const match = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(version.trim());
  if (!match) return "v1.0.1";
  return `v${match[1]}.${match[2]}.${Number(match[3]) + 1}`;
}

export function randomShortHash(): string {
  return Math.floor(Math.random() * 0x0fffffff)
    .toString(16)
    .padStart(7, "0");
}

export function getCatalogScopeByKey(key: string): CatalogScope | undefined {
  return CATALOG_SCOPE_MAP.get(key);
}

export function normalizePermissionGrants(grants: AppPermissionGrants): AppPermissionGrants {
  const validUser = grants.user.filter((key) => {
    const scope = CATALOG_SCOPE_MAP.get(key);
    return Boolean(scope?.supportedIdentities.includes("user"));
  });
  const validApp = grants.app.filter((key) => {
    const scope = CATALOG_SCOPE_MAP.get(key);
    return Boolean(scope?.supportedIdentities.includes("app"));
  });

  const user = Array.from(new Set(["openid", ...validUser]));
  const app = Array.from(new Set(validApp));
  return { user, app };
}

export function buildPermissionsJson(app: InternalApp): string {
  return JSON.stringify(
    {
      scopes: {
        user: app.permissions.user,
        app: app.permissions.app,
      },
    },
    null,
    2,
  );
}

export type ParsedPermissionsResult =
  | {
      ok: true;
      user: string[];
      app: string[];
      ignored: string[];
    }
  | {
      ok: false;
      error: string;
    };

export function parsePermissionsJson(
  raw: string,
  activeIdentity: ScopeIdentity,
): ParsedPermissionsResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: "请粘贴权限 JSON 内容" };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { ok: false, error: "JSON 格式无效，请检查括号与引号" };
  }

  let rawUser: unknown[] = [];
  let rawApp: unknown[] = [];

  if (Array.isArray(parsed)) {
    if (activeIdentity === "user") rawUser = parsed;
    else rawApp = parsed;
  } else if (parsed && typeof parsed === "object") {
    const record = parsed as Record<string, unknown>;
    const source =
      record.scopes && typeof record.scopes === "object" && !Array.isArray(record.scopes)
        ? (record.scopes as Record<string, unknown>)
        : record;
    if (Array.isArray(source.user)) rawUser = source.user;
    if (Array.isArray(source.app)) rawApp = source.app;
    if (!Array.isArray(source.user) && !Array.isArray(source.app)) {
      return {
        ok: false,
        error: "请提供包含 user / app 数组的权限对象或权限标识数组",
      };
    }
  } else {
    return { ok: false, error: "不支持的 JSON 结构" };
  }

  const ignored: string[] = [];
  const user: string[] = [];
  const app: string[] = [];

  for (const item of rawUser) {
    if (typeof item !== "string") continue;
    const key = item.trim();
    if (!key) continue;
    const scope = CATALOG_SCOPE_MAP.get(key);
    if (scope?.supportedIdentities.includes("user")) {
      if (!user.includes(key)) user.push(key);
    } else {
      ignored.push(`user:${key}`);
    }
  }

  for (const item of rawApp) {
    if (typeof item !== "string") continue;
    const key = item.trim();
    if (!key) continue;
    const scope = CATALOG_SCOPE_MAP.get(key);
    if (scope?.supportedIdentities.includes("app")) {
      if (!app.includes(key)) app.push(key);
    } else {
      ignored.push(`app:${key}`);
    }
  }

  return { ok: true, user, app, ignored };
}

export function buildReleaseDiff(app: InternalApp, release: CiCdReleaseRecord): string {
  const userScopes = app.permissions.user;
  const appScopes = app.permissions.app;
  const approvalScopes = Array.from(new Set([...userScopes, ...appScopes])).filter((key) =>
    Boolean(CATALOG_SCOPE_MAP.get(key)?.requireApproval),
  );

  if (
    release.version === app.deployment.configVersion &&
    release.commitHash === app.deployment.commitHash &&
    app.deployment.syncStatus === "synced"
  ) {
    return [
      `--- active (${app.deployment.configVersion} #${app.deployment.commitHash})`,
      `+++ release (${release.version} #${release.commitHash})`,
      "@@ 配置状态一致，当前无待同步差异 @@",
      `  appKey: "${app.appKey}"`,
      `  authMode: "${app.authMode}"`,
      `  callbackUrl: "${app.baseUrl}${app.callbackPath}"`,
      `  userScopes: ${JSON.stringify(userScopes)}`,
      `  appScopes: ${JSON.stringify(appScopes)}`,
    ].join("\n");
  }

  return [
    `--- active (${app.deployment.configVersion} #${app.deployment.commitHash})`,
    `+++ release (${release.version} #${release.commitHash})`,
    "@@ 配置版本与权限策略变更 @@",
    `- "version": "${app.deployment.configVersion}",`,
    `+ "version": "${release.version}",`,
    `  "authMode": "${app.authMode}",`,
    `  "sessionMaxAgeMinutes": ${app.sessionMaxAgeMinutes},`,
    `- "approvalScopesCount": ${Math.max(0, approvalScopes.length - 1)},`,
    `+ "approvalScopes": ${JSON.stringify(approvalScopes)},`,
    `  "callbackUrl": "${app.baseUrl}${app.callbackPath}",`,
    `+ "userScopes": ${JSON.stringify(userScopes)},`,
    `+ "appScopes": ${JSON.stringify(appScopes)}`,
  ].join("\n");
}

export function buildCiCdSnippet(app: InternalApp, template: "github" | "gitlab" | "manifest"): string {
  if (template === "manifest") {
    const userLines = app.permissions.user.map((key) => `      - ${key}`).join("\n");
    const appLines =
      app.permissions.app.length > 0
        ? app.permissions.app.map((key) => `      - ${key}`).join("\n")
        : "      []";
    return [
      `apiVersion: auth-center.internal/v1`,
      `kind: InternalApplication`,
      `metadata:`,
      `  appKey: ${app.appKey}`,
      `spec:`,
      `  authMode: ${app.authMode}`,
      `  sessionMaxAgeMinutes: ${app.sessionMaxAgeMinutes}`,
      `  requireMfaForAdmin: ${app.requireMfaForAdmin}`,
      `  baseUrl: ${app.baseUrl}`,
      `  callbackPath: ${app.callbackPath}`,
      `  permissions:`,
      `    user:`,
      userLines,
      `    app:`,
      appLines,
    ].join("\n");
  }

  if (template === "gitlab") {
    return [
      `sync_auth_center:`,
      `  stage: deploy`,
      `  image: registry.internal.local/platform/auth-cli:v1`,
      `  id_tokens:`,
      `    AUTH_CENTER_OIDC_TOKEN:`,
      `      aud: https://auth.internal.local`,
      `  rules:`,
      `    - if: $CI_COMMIT_BRANCH == "${app.cicd.webhook.branchFilter}"`,
      `  script:`,
      `    - authctl login --oidc-token "$AUTH_CENTER_OIDC_TOKEN"`,
      `    - authctl app sync --app ${app.appKey} --file ${app.cicd.webhook.configPath}`,
    ].join("\n");
  }

  return [
    `name: Sync Auth Center Config`,
    `on:`,
    `  push:`,
    `    branches: ["${app.cicd.webhook.branchFilter}"]`,
    `    paths: ["${app.cicd.webhook.configPath}"]`,
    `permissions:`,
    `  id-token: write`,
    `  contents: read`,
    `jobs:`,
    `  sync-config:`,
    `    runs-on: ubuntu-latest`,
    `    steps:`,
    `      - uses: actions/checkout@v4`,
    `      - uses: internal/auth-center-sync@v2`,
    `        with:`,
    `          app-key: ${app.appKey}`,
    `          config-path: ${app.cicd.webhook.configPath}`,
  ].join("\n");
}

export function buildAuthorizeExample(app: InternalApp): string {
  const userScopes = app.permissions.user;
  const scopeValue = userScopes.length > 0 ? userScopes.join("%20") : "openid";
  const redirectUri = encodeURIComponent(`${app.baseUrl}${app.callbackPath}`);

  return [
    `GET https://auth.internal.local/oauth/authorize`,
    `  ?app_key=${app.appKey}`,
    `  &response_type=code`,
    `  &scope=${scopeValue}`,
    `  &redirect_uri=${redirectUri}`,
  ].join("\n");
}

export function buildAppTokenExample(app: InternalApp): string {
  const appScopes = app.permissions.app;
  const lines = [
    `POST https://auth.internal.local/oauth/token`,
    `Content-Type: application/x-www-form-urlencoded`,
    ``,
    `grant_type=client_credentials`,
    `  &client_id=${app.appKey}`,
    `  &client_secret=<APP_SECRET>`,
  ];
  if (appScopes.length > 0) {
    lines.push(`  &scope=${appScopes.join("%20")}`);
  } else {
    lines.push(`# 暂未开通任何应用身份 Scope`);
  }
  return lines.join("\n");
}

export function getReleaseStages(record: CiCdReleaseRecord): ReleaseStageStep[] {
  const stepLabels = [
    { id: "validate", label: "声明校验" },
    { id: "deps", label: "依赖检查" },
    { id: "scopes", label: "Scope 审计" },
    { id: "diff", label: "差异对比" },
    { id: "approval", label: "人工审批" },
    { id: "dispatch", label: "配置下发" },
    { id: "health", label: "健康检查" },
  ];

  if (record.status === "failed") {
    return stepLabels.map((step, index) => ({
      ...step,
      status: index < 3 ? "done" : index === 3 ? "failed" : "skipped",
    }));
  }

  return stepLabels.map((step) => ({
    ...step,
    status: "done",
  }));
}

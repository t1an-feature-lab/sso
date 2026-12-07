import type { StatusDotVariant } from "@astryxdesign/core/StatusDot";

export type InternalAppStatus = "active" | "disabled";
export type ScopeIdentity = "user" | "app";
export type ScopeProviderKind = "platform" | "app";
export type ScopeIdentityFilter = "all" | ScopeIdentity;
export type ScopeSyncStatus = "synced" | "failed" | "never";
export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type ScopeEndpoint = {
  method: HttpMethod;
  path: string;
  summary: string;
};

export const PLATFORM_SCOPE_PROVIDER_ID = "platform";

export type PublishedScope = {
  key: string;
  name: string;
  description: string;
  supportedIdentities: readonly ScopeIdentity[];
  routes: ScopeEndpoint[];
};

export type CatalogScope = {
  key: string;
  name: string;
  description: string;
  providerId: string;
  providerName: string;
  providerKind: ScopeProviderKind;
  providerBaseUrl?: string;
  supportedIdentities: readonly ScopeIdentity[];
  isRequiredForUser?: boolean;
  routes?: readonly ScopeEndpoint[];
};

export function formatEndpointRoute(endpoint: ScopeEndpoint): string {
  return `${endpoint.method} ${endpoint.path}`;
}

export function normalizeScopeEndpoint(route: string | Partial<ScopeEndpoint>): ScopeEndpoint {
  if (typeof route === "string") {
    const trimmed = route.trim();
    const match = /^(GET|POST|PUT|PATCH|DELETE)\s+(.+)$/i.exec(trimmed);
    if (match) {
      return {
        method: match[1].toUpperCase() as HttpMethod,
        path: match[2].trim(),
        summary: "",
      };
    }
    return { method: "GET", path: trimmed || "/", summary: "" };
  }
  const method = (route.method ?? "GET").toUpperCase();
  const validMethod: HttpMethod =
    method === "POST" || method === "PUT" || method === "PATCH" || method === "DELETE"
      ? method
      : "GET";
  return {
    method: validMethod,
    path: route.path?.trim() || "/",
    summary: route.summary?.trim() ?? "",
  };
}

type PublishedScopeDef = Omit<CatalogScope, "providerId" | "providerName" | "providerKind">;

export type AppPermissionGrants = {
  user: string[];
  app: string[];
};

export type ScopeSyncRecord = {
  id: string;
  commitHash: string;
  status: "succeeded" | "failed";
  manifestPath: string;
  summary: string;
  addedCount: number;
  updatedCount: number;
  removedCount: number;
  errorMessage?: string;
  createdAt: string;
};

export type InternalAppClientSecret = {
  id: string;
  lastFour: string;
  secretPreview: string;
  createdBy: string;
  createdAt: string;
  lastUsedAt: string | null;
};

export type GitHubSyncCredential = {
  id: string;
  name: string;
  type: "deploy_token" | "oidc_federation";
  subjectPattern?: string;
  tokenLastFour?: string;
  secretPreview?: string;
  lastUsedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
};

export type ActiveUserSession = {
  id: string;
  userId: string;
  username: string;
  loginAccount: string;
  sessionMask: string;
  clientInfo: string;
  ip: string;
  lastVisitedAt: string;
  createdAt: string;
  expiresAt: string;
};

export type ActiveAppToken = {
  id: string;
  tokenMask: string;
  secretLastFour: string;
  scopes: string[];
  issuedAt: string;
  expiresAt: string;
};

export type InternalApp = {
  id: string;
  appKey: string;
  namespacePrefix: string;
  name: string;
  description: string;
  status: InternalAppStatus;
  baseUrl: string;
  tokenTtlMinutes: number;
  apiPathPrefix: string;
  publicPaths: string[];
  trustedOrigins: string[];
  scopeManifestPath: string;
  repoUrl: string;
  branchFilter: string;
  publishedScopes: PublishedScope[];
  scopeSyncHistory: ScopeSyncRecord[];
  permissions: AppPermissionGrants;
  clientSecrets: InternalAppClientSecret[];
  syncCredentials: GitHubSyncCredential[];
  activeSessions: ActiveUserSession[];
  activeTokens: ActiveAppToken[];
  createdAt: string;
  updatedAt: string;
};

export const SCOPE_IDENTITY_LABELS: Record<ScopeIdentity, string> = {
  user: "用户身份",
  app: "应用身份",
};

export const SCOPE_SYNC_STATUS_META: Record<
  ScopeSyncStatus,
  { label: string; dotVariant: StatusDotVariant }
> = {
  synced: { label: "已同步", dotVariant: "success" },
  failed: { label: "同步失败", dotVariant: "error" },
  never: { label: "未同步", dotVariant: "neutral" },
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
    routes: [
      { method: "GET", path: "/oauth/userinfo", summary: "获取当前登录用户标准 OIDC 资料" },
      { method: "GET", path: "/api/users/:id/avatar", summary: "读取用户头像资源" },
    ],
  },
  {
    key: "account",
    name: "登录账号",
    description: "读取绑定登录账号与手机号脱敏标识",
    supportedIdentities: ["user"],
    routes: [
      { method: "GET", path: "/oauth/userinfo", summary: "获取登录账号与脱敏手机号声明" },
    ],
  },
  {
    key: "offline_access",
    name: "离线刷新令牌",
    description: "允许在用户离线时通过 Refresh Token 续期访问令牌",
    supportedIdentities: ["user"],
    routes: [
      { method: "POST", path: "/oauth/token", summary: "使用 refresh_token 换取新访问令牌" },
    ],
  },
  {
    key: "contact:user.base:readonly",
    name: "读取成员基础信息",
    description: "获取企业成员姓名、工号、头像与在职状态",
    supportedIdentities: ["user", "app"],
    routes: [
      { method: "GET", path: "/api/directory/users", summary: "分页查询成员基础档案列表" },
      { method: "GET", path: "/api/directory/users/:userId", summary: "获取单个成员基础信息" },
      { method: "POST", path: "/api/directory/users/batch", summary: "按 ID 批量读取成员信息" },
    ],
  },
  {
    key: "contact:department:readonly",
    name: "读取组织部门架构",
    description: "读取部门树结构、层级关系与部门负责人信息",
    supportedIdentities: ["user", "app"],
    routes: [
      { method: "GET", path: "/api/directory/departments", summary: "获取组织部门列表" },
      { method: "GET", path: "/api/directory/departments/:deptId/members", summary: "查询部门下属成员" },
    ],
  },
  {
    key: "contact:user.phone:readonly",
    name: "读取成员手机号",
    description: "读取企业成员完整手机号等敏感联系方式",
    supportedIdentities: ["user", "app"],
    routes: [
      { method: "GET", path: "/api/directory/users/:userId/phone", summary: "读取指定成员明文手机号" },
    ],
  },
];

export const INITIAL_INTERNAL_APPS: InternalApp[] = [
  {
    id: "base",
    appKey: "internal.base",
    namespacePrefix: "base",
    name: "Base 多维表格",
    description: "企业多维表格与协作数据工作台，通过 Traefik ForwardAuth 与统一会话接入认证中心",
    status: "active",
    baseUrl: "https://base.corp.internal.local",
    tokenTtlMinutes: 15,
    apiPathPrefix: "/api",
    publicPaths: ["/health", "/favicon.ico"],
    trustedOrigins: ["https://base.corp.internal.local"],
    scopeManifestPath: ".auth-center/scopes.json",
    repoUrl: "https://github.com/org/base",
    branchFilter: "main",
    publishedScopes: [
      {
        key: "base:record:read",
        name: "读取多维表格记录",
        description: "查看工作区中的多维表格数据表、视图与记录",
        supportedIdentities: ["user", "app"],
        routes: [
          { method: "GET", path: "/api/bases/:baseId/tables", summary: "列出多维表格下的全部数据表" },
          { method: "GET", path: "/api/bases/:baseId/tables/:tableId/records", summary: "分页查询数据表记录" },
          { method: "GET", path: "/api/bases/:baseId/tables/:tableId/records/:recordId", summary: "读取单条记录详情" },
          { method: "POST", path: "/api/bases/:baseId/tables/:tableId/records/search", summary: "按条件检索数据表记录" },
        ],
      },
      {
        key: "base:record:write",
        name: "编辑多维表格记录",
        description: "新增、修改或删除多维表格字段与数据行内容",
        supportedIdentities: ["user", "app"],
        routes: [
          { method: "POST", path: "/api/bases/:baseId/tables/:tableId/records", summary: "新增单条或多条表格记录" },
          { method: "PATCH", path: "/api/bases/:baseId/tables/:tableId/records/:recordId", summary: "更新指定记录字段值" },
          { method: "DELETE", path: "/api/bases/:baseId/tables/:tableId/records/:recordId", summary: "删除指定记录" },
        ],
      },
      {
        key: "base:table:manage",
        name: "管理数据表与视图结构",
        description: "创建或删除数据表、调整字段定义与工作区策略",
        supportedIdentities: ["user", "app"],
        routes: [
          { method: "POST", path: "/api/bases/:baseId/tables", summary: "新建数据表与初始字段" },
          { method: "PATCH", path: "/api/bases/:baseId/tables/:tableId/fields/*", summary: "调整字段类型与配置" },
          { method: "DELETE", path: "/api/bases/:baseId/tables/:tableId", summary: "删除数据表" },
        ],
      },
      {
        key: "base:export",
        name: "批量导出表格数据",
        description: "导出完整表格为 CSV 或 JSON 归档文件",
        supportedIdentities: ["user", "app"],
        routes: [
          { method: "POST", path: "/api/bases/:baseId/export", summary: "创建异步表格导出任务" },
          { method: "GET", path: "/api/bases/:baseId/export/:jobId", summary: "查询导出进度与下载地址" },
        ],
      },
      {
        key: "base:sync",
        name: "后台全量事件同步",
        description: "允许应用服务端定时拉取并同步全量表格变更事件",
        supportedIdentities: ["app"],
        routes: [
          { method: "GET", path: "/api/events/sync", summary: "增量拉取表格变更事件游标" },
        ],
      },
    ],
    scopeSyncHistory: [
      {
        id: "sync-base-1",
        commitHash: "9f3c2a1",
        status: "succeeded",
        manifestPath: ".auth-center/scopes.json",
        summary: "同步 5 项 Scope 及网关路由映射",
        addedCount: 1,
        updatedCount: 2,
        removedCount: 0,
        createdAt: "2026-12-03T14:30:00+08:00",
      },
      {
        id: "sync-base-2",
        commitHash: "7b81e04",
        status: "succeeded",
        manifestPath: ".auth-center/scopes.json",
        summary: "新增 base:export 路由匹配规则",
        addedCount: 1,
        updatedCount: 0,
        removedCount: 0,
        createdAt: "2026-12-01T18:20:00+08:00",
      },
    ],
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
    clientSecrets: [
      {
        id: "sec-base-1",
        lastFour: "9e2c",
        secretPreview: "ac_sec_base_84f2c90e1a7b9e2c",
        createdBy: "admin",
        createdAt: "2026-11-10T09:15:00+08:00",
        lastUsedAt: "2026-12-07T10:42:00+08:00",
      },
    ],
    syncCredentials: [
      {
        id: "cred-base-gh-oidc",
        name: "Base GitHub Actions OIDC",
        type: "oidc_federation",
        subjectPattern: "repo:org/base:ref:refs/heads/main",
        lastUsedAt: "2026-12-03T14:29:10+08:00",
        expiresAt: null,
        createdAt: "2026-11-12T09:00:00+08:00",
      },
      {
        id: "cred-base-token",
        name: "Base CI Deploy Token",
        type: "deploy_token",
        tokenLastFour: "8f2a",
        secretPreview: "ac_sync_base_49d1e8c7a3b08f2a",
        lastUsedAt: "2026-12-02T16:40:00+08:00",
        expiresAt: "2027-06-01T00:00:00+08:00",
        createdAt: "2026-11-18T11:30:00+08:00",
      },
    ],
    activeSessions: [
      {
        id: "sess-base-1",
        userId: "u-linzhiyuan",
        username: "林致远",
        loginAccount: "linzhiyuan",
        sessionMask: "sid_9a4e•••f210",
        clientInfo: "Chrome 131 · macOS",
        ip: "10.24.8.15",
        lastVisitedAt: "2026-12-07T10:55:00+08:00",
        createdAt: "2026-12-07T08:40:00+08:00",
        expiresAt: "2026-12-08T08:40:00+08:00",
      },
      {
        id: "sess-base-2",
        userId: "u-chensiyu",
        username: "陈思羽",
        loginAccount: "chensiyu",
        sessionMask: "sid_3b8d•••11c4",
        clientInfo: "Safari 18 · macOS",
        ip: "10.24.11.42",
        lastVisitedAt: "2026-12-07T10:31:00+08:00",
        createdAt: "2026-12-07T09:10:00+08:00",
        expiresAt: "2026-12-08T09:10:00+08:00",
      },
      {
        id: "sess-base-3",
        userId: "u-zhouyanqing",
        username: "周晏清",
        loginAccount: "zhouyanqing",
        sessionMask: "sid_7e12•••90a8",
        clientInfo: "Edge 131 · Windows",
        ip: "10.24.6.89",
        lastVisitedAt: "2026-12-07T09:50:00+08:00",
        createdAt: "2026-12-07T09:02:00+08:00",
        expiresAt: "2026-12-08T09:02:00+08:00",
      },
    ],
    activeTokens: [
      {
        id: "tok-base-1",
        tokenMask: "m2m_81af•••c902",
        secretLastFour: "9e2c",
        scopes: ["contact:user.base:readonly", "base:record:read", "base:sync"],
        issuedAt: "2026-12-07T10:50:00+08:00",
        expiresAt: "2026-12-07T11:05:00+08:00",
      },
      {
        id: "tok-base-2",
        tokenMask: "m2m_4c90•••7e31",
        secretLastFour: "9e2c",
        scopes: ["base:record:read", "base:record:write"],
        issuedAt: "2026-12-07T10:54:00+08:00",
        expiresAt: "2026-12-07T11:09:00+08:00",
      },
    ],
    createdAt: "2026-11-10T09:00:00+08:00",
    updatedAt: "2026-12-03T14:30:00+08:00",
  },
  {
    id: "agent-builder",
    appKey: "internal.agent-builder",
    namespacePrefix: "agent",
    name: "Agent Builder",
    description: "内部智能体编排与沙箱运行平台，支持 M2M 服务互调与容器内网关鉴权",
    status: "active",
    baseUrl: "https://agent.corp.internal.local",
    tokenTtlMinutes: 10,
    apiPathPrefix: "/api",
    publicPaths: ["/health"],
    trustedOrigins: ["https://agent.corp.internal.local"],
    scopeManifestPath: "scopes.json",
    repoUrl: "https://github.com/org/agent-builder",
    branchFilter: "release/*",
    publishedScopes: [
      {
        key: "agent:config:read",
        name: "读取智能体编排配置",
        description: "查看工作区下的智能体编排图谱、工具集与运行记录",
        supportedIdentities: ["user", "app"],
        routes: [
          { method: "GET", path: "/api/configs/*", summary: "获取智能体工作流与提示词配置" },
          { method: "GET", path: "/api/runs/*", summary: "查询运行历史与执行日志" },
        ],
      },
      {
        key: "agent:run",
        name: "触发智能体对话与执行",
        description: "在工作区中发起智能体对话与异步执行任务",
        supportedIdentities: ["user", "app"],
        routes: [
          { method: "POST", path: "/api/runs", summary: "创建异步智能体执行任务" },
          { method: "POST", path: "/api/chat/*", summary: "发起实时对话流请求" },
        ],
      },
      {
        key: "agent:sandbox:exec",
        name: "沙箱容器脚本执行",
        description: "允许智能体在隔离容器内运行脚本与终端命令",
        supportedIdentities: ["user", "app"],
        routes: [
          { method: "POST", path: "/api/sandbox/exec", summary: "在隔离容器中执行命令" },
        ],
      },
      {
        key: "agent:model:manage",
        name: "管理模型路由与上游凭据",
        description: "配置模型路由策略、调用配额与上游服务 API 密钥",
        supportedIdentities: ["user"],
        routes: [
          { method: "PUT", path: "/api/models/*", summary: "更新模型路由与配额配置" },
          { method: "DELETE", path: "/api/models/*", summary: "移除已配置的模型渠道" },
        ],
      },
    ],
    scopeSyncHistory: [
      {
        id: "sync-agent-1",
        commitHash: "4c19d7e",
        status: "succeeded",
        manifestPath: "scopes.json",
        summary: "同步 4 项 Scope 与沙箱执行路由",
        addedCount: 1,
        updatedCount: 1,
        removedCount: 0,
        createdAt: "2026-12-03T11:45:00+08:00",
      },
    ],
    permissions: {
      user: ["openid", "profile", "agent:config:read", "agent:run", "base:record:read"],
      app: ["agent:config:read", "agent:run", "agent:sandbox:exec", "base:record:read"],
    },
    clientSecrets: [
      {
        id: "sec-agent-1",
        lastFour: "3a71",
        secretPreview: "ac_sec_agent_109d4c2a8b5f3a71",
        createdBy: "陈思羽",
        createdAt: "2026-11-14T10:40:00+08:00",
        lastUsedAt: "2026-12-07T10:52:00+08:00",
      },
    ],
    syncCredentials: [
      {
        id: "cred-agent-gh",
        name: "Agent Builder GitHub Deploy Token",
        type: "deploy_token",
        tokenLastFour: "5d91",
        secretPreview: "ac_sync_agent_6b12f90e44c25d91",
        lastUsedAt: "2026-12-03T11:44:50+08:00",
        expiresAt: "2027-06-01T00:00:00+08:00",
        createdAt: "2026-11-15T14:20:00+08:00",
      },
    ],
    activeSessions: [
      {
        id: "sess-agent-1",
        userId: "u-chensiyu",
        username: "陈思羽",
        loginAccount: "chensiyu",
        sessionMask: "sid_3b8d•••11c4",
        clientInfo: "Safari 18 · macOS",
        ip: "10.24.11.42",
        lastVisitedAt: "2026-12-07T10:48:00+08:00",
        createdAt: "2026-12-07T09:10:00+08:00",
        expiresAt: "2026-12-08T09:10:00+08:00",
      },
    ],
    activeTokens: [
      {
        id: "tok-agent-1",
        tokenMask: "m2m_19f0•••ab42",
        secretLastFour: "3a71",
        scopes: ["agent:config:read", "agent:run", "base:record:read"],
        issuedAt: "2026-12-07T10:52:00+08:00",
        expiresAt: "2026-12-07T11:02:00+08:00",
      },
    ],
    createdAt: "2026-11-14T10:30:00+08:00",
    updatedAt: "2026-12-03T11:45:00+08:00",
  },
  {
    id: "docs-hub",
    appKey: "internal.docs-hub",
    namespacePrefix: "docs",
    name: "内部知识库",
    description: "研发规范、架构设计文档与全员公告中心，基于共享二级域 Cookie 实现无感单点登录",
    status: "active",
    baseUrl: "https://docs.corp.internal.local",
    tokenTtlMinutes: 30,
    apiPathPrefix: "/api",
    publicPaths: ["/health", "/robots.txt"],
    trustedOrigins: ["https://docs.corp.internal.local"],
    scopeManifestPath: "scopes.json",
    repoUrl: "https://github.com/org/docs-hub",
    branchFilter: "main",
    publishedScopes: [
      {
        key: "docs:doc:read",
        name: "阅读知识空间与文档",
        description: "阅读全员公开文档与所属团队空间内容",
        supportedIdentities: ["user", "app"],
        routes: [
          { method: "GET", path: "/api/spaces/*", summary: "获取知识空间目录树" },
          { method: "GET", path: "/api/pages/*", summary: "读取文档正文与元数据" },
        ],
      },
      {
        key: "docs:doc:write",
        name: "新建与编辑文档内容",
        description: "新建页面、维护版本目录与提交评论",
        supportedIdentities: ["user", "app"],
        routes: [
          { method: "POST", path: "/api/pages", summary: "新建知识库文档" },
          { method: "PUT", path: "/api/pages/*", summary: "更新文档正文或目录位置" },
        ],
      },
      {
        key: "docs:space:manage",
        name: "管理知识空间与协作成员",
        description: "调整知识空间可见性、外部分享策略与归档配置",
        supportedIdentities: ["user"],
        routes: [
          { method: "PATCH", path: "/api/spaces/*", summary: "修改知识空间可见性与分享策略" },
          { method: "DELETE", path: "/api/spaces/*", summary: "归档或删除知识空间" },
        ],
      },
    ],
    scopeSyncHistory: [
      {
        id: "sync-docs-1",
        commitHash: "1e56f90",
        status: "succeeded",
        manifestPath: "scopes.json",
        summary: "同步 3 项文档权限与网关路由规则",
        addedCount: 0,
        updatedCount: 3,
        removedCount: 0,
        createdAt: "2026-11-29T18:00:00+08:00",
      },
    ],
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
    clientSecrets: [
      {
        id: "sec-docs-1",
        lastFour: "6d18",
        secretPreview: "ac_sec_docs_77a21e4c9f0b6d18",
        createdBy: "周晏清",
        createdAt: "2026-10-18T12:15:00+08:00",
        lastUsedAt: "2026-12-06T17:20:00+08:00",
      },
    ],
    syncCredentials: [
      {
        id: "cred-docs-gh",
        name: "Docs Hub GitHub Actions OIDC",
        type: "oidc_federation",
        subjectPattern: "repo:org/docs-hub:ref:refs/heads/main",
        lastUsedAt: "2026-11-29T17:59:40+08:00",
        expiresAt: null,
        createdAt: "2026-10-20T08:00:00+08:00",
      },
    ],
    activeSessions: [
      {
        id: "sess-docs-1",
        userId: "u-zhouyanqing",
        username: "周晏清",
        loginAccount: "zhouyanqing",
        sessionMask: "sid_7e12•••90a8",
        clientInfo: "Edge 131 · Windows",
        ip: "10.24.6.89",
        lastVisitedAt: "2026-12-07T10:12:00+08:00",
        createdAt: "2026-12-07T09:02:00+08:00",
        expiresAt: "2026-12-08T09:02:00+08:00",
      },
    ],
    activeTokens: [],
    createdAt: "2026-10-18T12:00:00+08:00",
    updatedAt: "2026-11-29T18:00:00+08:00",
  },
  {
    id: "analytics-studio",
    appKey: "internal.analytics-studio",
    namespacePrefix: "analytics",
    name: "数据指标平台",
    description: "经营分析看板与 SQL 自助查询工作台，当前处于停用状态，网关将拒绝流量进入",
    status: "disabled",
    baseUrl: "https://bi.corp.internal.local",
    tokenTtlMinutes: 15,
    apiPathPrefix: "/api",
    publicPaths: ["/health"],
    trustedOrigins: ["https://bi.corp.internal.local"],
    scopeManifestPath: "scopes.json",
    repoUrl: "https://github.com/org/analytics-studio",
    branchFilter: "main",
    publishedScopes: [
      {
        key: "analytics:dashboard:read",
        name: "查询经营指标看板",
        description: "访问脱敏后的业务聚合指标与趋势分析看板",
        supportedIdentities: ["user", "app"],
        routes: [
          { method: "GET", path: "/api/dashboards/*", summary: "获取指标看板配置与聚合图表数据" },
        ],
      },
      {
        key: "analytics:sql:query",
        name: "执行明文数仓 SQL 查询",
        description: "执行自定义数仓查询并读取明细数据表字段",
        supportedIdentities: ["user", "app"],
        routes: [
          { method: "POST", path: "/api/sql/query", summary: "提交只读 SQL 查询并返回结果集" },
        ],
      },
    ],
    scopeSyncHistory: [
      {
        id: "sync-bi-1",
        commitHash: "88f10d4",
        status: "failed",
        manifestPath: "scopes.json",
        summary: "Scope 前缀校验失败，已拦截同步",
        addedCount: 0,
        updatedCount: 0,
        removedCount: 0,
        errorMessage: "不允许声明非 analytics: 前缀的 Scope（检测到 warehouse:sql:query）",
        createdAt: "2026-12-02T09:30:00+08:00",
      },
      {
        id: "sync-bi-2",
        commitHash: "c338a12",
        status: "succeeded",
        manifestPath: "scopes.json",
        summary: "初始化 2 项指标查询 Scope 与路由",
        addedCount: 2,
        updatedCount: 0,
        removedCount: 0,
        createdAt: "2026-11-26T16:45:00+08:00",
      },
    ],
    permissions: {
      user: ["openid", "analytics:dashboard:read"],
      app: ["analytics:dashboard:read"],
    },
    clientSecrets: [
      {
        id: "sec-bi-1",
        lastFour: "e409",
        secretPreview: "ac_sec_bi_55b0f218c7d9e409",
        createdBy: "沈若琳",
        createdAt: "2026-11-02T11:10:00+08:00",
        lastUsedAt: "2026-11-26T16:44:00+08:00",
      },
    ],
    syncCredentials: [
      {
        id: "cred-bi-token",
        name: "BI GitHub Deploy Token",
        type: "deploy_token",
        tokenLastFour: "c19e",
        secretPreview: "ac_sync_bi_71a9b3d02f4ec19e",
        lastUsedAt: "2026-12-02T09:29:45+08:00",
        expiresAt: "2027-03-01T00:00:00+08:00",
        createdAt: "2026-11-05T14:00:00+08:00",
      },
    ],
    activeSessions: [],
    activeTokens: [],
    createdAt: "2026-11-02T11:00:00+08:00",
    updatedAt: "2026-12-02T09:30:00+08:00",
  },
];

export function deriveNamespacePrefix(appKey: string): string {
  const stripped = appKey.trim().replace(/^internal\./, "").toLowerCase();
  const segment = stripped.split(/[.-]/).find(Boolean) ?? "app";
  return segment.replace(/[^a-z0-9_]/g, "") || "app";
}

export function getScopeSyncStatus(app: Pick<InternalApp, "scopeSyncHistory">): ScopeSyncStatus {
  const latest = app.scopeSyncHistory[0];
  if (!latest) return "never";
  return latest.status === "succeeded" ? "synced" : "failed";
}

export function randomShortHash(): string {
  return Math.floor(Math.random() * 0x0fffffff)
    .toString(16)
    .padStart(7, "0");
}

export function buildScopeCatalog(
  apps: readonly Pick<InternalApp, "id" | "name" | "baseUrl" | "publishedScopes">[],
): CatalogScope[] {
  const catalog: CatalogScope[] = PLATFORM_PUBLISHED_SCOPES.map((scope) => ({
    ...scope,
    providerId: PLATFORM_SCOPE_PROVIDER_ID,
    providerName: "平台",
    providerKind: "platform",
  }));

  const seen = new Set<string>();
  const sourceApps = apps.length > 0 ? apps : INITIAL_INTERNAL_APPS;

  for (const app of sourceApps) {
    if (seen.has(app.id)) continue;
    seen.add(app.id);
    for (const scope of app.publishedScopes) {
      catalog.push({
        key: scope.key,
        name: scope.name,
        description: scope.description,
        supportedIdentities: scope.supportedIdentities,
        routes: scope.routes,
        providerId: app.id,
        providerName: app.name,
        providerKind: "app",
        providerBaseUrl: app.baseUrl,
      });
    }
  }

  return catalog;
}

const DEFAULT_CATALOG_SCOPE_MAP = new Map(
  buildScopeCatalog(INITIAL_INTERNAL_APPS).map((item) => [item.key, item]),
);

export function getCatalogScopeByKey(
  key: string,
  catalog?: readonly CatalogScope[],
): CatalogScope | undefined {
  if (catalog) {
    return catalog.find((item) => item.key === key);
  }
  return DEFAULT_CATALOG_SCOPE_MAP.get(key);
}

export function normalizePermissionGrants(
  grants: AppPermissionGrants,
  catalog?: readonly CatalogScope[],
): AppPermissionGrants {
  const lookup = catalog
    ? new Map(catalog.map((item) => [item.key, item]))
    : DEFAULT_CATALOG_SCOPE_MAP;

  const validUser = grants.user.filter((key) => {
    const scope = lookup.get(key);
    return Boolean(scope?.supportedIdentities.includes("user"));
  });
  const validApp = grants.app.filter((key) => {
    const scope = lookup.get(key);
    return Boolean(scope?.supportedIdentities.includes("app"));
  });

  const user = Array.from(new Set(["openid", ...validUser]));
  const app = Array.from(new Set(validApp));
  return { user, app };
}

export function buildDefaultOidcSubject(
  app: Pick<InternalApp, "id" | "repoUrl" | "branchFilter">,
): string {
  let ownerRepo = `org/${app.id}`;
  try {
    const parsed = new URL(app.repoUrl);
    const segments = parsed.pathname
      .replace(/^\/+|\/+$/g, "")
      .replace(/\.git$/i, "")
      .split("/")
      .filter(Boolean);
    if (segments.length >= 2) {
      ownerRepo = `${segments[segments.length - 2]}/${segments[segments.length - 1]}`;
    }
  } catch {
    // Keep fallback owner/repo
  }
  const branch = app.branchFilter.trim() || "main";
  return `repo:${ownerRepo}:ref:refs/heads/${branch}`;
}

export function buildIntegrationSnippet(
  app: InternalApp,
  template: "scopes" | "github" | "traefik" | "m2m",
  authOrigin = "https://auth.corp.internal.local",
): string {
  const cleanAuthOrigin = authOrigin.replace(/\/+$/, "");

  if (template === "m2m") {
    const defaultScope = app.permissions.app.join(" ") || `${app.namespacePrefix}:read`;
    return [
      `// 零依赖 M2M 客户端（内存缓存 + 过期前 60s 自动刷新 + 并发去重）`,
      `const tokenCache = new Map();`,
      `const inflight = new Map();`,
      ``,
      `export async function getM2MToken(scope = "${defaultScope}") {`,
      `  const cached = tokenCache.get(scope);`,
      `  if (cached && cached.expiresAt - Date.now() > 60_000) return cached.token;`,
      `  if (inflight.has(scope)) return inflight.get(scope);`,
      ``,
      `  const req = fetch("${cleanAuthOrigin}/oauth/token", {`,
      `    method: "POST",`,
      `    headers: { "Content-Type": "application/x-www-form-urlencoded" },`,
      `    body: new URLSearchParams({`,
      `      grant_type: "client_credentials",`,
      `      client_id: process.env.AUTH_CLIENT_ID ?? "${app.appKey}",`,
      `      client_secret: process.env.AUTH_CLIENT_SECRET ?? "",`,
      `      scope,`,
      `    }),`,
      `  })`,
      `    .then(async (res) => {`,
      `      if (!res.ok) throw new Error(\`Token exchange failed: \${res.status}\`);`,
      `      const data = await res.json();`,
      `      tokenCache.set(scope, {`,
      `        token: data.access_token,`,
      `        expiresAt: Date.now() + data.expires_in * 1000,`,
      `      });`,
      `      return data.access_token;`,
      `    })`,
      `    .finally(() => inflight.delete(scope));`,
      ``,
      `  inflight.set(scope, req);`,
      `  return req;`,
      `}`,
      ``,
      `// 经 Traefik 网关调用目标子应用`,
      `export async function callInternalApi(url, scope = "${defaultScope}", init = {}) {`,
      `  const token = await getM2MToken(scope);`,
      `  return fetch(url, {`,
      `    ...init,`,
      `    headers: { ...init.headers, Authorization: \`Bearer \${token}\` },`,
      `  });`,
      `}`,
    ].join("\n");
  }

  if (template === "scopes") {
    const scopes =
      app.publishedScopes.length > 0
        ? app.publishedScopes
        : [
            {
              key: `${app.namespacePrefix}:item:read`,
              name: "读取业务数据",
              description: "读取当前子应用的核心资源列表",
              supportedIdentities: ["user", "app"],
              routes: [
                { method: "GET", path: "/api/items/*", summary: "分页查询核心业务数据列表" },
              ],
            },
          ];

    return JSON.stringify(
      {
        app: app.appKey,
        namespace: app.namespacePrefix,
        scopes: scopes.map((scope) => ({
          key: scope.key,
          name: scope.name,
          description: scope.description,
          supportedIdentities: scope.supportedIdentities,
          routes: scope.routes,
        })),
      },
      null,
      2,
    );
  }

  if (template === "github") {
    const useOidc = app.syncCredentials.some((item) => item.type === "oidc_federation");
    const lines = [
      `name: Deploy & Sync Auth Scopes`,
      `on:`,
      `  push:`,
      `    branches: ["${app.branchFilter || "main"}"]`,
      `    paths: ["${app.scopeManifestPath}"]`,
      `permissions:`,
      `  contents: read`,
      ...(useOidc ? [`  id-token: write`] : []),
      `jobs:`,
      `  sync-and-deploy:`,
      `    runs-on: ubuntu-latest`,
      `    steps:`,
      `      - uses: actions/checkout@v4`,
      ``,
      `      - name: Sync ${app.scopeManifestPath} to Auth Center`,
      `        env:`,
      `          AUTH_CENTER_URL: ${cleanAuthOrigin}`,
      ...(useOidc
        ? []
        : [`          SYNC_TOKEN: \${{ secrets.AUTH_CENTER_SYNC_TOKEN }}`]),
      `        run: |`,
      ...(useOidc
        ? [
            `          OIDC_JWT=$(curl -fsSL -H "Authorization: bearer $ACTIONS_ID_TOKEN_REQUEST_TOKEN" "$ACTIONS_ID_TOKEN_REQUEST_URL&audience=${cleanAuthOrigin}" | jq -r '.value')`,
            `          curl -fsSL -X PUT "$AUTH_CENTER_URL/internal/scopes/sync" \\`,
            `            -H "Authorization: Bearer $OIDC_JWT" \\`,
            `            -H "Content-Type: application/json" \\`,
            `            --data-binary @"${app.scopeManifestPath}"`,
          ]
        : [
            `          curl -fsSL -X PUT "$AUTH_CENTER_URL/internal/scopes/sync" \\`,
            `            -H "Authorization: Bearer $SYNC_TOKEN" \\`,
            `            -H "Content-Type: application/json" \\`,
            `            --data-binary @"${app.scopeManifestPath}"`,
          ]),
      ``,
      `      - name: Build & Deploy Docker Service`,
      `        run: |`,
      `          docker compose -f compose.yaml up -d --build ${app.id}`,
    ];
    return lines.join("\n");
  }

  let host = `${app.namespacePrefix}.corp.internal.local`;
  try {
    host = new URL(app.baseUrl).host || host;
  } catch {
    // Keep derived host fallback
  }

  return [
    `services:`,
    `  ${app.id}:`,
    `    image: registry.internal.local/${app.id}:latest`,
    `    networks:`,
    `      - internal-net`,
    `    environment:`,
    `      AUTH_CLIENT_ID: ${app.appKey}`,
    `      AUTH_CLIENT_SECRET: \${AUTH_CLIENT_SECRET}`,
    `    healthcheck:`,
    `      test: ["CMD", "wget", "-qO-", "http://127.0.0.1:3000/health"]`,
    `      interval: 5s`,
    `      timeout: 3s`,
    `      retries: 3`,
    `    labels:`,
    `      - "traefik.enable=true"`,
    `      - "traefik.http.routers.${app.id}.rule=Host(\`${host}\`)"`,
    `      - "traefik.http.routers.${app.id}.entrypoints=websecure"`,
    `      - "traefik.http.routers.${app.id}.tls=true"`,
    `      - "traefik.http.routers.${app.id}.middlewares=node-forward-auth@file"`,
    `      - "traefik.http.services.${app.id}.loadbalancer.server.port=3000"`,
  ].join("\n");
}

export function buildAppTokenExample(
  app: InternalApp,
  authOrigin = "https://auth.corp.internal.local",
): string {
  const cleanAuthOrigin = authOrigin.replace(/\/+$/, "");
  const appScopes = app.permissions.app;
  const lines = [
    `# 1. 服务端使用 client_credentials 换取 M2M 令牌`,
    `POST ${cleanAuthOrigin}/oauth/token`,
    `Content-Type: application/x-www-form-urlencoded`,
    ``,
    `grant_type=client_credentials`,
    `  &client_id=${app.appKey}`,
    `  &client_secret=<CLIENT_SECRET>`,
  ];

  if (appScopes.length > 0) {
    lines.push(`  &scope=${appScopes.join("%20")}`);
    lines.push(``);
    lines.push(`# 2. 携带 Bearer 令牌经 Traefik 网关调用目标子应用`);
    lines.push(`GET https://target.corp.internal.local/api/...`);
    lines.push(`Authorization: Bearer <ACCESS_TOKEN>`);
  } else {
    lines.push(`# 暂未开通任何应用身份 Scope`);
  }
  return lines.join("\n");
}

export function buildGatewayHeadersExample(app: InternalApp): string {
  return [
    `// Traefik ForwardAuth 校验通过后，向子应用注入可信请求头`,
    `// 子应用无需引入任何 OAuth / JWT 依赖，直接读取请求头即可`,
    ``,
    `X-User-Id: u-linzhiyuan          // 浏览器 Cookie 访问时为当前登录用户 ID`,
    `X-Client-Id: ${app.appKey}       // M2M 调用时为调用方应用标识`,
    `X-Scopes: ${app.permissions.user.slice(0, 3).join(" ")}`,
    ``,
    `// Node.js 业务接口示例`,
    `const userId = req.headers["x-user-id"];`,
    `const clientId = req.headers["x-client-id"];`,
    `const scopes = (req.headers["x-scopes"] ?? "").split(" ").filter(Boolean);`,
  ].join("\n");
}

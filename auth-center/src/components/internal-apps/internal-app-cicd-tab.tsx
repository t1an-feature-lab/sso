"use client";

import { Fragment, useId, useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Code } from "@astryxdesign/core/Code";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  formatEndpointRoute,
  getScopeSyncStatus,
  SCOPE_SYNC_STATUS_META,
  type InternalApp,
} from "@/common/internal-apps-mock";
import { useAppToast } from "@/components/app-toast";
import { HistoryIcon, ShieldIcon, SlidersIcon } from "@/components/internal-apps/icons";
import {
  ScopeEndpointsDrawer,
  type ScopeEndpointSheetData,
} from "@/components/internal-apps/scope-endpoints-drawer";
import {
  SecondaryVerticalNav,
  type SecondaryNavItem,
} from "@/components/internal-apps/secondary-vertical-nav";
import { useInternalAppsStore } from "@/components/internal-apps/use-internal-apps-store";

export const CICD_SECTIONS = ["settings", "scopes", "history"] as const;
export type CiCdSection = (typeof CICD_SECTIONS)[number];

const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Shanghai",
});

const subscribeNoop = () => () => {};
const getClientOrigin = () => window.location.origin;
const getServerOrigin = () => "https://auth.corp.internal.local";

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function SyncConfigSection({ app }: { app: InternalApp }) {
  const toast = useAppToast();
  const { updateCiCdConfig } = useInternalAppsStore();
  const authOrigin = useSyncExternalStore(subscribeNoop, getClientOrigin, getServerOrigin);

  const [repoUrl, setRepoUrl] = useState(app.repoUrl);
  const [branchFilter, setBranchFilter] = useState(app.branchFilter);
  const [scopeManifestPath, setScopeManifestPath] = useState(app.scopeManifestPath);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const syncStatus = getScopeSyncStatus(app);
  const syncMeta = SCOPE_SYNC_STATUS_META[syncStatus];
  const latestSync = app.scopeSyncHistory[0] ?? null;
  const syncEndpoint = `${authOrigin}/internal/scopes/sync`;

  const fieldStatus = (field: string) =>
    errors[field] ? { type: "error" as const, message: errors[field] } : undefined;

  async function copyEndpoint() {
    try {
      await navigator.clipboard.writeText(syncEndpoint);
      toast({ body: "Scope 同步端点已复制", uniqueID: "internal-app-cicd-copy" });
    } catch {
      toast({ body: "复制失败，请手动复制", type: "error", uniqueID: "internal-app-cicd-copy" });
    }
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};

    const trimmedRepo = repoUrl.trim();
    const trimmedBranch = branchFilter.trim();
    const trimmedPath = scopeManifestPath.trim().replace(/^\/+/, "");

    if (!trimmedRepo || !isValidHttpUrl(trimmedRepo)) {
      nextErrors.repoUrl = "请输入有效的 GitHub 仓库地址";
    }
    if (!trimmedBranch) {
      nextErrors.branchFilter = "请输入监听分支规则";
    }
    if (!trimmedPath) {
      nextErrors.scopeManifestPath = "请输入 Scope 声明文件路径";
    } else if (!trimmedPath.endsWith(".json")) {
      nextErrors.scopeManifestPath = "声明文件需为 .json 格式";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast({ body: "请检查同步配置中的错误提示", type: "error", uniqueID: "internal-app-cicd-save" });
      return;
    }

    setErrors({});
    setRepoUrl(trimmedRepo.replace(/\/+$/, ""));
    setBranchFilter(trimmedBranch);
    setScopeManifestPath(trimmedPath);
    updateCiCdConfig(app.id, {
      repoUrl: trimmedRepo,
      branchFilter: trimmedBranch,
      scopeManifestPath: trimmedPath,
    });
    toast({ body: "GitHub Actions 同步配置已保存", uniqueID: "internal-app-cicd-save" });
  }

  return (
    <form onSubmit={handleSave} noValidate>
      <Card padding={5}>
        <VStack gap={5}>
          <VStack gap={0.5}>
            <Heading level={3} accessibilityLevel={2}>
              GitHub Actions 同步配置
            </Heading>
            <Text type="supporting" color="secondary">
              配置代码仓库、监听分支与 Scope 声明文件路径，GitHub Actions 推送时自动校验命名空间前缀
            </Text>
          </VStack>

          <FormLayout defaultOptionality="required">
            <TextInput
              label="GitHub 仓库"
              type="url"
              value={repoUrl}
              onChange={(value) => {
                setRepoUrl(value);
                if (errors.repoUrl) setErrors((prev) => ({ ...prev, repoUrl: "" }));
              }}
              placeholder="https://github.com/org/repo"
              status={fieldStatus("repoUrl")}
              hasSpellCheck={false}
              autoCapitalize="none"
              hasAutoCorrect={false}
              isRequired
              width="100%"
            />

            <div className="internal-app-two-col">
              <TextInput
                label="监听分支"
                value={branchFilter}
                onChange={(value) => {
                  setBranchFilter(value);
                  if (errors.branchFilter) setErrors((prev) => ({ ...prev, branchFilter: "" }));
                }}
                placeholder="main"
                status={fieldStatus("branchFilter")}
                hasSpellCheck={false}
                autoCapitalize="none"
                hasAutoCorrect={false}
                isRequired
                width="100%"
              />
              <TextInput
                label="Scope 声明路径"
                value={scopeManifestPath}
                onChange={(value) => {
                  setScopeManifestPath(value);
                  if (errors.scopeManifestPath) {
                    setErrors((prev) => ({ ...prev, scopeManifestPath: "" }));
                  }
                }}
                placeholder=".auth-center/scopes.json"
                status={fieldStatus("scopeManifestPath")}
                hasSpellCheck={false}
                autoCapitalize="none"
                hasAutoCorrect={false}
                isRequired
                width="100%"
              />
            </div>

            <HStack gap={2} vAlign="end">
              <StackItem size="fill" style={{ minInlineSize: 0 }}>
                <TextInput
                  label="Scope 同步端点"
                  value={syncEndpoint}
                  isReadOnly
                  width="100%"
                />
              </StackItem>
              <IconButton
                label="复制 Scope 同步端点"
                tooltip="复制 Scope 同步端点"
                icon={<Icon icon="copy" size="sm" />}
                onClick={copyEndpoint}
              />
            </HStack>

            <TextInput
              label="Scope 前缀约束"
              value={`${app.namespacePrefix}:*`}
              description="仅允许同步该前缀下的 Scope，防止越权覆盖其他子应用权限"
              isReadOnly
              width="100%"
            />
          </FormLayout>

          <Divider />

          <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
            <HStack gap={2} vAlign="center" wrap="wrap">
              <StatusDot variant={syncMeta.dotVariant} label={syncMeta.label} />
              <Text type="supporting" weight="medium">
                {syncMeta.label}
              </Text>
              {latestSync ? (
                <>
                  <Code>{`#${latestSync.commitHash}`}</Code>
                  <Text type="supporting" color="secondary" className="tabular-nums">
                    {dateFormatter.format(new Date(latestSync.createdAt))}
                  </Text>
                </>
              ) : (
                <Text type="supporting" color="secondary">
                  尚未收到同步请求
                </Text>
              )}
            </HStack>

            <Button label="保存配置" type="submit" variant="primary" />
          </HStack>
        </VStack>
      </Card>
    </form>
  );
}

function PublishedScopesSection({
  app,
  onGoToIntegrations,
}: {
  app: InternalApp;
  onGoToIntegrations: () => void;
}) {
  const [query, setQuery] = useState("");
  const [inspectingScope, setInspectingScope] = useState<ScopeEndpointSheetData | null>(null);
  const normalizedQuery = query.trim().toLowerCase();

  const visibleScopes = useMemo(() => {
    if (!normalizedQuery) return app.publishedScopes;
    return app.publishedScopes.filter((scope) => {
      const routeFields = scope.routes.flatMap((route) => [
        route.method,
        route.path,
        route.summary,
      ]);
      return [scope.key, scope.name, scope.description, ...routeFields].some((field) =>
        field.toLowerCase().includes(normalizedQuery),
      );
    });
  }, [app.publishedScopes, normalizedQuery]);

  return (
    <VStack gap={4}>
      <VStack gap={0.5}>
        <Heading level={3} accessibilityLevel={2}>
          暴露的 Scope 与路由
        </Heading>
        <Text type="supporting" color="secondary">
          {`由 GitHub Actions 从 ${app.scopeManifestPath} 自动同步，供网关路由鉴权与其他子应用申请`}
        </Text>
      </VStack>

      {app.publishedScopes.length > 0 && (
        <TextInput
          label="搜索暴露的 Scope"
          isLabelHidden
          type="search"
          value={query}
          onChange={setQuery}
          placeholder="搜索 Scope 标识、名称或网关路由"
          startIcon={<Icon icon="search" size="sm" />}
          hasClear
          width="100%"
        />
      )}

      <Card padding={0}>
        {app.publishedScopes.length === 0 ? (
          <div style={{ padding: "var(--spacing-6)" }}>
            <EmptyState
              title="尚未同步任何 Scope 声明"
              description="请在仓库维护声明文件并配置 GitHub Actions 同步凭证"
              icon={<Icon icon={ShieldIcon} size="lg" />}
              actions={
                <Button
                  label="前往凭证与接入"
                  variant="primary"
                  onClick={onGoToIntegrations}
                />
              }
            />
          </div>
        ) : visibleScopes.length === 0 ? (
          <div style={{ padding: "var(--spacing-6)" }}>
            <EmptyState
              title="没有匹配的 Scope"
              description="尝试调整搜索关键词"
              icon={<Icon icon={ShieldIcon} size="lg" />}
              actions={<Button label="清空搜索" onClick={() => setQuery("")} />}
            />
          </div>
        ) : (
          <div role="list" aria-label="本应用暴露的 Scope 与路由">
            {visibleScopes.map((scope, index) => {
              const previewRoutes = scope.routes.slice(0, 2);
              const extraCount = scope.routes.length - previewRoutes.length;

              return (
                <Fragment key={scope.key}>
                  {index > 0 && <Divider />}
                  <div role="listitem" style={{ padding: "var(--spacing-4) var(--spacing-5)" }}>
                    <HStack gap={4} vAlign="center" hAlign="between">
                      <StackItem size="fill" style={{ minInlineSize: 0 }}>
                        <VStack gap={2}>
                          <HStack gap={2} vAlign="center" wrap="wrap">
                            <Text type="label">{scope.name}</Text>
                            <Code>{scope.key}</Code>
                            {scope.supportedIdentities.includes("user") && (
                              <Badge label="用户身份" variant="info" />
                            )}
                            {scope.supportedIdentities.includes("app") && (
                              <Badge label="应用身份" variant="purple" />
                            )}
                          </HStack>
                          <Text type="supporting" color="secondary">
                            {scope.description}
                          </Text>
                          {previewRoutes.length > 0 && (
                            <HStack gap={1.5} vAlign="center" wrap="wrap">
                              <Text type="supporting" color="secondary">
                                网关路由：
                              </Text>
                              {previewRoutes.map((route, routeIndex) => {
                                const routeLabel = formatEndpointRoute(route);
                                return (
                                  <Code key={`${routeLabel}-${routeIndex}`}>{routeLabel}</Code>
                                );
                              })}
                              {extraCount > 0 && (
                                <Text type="supporting" color="secondary">
                                  {`等 ${scope.routes.length} 个接口`}
                                </Text>
                              )}
                            </HStack>
                          )}
                        </VStack>
                      </StackItem>

                      <div style={{ flexShrink: 0 }}>
                        <Button
                          label={
                            scope.routes.length > 0
                              ? `查看接口（${scope.routes.length}）`
                              : "查看详情"
                          }
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setInspectingScope({
                              key: scope.key,
                              name: scope.name,
                              description: scope.description,
                              providerName: app.name,
                              providerBaseUrl: app.baseUrl,
                              supportedIdentities: scope.supportedIdentities,
                              routes: scope.routes,
                            })
                          }
                        />
                      </div>
                    </HStack>
                  </div>
                </Fragment>
              );
            })}
          </div>
        )}
      </Card>

      <ScopeEndpointsDrawer
        scope={inspectingScope}
        isOpen={inspectingScope !== null}
        onOpenChange={(open) => {
          if (!open) setInspectingScope(null);
        }}
      />
    </VStack>
  );
}

function SyncHistorySection({ app }: { app: InternalApp }) {
  return (
    <VStack gap={4}>
      <VStack gap={0.5}>
        <Heading level={3} accessibilityLevel={2}>
          同步记录
        </Heading>
        <Text type="supporting" color="secondary">
          展示 GitHub Actions 调用 PUT /internal/scopes/sync 的历史记录与校验结果
        </Text>
      </VStack>

      <Card padding={0}>
        {app.scopeSyncHistory.length === 0 ? (
          <div style={{ padding: "var(--spacing-6)" }}>
            <EmptyState
              title="暂无同步记录"
              description="触发 GitHub Actions 同步后，记录将实时展示在此处"
              icon={<Icon icon={HistoryIcon} size="lg" />}
            />
          </div>
        ) : (
          <div role="list" aria-label="Scope 同步记录">
            {app.scopeSyncHistory.map((record, index) => (
              <Fragment key={record.id}>
                {index > 0 && <Divider />}
                <div role="listitem" style={{ padding: "var(--spacing-4) var(--spacing-5)" }}>
                  <VStack gap={2}>
                    <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
                      <HStack gap={2} vAlign="center" wrap="wrap">
                        <Code>{`#${record.commitHash}`}</Code>
                        <Badge
                          label={record.status === "succeeded" ? "同步成功" : "已拦截"}
                          variant={record.status === "succeeded" ? "success" : "error"}
                        />
                        <Code>{record.manifestPath}</Code>
                      </HStack>
                      <Text type="supporting" color="secondary" className="tabular-nums">
                        {dateFormatter.format(new Date(record.createdAt))}
                      </Text>
                    </HStack>
                    <Text type="supporting">{record.summary}</Text>
                    {record.status === "succeeded" ? (
                      <Text type="supporting" color="secondary" className="tabular-nums">
                        {`新增 ${record.addedCount} · 更新 ${record.updatedCount} · 移除 ${record.removedCount}`}
                      </Text>
                    ) : (
                      record.errorMessage && (
                        <Text type="supporting" style={{ color: "var(--color-text-error)" }}>
                          {record.errorMessage}
                        </Text>
                      )
                    )}
                  </VStack>
                </div>
              </Fragment>
            ))}
          </div>
        )}
      </Card>
    </VStack>
  );
}

export function InternalAppCiCdTab({
  app,
  section,
  onSectionChange,
  onGoToIntegrations,
}: {
  app: InternalApp;
  section: CiCdSection;
  onSectionChange: (nextSection: CiCdSection) => void;
  onGoToIntegrations: () => void;
}) {
  const panelPrefix = useId();
  const syncStatus = getScopeSyncStatus(app);
  const syncMeta = SCOPE_SYNC_STATUS_META[syncStatus];

  const items: readonly SecondaryNavItem[] = [
    { value: "settings", label: "同步配置", icon: SlidersIcon },
    {
      value: "scopes",
      label: "暴露的 Scope",
      icon: ShieldIcon,
      endContent:
        syncStatus === "failed" ? (
          <StatusDot variant={syncMeta.dotVariant} label={syncMeta.label} />
        ) : undefined,
    },
    { value: "history", label: "同步记录", icon: HistoryIcon },
  ];

  const activeSection: CiCdSection = items.some((item) => item.value === section)
    ? section
    : "settings";

  return (
    <SecondaryVerticalNav
      ariaLabel="CI/CD 子导航"
      items={items}
      value={activeSection}
      onChange={(next) => onSectionChange(next as CiCdSection)}
      panelIdPrefix={panelPrefix}
    >
      {activeSection === "settings" && <SyncConfigSection app={app} />}
      {activeSection === "scopes" && (
        <PublishedScopesSection app={app} onGoToIntegrations={onGoToIntegrations} />
      )}
      {activeSection === "history" && <SyncHistorySection app={app} />}
    </SecondaryVerticalNav>
  );
}

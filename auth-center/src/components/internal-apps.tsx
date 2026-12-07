"use client";

import { useState } from "react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { DropdownMenu, DropdownMenuDivider, DropdownMenuItem } from "@astryxdesign/core/DropdownMenu";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Link } from "@astryxdesign/core/Link";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { applicationIdenticon } from "@/common/application-identicon";
import {
  getScopeSyncStatus,
  SCOPE_SYNC_STATUS_META,
  type InternalApp,
} from "@/common/internal-apps-mock";
import { useAppToast } from "@/components/app-toast";
import { PageHeading } from "@/components/page-heading";
import { CreateInternalAppDialog } from "@/components/internal-apps/create-internal-app-dialog";
import { PlusIcon, RefreshIcon } from "@/components/internal-apps/icons";
import { useInternalAppsStore } from "@/components/internal-apps/use-internal-apps-store";
import "@/components/internal-apps/internal-apps.css";

function formatAppUrl(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, "");
}

function getSafeHttpUrl(baseUrl: string): string | null {
  const trimmed = baseUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function InternalApps() {
  const toast = useAppToast();
  const { apps, toggleAppStatus, deleteApp, resetDemoData } = useInternalAppsStore();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [confirmation, setConfirmation] = useState<{
    app: InternalApp;
    type: "status" | "delete";
  } | null>(null);

  const normalizedQuery = query.trim().toLowerCase();
  const hasFilters = Boolean(normalizedQuery) || statusFilter !== "all";

  const visibleApps = apps.filter((app) => {
    const matchesStatus = statusFilter === "all" || app.status === statusFilter;
    const matchesQuery =
      !normalizedQuery ||
      [app.name, app.appKey, app.baseUrl, app.description].some((field) =>
        field.toLowerCase().includes(normalizedQuery),
      );
    return matchesStatus && matchesQuery;
  });

  function clearFilters() {
    setQuery("");
    setStatusFilter("all");
  }

  function handleConfirm() {
    if (!confirmation) return;
    const { app, type } = confirmation;
    if (type === "delete") {
      deleteApp(app.id);
      toast({ body: `子应用「${app.name}」已删除`, uniqueID: "internal-app-action" });
    } else {
      const nextActive = app.status !== "active";
      toggleAppStatus(app.id);
      toast({
        body: nextActive ? `子应用「${app.name}」已启用` : `子应用「${app.name}」已停用`,
        uniqueID: "internal-app-action",
      });
    }
    setConfirmation(null);
  }

  function handleResetDemo() {
    resetDemoData();
    clearFilters();
    toast({ body: "已恢复初始示例数据", type: "info", uniqueID: "internal-app-reset" });
  }

  async function copyBaseUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast({ body: "应用地址已复制", uniqueID: "internal-app-copy-url" });
    } catch {
      toast({ body: "复制失败，请手动复制", type: "error", uniqueID: "internal-app-copy-url" });
    }
  }

  return (
    <VStack gap={4}>
      <PageHeading
        title="内部子应用"
        actions={
          <HStack gap={2} vAlign="center">
            <Button
              label="恢复示例"
              icon={<Icon icon={RefreshIcon} size="sm" />}
              variant="ghost"
              onClick={handleResetDemo}
            />
            {apps.length > 0 && (
              <Button
                label="新建子应用"
                icon={<Icon icon={PlusIcon} size="sm" />}
                variant="primary"
                onClick={() => setCreateOpen(true)}
              />
            )}
          </HStack>
        }
      />

      <VStack as="section" gap={4} aria-label="内部子应用目录">
        <HStack gap={3} vAlign="center" wrap="wrap">
          <VStack className="search-field">
            <TextInput
              label="搜索子应用"
              isLabelHidden
              type="search"
              value={query}
              onChange={setQuery}
              placeholder="搜索子应用名称、标识、域名或简介"
              startIcon={<Icon icon="search" size="sm" />}
              hasClear
              width="100%"
            />
          </VStack>
          <Selector
            label="子应用状态"
            isLabelHidden
            value={statusFilter}
            onChange={setStatusFilter}
            width={130}
            options={[
              { value: "all", label: "全部状态" },
              { value: "active", label: "已启用" },
              { value: "disabled", label: "已停用" },
            ]}
          />
        </HStack>

        {visibleApps.length === 0 ? (
          <Card padding={6}>
            <EmptyState
              title={hasFilters ? "未找到匹配的内部子应用" : "暂无内部子应用"}
              description={
                hasFilters
                  ? "调整搜索关键词或筛选条件后重试"
                  : "创建第一个内部子应用，统一管理网关鉴权、Scopes、会话与接入凭证"
              }
              icon={<Icon icon="wrench" size="lg" />}
              actions={
                hasFilters ? (
                  <Button label="清空筛选" onClick={clearFilters} />
                ) : (
                  <Button
                    label="新建子应用"
                    variant="primary"
                    icon={<Icon icon={PlusIcon} size="sm" />}
                    onClick={() => setCreateOpen(true)}
                  />
                )
              }
            />
          </Card>
        ) : (
          <div className="internal-apps-grid">
            {visibleApps.map((app) => {
              const detailHref = `/admin/internal-apps/${app.id}`;
              const syncStatus = getScopeSyncStatus(app);
              const syncMeta = SCOPE_SYNC_STATUS_META[syncStatus];
              const appUrl = formatAppUrl(app.baseUrl);
              const appHref = getSafeHttpUrl(app.baseUrl);

              return (
                <article key={app.id} className="internal-app-card">
                  <VStack gap={3}>
                    <HStack gap={3} vAlign="start" hAlign="between">
                      <HStack gap={3} vAlign="center" style={{ minInlineSize: 0, flex: "1 1 auto" }}>
                        <Avatar
                          src={applicationIdenticon(app.id)}
                          name={app.name}
                          size="lg"
                          shape="rounded"
                          tooltip={false}
                        />
                        <StackItem size="fill" style={{ minInlineSize: 0 }}>
                          <VStack gap={0.5}>
                            <h2
                              style={{
                                margin: 0,
                                fontSize: "var(--font-size-base)",
                                fontWeight: "var(--font-weight-semibold)",
                                lineHeight: 1.35,
                              }}
                            >
                              <Link
                                href={detailHref}
                                type="inherit"
                                color="primary"
                                maxLines={1}
                                className="internal-app-card-link"
                              >
                                {app.name}
                              </Link>
                            </h2>
                            <Text type="code" color="secondary" maxLines={1}>
                              {app.appKey}
                            </Text>
                          </VStack>
                        </StackItem>
                      </HStack>

                      <HStack gap={1.5} vAlign="center" style={{ flexShrink: 0 }}>
                        <Badge
                          label={app.status === "active" ? "已启用" : "已停用"}
                          variant={app.status === "active" ? "success" : "neutral"}
                        />
                        <DropdownMenu
                          button={{
                            label: `${app.name} 的操作`,
                            icon: <Icon icon="moreHorizontal" />,
                            isIconOnly: true,
                            variant: "ghost",
                            size: "sm",
                          }}
                          hasChevron={false}
                          alignment="end"
                          menuWidth={168}
                        >
                          <DropdownMenuItem label="基本配置" href={`${detailHref}?tab=config`} />
                          <DropdownMenuItem label="权限管理" href={`${detailHref}?tab=scopes`} />
                          <DropdownMenuItem label="CI/CD" href={`${detailHref}?tab=cicd`} />
                          <DropdownMenuItem label="凭证与接入" href={`${detailHref}?tab=integrations`} />
                          <DropdownMenuItem label="会话与令牌" href={`${detailHref}?tab=sessions`} />
                          <DropdownMenuDivider />
                          <DropdownMenuItem
                            label={app.status === "active" ? "停用" : "启用"}
                            onClick={() => setConfirmation({ app, type: "status" })}
                          />
                          <DropdownMenuDivider />
                          <DropdownMenuItem
                            label="删除子应用"
                            variant="destructive"
                            onClick={() => setConfirmation({ app, type: "delete" })}
                          />
                        </DropdownMenu>
                      </HStack>
                    </HStack>

                    <Text type="supporting" color="secondary" maxLines={2}>
                      {app.description}
                    </Text>
                  </VStack>

                  <footer className="internal-app-env-strip" aria-label={`${app.name} 域名与同步状态`}>
                    <div className="internal-app-env-cell">
                      <StatusDot
                        variant={syncMeta.dotVariant}
                        label={`Scopes ${syncMeta.label}`}
                      />
                      <Text type="supporting" weight="medium">
                        {`Scopes ${syncMeta.label}`}
                      </Text>
                    </div>
                    {appUrl && (
                      <div className="internal-app-env-domain">
                        {appHref ? (
                          <Link
                            href={appHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            type="body"
                            color="secondary"
                            maxLines={1}
                            className="internal-app-env-link"
                          >
                            {appUrl}
                          </Link>
                        ) : (
                          <Text type="body" color="secondary" maxLines={1}>
                            {appUrl}
                          </Text>
                        )}
                        <IconButton
                          label="复制应用地址"
                          tooltip="复制应用地址"
                          icon={<Icon icon="copy" size="sm" />}
                          variant="ghost"
                          size="sm"
                          className="internal-app-env-copy"
                          onClick={() => copyBaseUrl(app.baseUrl)}
                        />
                      </div>
                    )}
                  </footer>
                </article>
              );
            })}
          </div>
        )}
      </VStack>

      {createOpen && (
        <CreateInternalAppDialog isOpen={createOpen} onOpenChange={setCreateOpen} />
      )}

      <AlertDialog
        isOpen={confirmation !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmation(null);
        }}
        title={
          confirmation?.type === "delete"
            ? "删除这个内部子应用？"
            : confirmation?.app.status === "active"
              ? "停用这个内部子应用？"
              : "启用这个内部子应用？"
        }
        description={
          confirmation?.type === "delete"
            ? `将删除「${confirmation.app.name}」的接入配置、Scopes、凭证与关联会话`
            : confirmation?.app.status === "active"
              ? `「${confirmation?.app.name ?? ""}」停用后，Traefik ForwardAuth 将立即拒绝该子应用的访问与 M2M 校验`
              : `「${confirmation?.app.name ?? ""}」启用后将恢复统一认证与网关鉴权放行`
        }
        actionLabel={
          confirmation?.type === "delete"
            ? "删除子应用"
            : confirmation?.app.status === "active"
              ? "停用"
              : "启用"
        }
        cancelLabel="取消"
        onAction={handleConfirm}
      />
    </VStack>
  );
}

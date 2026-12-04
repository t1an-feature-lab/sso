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
import { Link } from "@astryxdesign/core/Link";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { applicationIdenticon } from "@/common/application-identicon";
import {
  getOverallSyncState,
  SYNC_STATUS_META,
  type InternalApp,
} from "@/common/internal-apps-mock";
import { useAppToast } from "@/components/app-toast";
import { PageHeading } from "@/components/page-heading";
import { CreateInternalAppDialog } from "@/components/internal-apps/create-internal-app-dialog";
import { PlusIcon, RefreshIcon } from "@/components/internal-apps/icons";
import { useInternalAppsStore } from "@/components/internal-apps/use-internal-apps-store";
import "@/components/internal-apps/internal-apps.css";

export function InternalApps() {
  const toast = useAppToast();
  const { apps, toggleAppStatus, deleteApp, resetDemoData } = useInternalAppsStore();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [syncFilter, setSyncFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [confirmation, setConfirmation] = useState<{
    app: InternalApp;
    type: "status" | "delete";
  } | null>(null);

  const normalizedQuery = query.trim().toLowerCase();
  const hasFilters = Boolean(normalizedQuery) || statusFilter !== "all" || syncFilter !== "all";

  const visibleApps = apps.filter((app) => {
    const matchesStatus = statusFilter === "all" || app.status === statusFilter;
    const overallSync = getOverallSyncState(app);
    const matchesSync =
      syncFilter === "all" ||
      (syncFilter === "attention" ? overallSync !== "synced" : overallSync === syncFilter);
    const matchesQuery =
      !normalizedQuery ||
      [app.name, app.appKey, app.description].some((field) =>
        field.toLowerCase().includes(normalizedQuery),
      );
    return matchesStatus && matchesSync && matchesQuery;
  });

  function clearFilters() {
    setQuery("");
    setStatusFilter("all");
    setSyncFilter("all");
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
              placeholder="搜索子应用名称、标识或简介"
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
          <Selector
            label="发布同步状态"
            isLabelHidden
            value={syncFilter}
            onChange={setSyncFilter}
            width={148}
            options={[
              { value: "all", label: "全部发布状态" },
              { value: "synced", label: "已同步" },
              { value: "attention", label: "待处理发布" },
              { value: "drifted", label: "配置漂移" },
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
                  : "创建第一个内部子应用，统一管理接入配置、Scopes 与 CI/CD 流程"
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
              const syncMeta = SYNC_STATUS_META[app.deployment.syncStatus];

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
                          <DropdownMenuItem label="Scopes 权限" href={`${detailHref}?tab=scopes`} />
                          <DropdownMenuItem label="CI/CD 流程" href={`${detailHref}?tab=cicd`} />
                          <DropdownMenuItem label="凭证与集成" href={`${detailHref}?tab=integrations`} />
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

                  <div className="internal-app-env-strip" aria-label={`${app.name} 发布状态`}>
                    <div className="internal-app-env-cell">
                      <StatusDot
                        variant={syncMeta.dotVariant}
                        label={syncMeta.label}
                      />
                      <Text type="supporting" weight="medium">
                        {syncMeta.label}
                      </Text>
                    </div>
                    <Text type="supporting" color="secondary" className="tabular-nums" maxLines={1}>
                      {app.deployment.configVersion}
                    </Text>
                  </div>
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
            ? `将删除「${confirmation.app.name}」的接入配置、Scopes 与 CI/CD 流水线记录`
            : confirmation?.app.status === "active"
              ? `「${confirmation?.app.name ?? ""}」停用后将暂停统一点登录与配置发布`
              : `「${confirmation?.app.name ?? ""}」启用后可继续通过 Auth Center 完成认证与配置同步`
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

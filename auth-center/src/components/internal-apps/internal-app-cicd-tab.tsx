"use client";

import { Fragment, useId, useState, type FormEvent } from "react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Code } from "@astryxdesign/core/Code";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  buildReleaseDiff,
  getOverallSyncState,
  getReleaseStages,
  SYNC_STATUS_META,
  TRIGGER_LABELS,
  type CiCdReleaseRecord,
  type InternalApp,
} from "@/common/internal-apps-mock";
import { useAppToast } from "@/components/app-toast";
import {
  GitBranchIcon,
  HistoryIcon,
  RefreshIcon,
  RocketIcon,
  SlidersIcon,
} from "@/components/internal-apps/icons";
import {
  SecondaryVerticalNav,
  type SecondaryNavItem,
} from "@/components/internal-apps/secondary-vertical-nav";
import { useInternalAppsStore } from "@/components/internal-apps/use-internal-apps-store";

const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Shanghai",
});

function ReleaseStageCard({
  app,
  release,
}: {
  app: InternalApp;
  release: CiCdReleaseRecord;
}) {
  const [showDiff, setShowDiff] = useState(false);

  const stages = getReleaseStages(release);
  const completedStagesCount = stages.filter((step) => step.status === "done").length;
  const progressWidth =
    stages.length > 0
      ? release.status === "failed"
        ? `${Math.round(((completedStagesCount + 1) / stages.length) * 100)}%`
        : "100%"
      : "0%";

  const diffCode = buildReleaseDiff(app, release);

  return (
    <Card padding={5}>
      <VStack gap={4}>
        <HStack gap={3} vAlign="start" hAlign="between" wrap="wrap">
          <VStack gap={1}>
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Text type="label" className="tabular-nums">
                {release.version} · {release.summary}
              </Text>
              <Badge
                label={release.status === "succeeded" ? "成功" : "失败"}
                variant={release.status === "succeeded" ? "success" : "error"}
              />
            </HStack>
            <Text type="supporting" color="secondary" className="tabular-nums">
              {`${TRIGGER_LABELS[release.trigger]} @ #${release.commitHash} · ${release.operator} · ${dateFormatter.format(
                new Date(release.createdAt),
              )}`}
            </Text>
          </VStack>

          <Button
            label={showDiff ? "收起配置差异" : "查看配置差异"}
            icon={<Icon icon={GitBranchIcon} size="sm" />}
            variant="secondary"
            size="sm"
            onClick={() => setShowDiff((prev) => !prev)}
          />
        </HStack>

        <div className="internal-app-stage-track" aria-hidden="true">
          <div
            className="internal-app-stage-fill"
            data-status={release.status}
            style={{ inlineSize: progressWidth }}
          />
        </div>

        <div className="internal-app-stage-steps" aria-label="流水线执行阶段">
          {stages.map((step) => (
            <HStack key={step.id} gap={1.5} vAlign="center">
              {step.status === "done" && <Icon icon="success" color="success" size="sm" />}
              {step.status === "failed" && <Icon icon="error" color="error" size="sm" />}
              {step.status === "skipped" && <Icon icon="clock" color="secondary" size="sm" />}
              <Text type="supporting" color={step.status === "skipped" ? "secondary" : "primary"}>
                {step.label}
              </Text>
            </HStack>
          ))}
        </div>

        {showDiff && (
          <>
            <Divider />
            <VStack gap={3}>
              <Text type="supporting" weight="medium">
                配置变更预览
              </Text>
              <CodeBlock
                code={diffCode}
                language="json"
                isDiff
                width="100%"
                hasCopyButton
                title="配置变更预览"
              />
            </VStack>
          </>
        )}
      </VStack>
    </Card>
  );
}

function PipelineOverviewSection({ app }: { app: InternalApp }) {
  const toast = useAppToast();
  const { publishConfig, toggleAutoSync } = useInternalAppsStore();
  const [confirmPublish, setConfirmPublish] = useState(false);

  const latestRelease = app.cicd.releases[0] ?? null;
  const { deployment } = app;
  const syncMeta = SYNC_STATUS_META[deployment.syncStatus];
  const hasPendingRelease =
    deployment.syncStatus !== "synced" || deployment.pendingChangesCount > 0;
  const attention =
    deployment.syncStatus === "failed"
      ? "error"
      : deployment.syncStatus === "drifted" || deployment.syncStatus === "pending"
        ? "warning"
        : undefined;

  function handlePublish() {
    publishConfig(app.id);
    setConfirmPublish(false);
    toast({
      body: "最新配置已同步发布",
      uniqueID: "internal-app-publish",
    });
  }

  function onPublishAction() {
    if (app.cicd.webhook.requireApproval) {
      setConfirmPublish(true);
      return;
    }
    handlePublish();
  }

  return (
    <VStack gap={5}>
      <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
        <VStack gap={0.5}>
          <Heading level={3} accessibilityLevel={2}>
            发布流水线
          </Heading>
          <Text type="supporting" color="secondary">
            配置或 Scopes 变更后可触发同步发布，支持配置发布前人工确认
          </Text>
        </VStack>
        <Button
          label={hasPendingRelease ? "发布配置" : "重新同步"}
          icon={<Icon icon={RefreshIcon} size="sm" />}
          variant="primary"
          onClick={onPublishAction}
        />
      </HStack>

      {app.status === "disabled" && (
        <Banner
          status="warning"
          title="当前子应用处于停用状态"
          description="配置调整与流水线预演仍可正常记录，正式流量放行需先在基本配置启用子应用"
        />
      )}

      <section
        className="internal-app-stage-card"
        data-attention={attention}
        aria-label="当前发布状态"
      >
        <VStack gap={3}>
          <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
            <Text type="label" className="tabular-nums">
              {deployment.configVersion} · #{deployment.commitHash}
            </Text>
            <Badge
              label={syncMeta.label}
              variant={
                deployment.syncStatus === "synced"
                  ? "success"
                  : deployment.syncStatus === "failed"
                    ? "error"
                    : "warning"
              }
            />
          </HStack>

          <VStack gap={0.5}>
            <Text type="supporting" color="secondary" className="tabular-nums">
              {`${deployment.lastSyncedBy} · ${dateFormatter.format(new Date(deployment.lastSyncedAt))}`}
            </Text>
            <Text type="code" color="secondary" maxLines={1}>
              {app.baseUrl}
            </Text>
            {deployment.syncStatus === "pending" && (
              <Text type="supporting" style={{ color: "var(--color-text-warning)" }}>
                存在未发布的配置或 Scopes 变更
              </Text>
            )}
            {deployment.syncStatus === "drifted" && (
              <Text type="supporting" style={{ color: "var(--color-text-warning)" }}>
                当前运行配置与仓库声明存在漂移
              </Text>
            )}
            {deployment.syncStatus === "failed" && (
              <Text type="supporting" style={{ color: "var(--color-text-error)" }}>
                最近一次配置同步失败，请检查后重试
              </Text>
            )}
          </VStack>
        </VStack>

        <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
          <Switch
            label="合入后自动同步"
            size="sm"
            value={deployment.autoSync}
            onChange={() => {
              toggleAutoSync(app.id);
              toast({
                body: `已${deployment.autoSync ? "关闭" : "开启"}合入后自动同步`,
                uniqueID: "internal-app-autosync",
              });
            }}
          />
          <Button
            label={hasPendingRelease ? "立即发布" : "重新同步"}
            icon={<Icon icon={RocketIcon} size="sm" />}
            variant={hasPendingRelease ? "primary" : "ghost"}
            size="sm"
            onClick={onPublishAction}
          />
        </HStack>
      </section>

      {latestRelease && <ReleaseStageCard app={app} release={latestRelease} />}

      <AlertDialog
        isOpen={confirmPublish}
        onOpenChange={setConfirmPublish}
        title="发布最新配置？"
        description="将当前最新接入配置与 Scopes 同步生效，变更会立即作用于线上会话与权限校验"
        actionLabel="确认发布"
        cancelLabel="取消"
        onAction={handlePublish}
      />
    </VStack>
  );
}

function ReleaseHistorySection({ app }: { app: InternalApp }) {
  const toast = useAppToast();
  const { rollbackRelease } = useInternalAppsStore();

  const [selectedReleaseId, setSelectedReleaseId] = useState<string | null>(
    app.cicd.releases[0]?.id ?? null,
  );
  const [rollbackTarget, setRollbackTarget] = useState<CiCdReleaseRecord | null>(null);

  const selectedRelease =
    app.cicd.releases.find((item) => item.id === selectedReleaseId) ?? app.cicd.releases[0] ?? null;

  function handleConfirmRollback() {
    if (!rollbackTarget) return;
    rollbackRelease(app.id, rollbackTarget.version, rollbackTarget.commitHash);
    toast({
      body: `已回滚至版本 ${rollbackTarget.version}`,
      uniqueID: "internal-app-rollback",
    });
    setRollbackTarget(null);
  }

  return (
    <VStack gap={5}>
      {selectedRelease && <ReleaseStageCard app={app} release={selectedRelease} />}

      <Card padding={0}>
        {app.cicd.releases.length === 0 ? (
          <div style={{ padding: "var(--spacing-6)" }}>
            <EmptyState
              title="暂无发布记录"
              description="触发配置发布后，记录将实时展示在此处"
              icon={<Icon icon={HistoryIcon} size="lg" />}
            />
          </div>
        ) : (
          <div role="list" aria-label="发布历史列表">
            {app.cicd.releases.map((record, index) => {
              const isSelected = selectedRelease?.id === record.id;
              const isCurrentVersion =
                app.deployment.configVersion === record.version &&
                app.deployment.commitHash === record.commitHash;
              const canRollback = record.status === "succeeded" && !isCurrentVersion;

              return (
                <Fragment key={record.id}>
                  {index > 0 && <Divider />}
                  <div
                    role="listitem"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "var(--spacing-2)",
                    }}
                  >
                    <button
                      type="button"
                      className="internal-app-release-row"
                      data-selected={isSelected ? "true" : undefined}
                      aria-current={isSelected ? "true" : undefined}
                      onClick={() => setSelectedReleaseId(record.id)}
                    >
                      <VStack gap={1.5}>
                        <HStack gap={2} vAlign="center" wrap="wrap">
                          <Code>{record.version}</Code>
                          <Text type="label">{record.summary}</Text>
                          <Badge
                            label={record.status === "succeeded" ? "成功" : "失败"}
                            variant={record.status === "succeeded" ? "success" : "error"}
                          />
                        </HStack>

                        <Text type="supporting" color="secondary" className="tabular-nums">
                          {`${TRIGGER_LABELS[record.trigger]} · #${record.commitHash} · ${
                            record.operator
                          } · 耗时 ${record.durationSeconds}s · ${dateFormatter.format(
                            new Date(record.createdAt),
                          )}`}
                        </Text>
                      </VStack>
                    </button>

                    {canRollback && (
                      <div style={{ paddingInlineEnd: "var(--spacing-4)", flexShrink: 0 }}>
                        <Button
                          label="回滚"
                          variant="ghost"
                          size="sm"
                          onClick={() => setRollbackTarget(record)}
                        />
                      </div>
                    )}
                  </div>
                </Fragment>
              );
            })}
          </div>
        )}
      </Card>

      <AlertDialog
        isOpen={rollbackTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRollbackTarget(null);
        }}
        title="回滚配置版本？"
        description={`将配置回滚至版本 ${rollbackTarget?.version ?? ""} (#${rollbackTarget?.commitHash ?? ""})`}
        actionLabel="确认回滚"
        cancelLabel="取消"
        onAction={handleConfirmRollback}
      />
    </VStack>
  );
}

function PipelineSettingsSection({ app }: { app: InternalApp }) {
  const toast = useAppToast();
  const { updateWebhookConfig, testWebhookDelivery } = useInternalAppsStore();

  const [webhookDraft, setWebhookDraft] = useState(() => ({ ...app.cicd.webhook }));
  const [revealWebhookSecret, setRevealWebhookSecret] = useState(false);

  async function copyText(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast({ body: `${label} 已复制`, uniqueID: "internal-app-cicd-copy" });
    } catch {
      toast({ body: "复制失败，请手动复制", type: "error", uniqueID: "internal-app-cicd-copy" });
    }
  }

  function handleSaveWebhook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    updateWebhookConfig(app.id, webhookDraft);
    toast({ body: "流水线配置已保存", uniqueID: "internal-app-webhook-save" });
  }

  function handleTestWebhook() {
    testWebhookDelivery(app.id);
    toast({ body: "测试事件发送成功，目标流水线返回 200 OK", uniqueID: "internal-app-webhook-test" });
  }

  return (
    <form onSubmit={handleSaveWebhook} noValidate>
      <VStack gap={5}>
        <Card padding={5}>
          <VStack gap={5}>
            <VStack gap={0.5}>
              <Heading level={3} accessibilityLevel={2}>
                流水线配置与 Webhook
              </Heading>
              <Text type="supporting" color="secondary">
                配置 GitOps 仓库来源、声明文件路径及 Webhook 触发校验规则
              </Text>
            </VStack>

            <FormLayout>
              <TextInput
                label="代码仓库"
                type="url"
                value={webhookDraft.repoUrl}
                onChange={(value) => setWebhookDraft((prev) => ({ ...prev, repoUrl: value }))}
                hasSpellCheck={false}
                autoCapitalize="none"
                hasAutoCorrect={false}
                width="100%"
              />
              <div className="internal-app-two-col">
                <TextInput
                  label="监听分支"
                  value={webhookDraft.branchFilter}
                  onChange={(value) =>
                    setWebhookDraft((prev) => ({ ...prev, branchFilter: value }))
                  }
                  hasSpellCheck={false}
                  autoCapitalize="none"
                  hasAutoCorrect={false}
                  width="100%"
                />
                <TextInput
                  label="声明式配置路径"
                  value={webhookDraft.configPath}
                  onChange={(value) => setWebhookDraft((prev) => ({ ...prev, configPath: value }))}
                  hasSpellCheck={false}
                  autoCapitalize="none"
                  hasAutoCorrect={false}
                  width="100%"
                />
              </div>

              <HStack gap={2} vAlign="end">
                <StackItem size="fill" style={{ minInlineSize: 0 }}>
                  <TextInput
                    label="Webhook 接收地址"
                    value={webhookDraft.webhookUrl}
                    isReadOnly
                    width="100%"
                  />
                </StackItem>
                <IconButton
                  label="复制 Webhook 地址"
                  tooltip="复制 Webhook 地址"
                  icon={<Icon icon="copy" size="sm" />}
                  onClick={() => copyText(webhookDraft.webhookUrl, "Webhook 地址")}
                />
              </HStack>

              <HStack gap={2} vAlign="end">
                <StackItem size="fill" style={{ minInlineSize: 0 }}>
                  <TextInput
                    label="Webhook 签名密钥"
                    value={
                      revealWebhookSecret
                        ? webhookDraft.signingSecret
                        : `••••••••••••${webhookDraft.signingSecret.slice(-4)}`
                    }
                    isReadOnly
                    width="100%"
                  />
                </StackItem>
                <Button
                  label={revealWebhookSecret ? "隐藏" : "查看"}
                  onClick={() => setRevealWebhookSecret((prev) => !prev)}
                />
                <IconButton
                  label="复制签名密钥"
                  tooltip="复制签名密钥"
                  icon={<Icon icon="copy" size="sm" />}
                  onClick={() => copyText(webhookDraft.signingSecret, "签名密钥")}
                />
              </HStack>
            </FormLayout>

            <Divider />

            <VStack gap={3}>
              <Switch
                label="启用 Webhook 自动触发同步"
                description="收到代码仓库推送事件后，校验签名并自动同步声明变更"
                value={webhookDraft.enabled}
                onChange={(checked) => setWebhookDraft((prev) => ({ ...prev, enabled: checked }))}
              />
              <Switch
                label="监听分支提交后自动同步配置"
                description="代码合入监听分支后自动同步接入配置与 Scopes"
                value={webhookDraft.autoSync}
                onChange={(checked) => setWebhookDraft((prev) => ({ ...prev, autoSync: checked }))}
              />
              <Switch
                label="发布配置需人工确认"
                description="阻断无审批的自动配置推送，保障线上会话与 Scopes 安全"
                value={webhookDraft.requireApproval}
                onChange={(checked) =>
                  setWebhookDraft((prev) => ({ ...prev, requireApproval: checked }))
                }
              />
            </VStack>

            <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
              <Text type="supporting" color="secondary">
                {app.cicd.webhook.lastDeliveryAt
                  ? `最近测试投递：${dateFormatter.format(
                      new Date(app.cicd.webhook.lastDeliveryAt),
                    )} · ${app.cicd.webhook.lastDeliveryStatus === "ok" ? "成功" : "异常"}`
                  : "尚未发送测试事件"}
              </Text>
              <HStack gap={2} wrap="wrap">
                <Button label="发送测试事件" onClick={handleTestWebhook} />
                <Button label="保存配置" type="submit" variant="primary" />
              </HStack>
            </HStack>
          </VStack>
        </Card>
      </VStack>
    </form>
  );
}

export function InternalAppCiCdTab({
  app,
  section,
  onSectionChange,
}: {
  app: InternalApp;
  section: string;
  onSectionChange: (nextSection: string) => void;
}) {
  const panelPrefix = useId();
  const overallSync = getOverallSyncState(app);
  const overallSyncMeta = SYNC_STATUS_META[overallSync];

  const items: readonly SecondaryNavItem[] = [
    {
      value: "pipeline",
      label: "发布流水线",
      icon: RocketIcon,
      endContent:
        overallSync !== "synced" ? (
          <StatusDot variant={overallSyncMeta.dotVariant} label={overallSyncMeta.label} />
        ) : undefined,
    },
    {
      value: "history",
      label: "发布历史",
      icon: HistoryIcon,
    },
    { value: "settings", label: "流水线配置", icon: SlidersIcon },
  ];

  const activeSection = items.some((item) => item.value === section) ? section : "pipeline";

  return (
    <SecondaryVerticalNav
      ariaLabel="CI/CD 子导航"
      items={items}
      value={activeSection}
      onChange={onSectionChange}
      panelIdPrefix={panelPrefix}
    >
      {activeSection === "pipeline" && <PipelineOverviewSection app={app} />}
      {activeSection === "history" && <ReleaseHistorySection app={app} />}
      {activeSection === "settings" && <PipelineSettingsSection app={app} />}
    </SecondaryVerticalNav>
  );
}

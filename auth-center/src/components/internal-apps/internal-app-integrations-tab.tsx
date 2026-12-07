"use client";

import { useId, useState, useSyncExternalStore, type FormEvent } from "react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Layout, LayoutContent, LayoutFooter } from "@astryxdesign/core/Layout";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  buildDefaultOidcSubject,
  buildIntegrationSnippet,
  type GitHubSyncCredential,
  type InternalApp,
  type InternalAppClientSecret,
} from "@/common/internal-apps-mock";
import { useAppToast } from "@/components/app-toast";
import { KeyIcon, PlusIcon, GitBranchIcon } from "@/components/internal-apps/icons";
import {
  SecondaryVerticalNav,
  type SecondaryNavItem,
} from "@/components/internal-apps/secondary-vertical-nav";
import { useInternalAppsStore } from "@/components/internal-apps/use-internal-apps-store";

export type IntegrationSection = "runtime" | "github";

const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Shanghai",
});

const subscribeNoop = () => () => {};
const getClientOrigin = () => window.location.origin;
const getServerOrigin = () => "https://auth.corp.internal.local";

function CreateGitHubCredentialDialog({
  app,
  isOpen,
  onOpenChange,
  onCreated,
}: {
  app: InternalApp;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (created: GitHubSyncCredential) => void;
}) {
  const toast = useAppToast();
  const { createSyncCredential } = useInternalAppsStore();
  const formId = useId();

  const [name, setName] = useState("");
  const [type, setType] = useState<GitHubSyncCredential["type"]>("oidc_federation");
  const [subjectPattern, setSubjectPattern] = useState(() => buildDefaultOidcSubject(app));
  const [errors, setErrors] = useState<Record<string, string>>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = "请输入凭证名称";
    if (type === "oidc_federation" && !subjectPattern.trim()) {
      nextErrors.subjectPattern = "请输入 GitHub OIDC Subject 匹配规则";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const created = createSyncCredential(app.id, {
      name,
      type,
      subjectPattern,
    });
    onCreated(created);
    toast({ body: `同步凭证「${created.name}」已创建`, uniqueID: "internal-app-sync-cred-create" });
    onOpenChange(false);
  }

  return (
    <Dialog isOpen={isOpen} onOpenChange={onOpenChange} purpose="form" width={540}>
      <Layout
        header={<DialogHeader title="新建 GitHub Actions 同步凭证" onOpenChange={onOpenChange} />}
        content={
          <LayoutContent>
            <form id={formId} onSubmit={handleSubmit} noValidate>
              <VStack gap={4}>
                <FormLayout defaultOptionality="required">
                  <TextInput
                    label="凭证名称"
                    value={name}
                    onChange={(value) => {
                      setName(value);
                      if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
                    }}
                    placeholder="例如：GitHub Actions Scopes Sync"
                    status={errors.name ? { type: "error", message: errors.name } : undefined}
                    hasAutoFocus
                    isRequired
                    width="100%"
                  />
                  <Selector
                    label="认证方式"
                    value={type}
                    onChange={(value) => setType(value as GitHubSyncCredential["type"])}
                    options={[
                      { value: "oidc_federation", label: "GitHub Actions OIDC（推荐，免静态密钥）" },
                      { value: "deploy_token", label: "Deploy Token（GitHub Secrets）" },
                    ]}
                    width="100%"
                  />
                  {type === "oidc_federation" && (
                    <TextInput
                      label="OIDC Subject 匹配规则"
                      value={subjectPattern}
                      onChange={(value) => {
                        setSubjectPattern(value);
                        if (errors.subjectPattern) {
                          setErrors((prev) => ({ ...prev, subjectPattern: "" }));
                        }
                      }}
                      description="用于校验 GitHub Actions Workflow 换取同步令牌时的仓库与分支来源"
                      status={
                        errors.subjectPattern
                          ? { type: "error", message: errors.subjectPattern }
                          : undefined
                      }
                      hasSpellCheck={false}
                      autoCapitalize="none"
                      hasAutoCorrect={false}
                      isRequired
                      width="100%"
                    />
                  )}
                </FormLayout>

                <Banner
                  status="info"
                  title="最小权限约束"
                  description={`固定权限 scopes:sync，仅允许同步 ${app.namespacePrefix}:* 前缀下的 Scope 声明`}
                  collapsible={false}
                />
              </VStack>
            </form>
          </LayoutContent>
        }
        footer={
          <LayoutFooter hasDivider>
            <HStack gap={2} hAlign="end">
              <Button label="取消" onClick={() => onOpenChange(false)} />
              <Button label="创建凭证" type="submit" form={formId} variant="primary" />
            </HStack>
          </LayoutFooter>
        }
      />
    </Dialog>
  );
}

export function InternalAppIntegrationsTab({
  app,
  section,
  onSectionChange,
}: {
  app: InternalApp;
  section: IntegrationSection;
  onSectionChange: (nextSection: IntegrationSection) => void;
}) {
  const toast = useAppToast();
  const panelPrefix = useId();
  const { createClientSecret, deleteClientSecret, revokeSyncCredential } = useInternalAppsStore();
  const authOrigin = useSyncExternalStore(subscribeNoop, getClientOrigin, getServerOrigin);

  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({});
  const [deletingSecret, setDeletingSecret] = useState<InternalAppClientSecret | null>(null);

  const [revealedSyncCreds, setRevealedSyncCreds] = useState<Record<string, boolean>>({});
  const [createCredOpen, setCreateCredOpen] = useState(false);
  const [revokingCredential, setRevokingCredential] = useState<GitHubSyncCredential | null>(null);

  const [runtimeTemplate, setRuntimeTemplate] = useState<"traefik" | "m2m">("traefik");
  const [githubTemplate, setGithubTemplate] = useState<"scopes" | "github">("scopes");

  const activeTemplate = section === "runtime" ? runtimeTemplate : githubTemplate;
  const snippetCode = buildIntegrationSnippet(app, activeTemplate, authOrigin);
  const snippetLanguage =
    activeTemplate === "scopes"
      ? "json"
      : activeTemplate === "m2m"
        ? "javascript"
        : "yaml";

  async function copyText(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast({ body: `${label}已复制`, uniqueID: "internal-app-integrations-copy" });
    } catch {
      toast({ body: "复制失败，请手动复制", type: "error", uniqueID: "internal-app-integrations-copy" });
    }
  }

  function handleGenerateClientSecret() {
    const created = createClientSecret(app.id);
    setRevealedSecrets((prev) => ({ ...prev, [created.id]: true }));
    toast({ body: "新 Client Secret 已生成", uniqueID: "internal-app-secret-create" });
  }

  function handleConfirmDeleteSecret() {
    if (!deletingSecret) return;
    deleteClientSecret(app.id, deletingSecret.id);
    toast({
      body: `已删除尾号 ${deletingSecret.lastFour} 的密钥`,
      uniqueID: "internal-app-secret-delete",
    });
    setDeletingSecret(null);
  }

  function handleConfirmRevokeSync() {
    if (!revokingCredential) return;
    revokeSyncCredential(app.id, revokingCredential.id);
    toast({
      body: `凭证「${revokingCredential.name}」已吊销`,
      uniqueID: "internal-app-sync-cred-revoke",
    });
    setRevokingCredential(null);
  }

  const navItems: readonly SecondaryNavItem[] = [
    { value: "runtime", label: "应用调用凭证", icon: KeyIcon },
    { value: "github", label: "GitHub Actions 同步", icon: GitBranchIcon },
  ];

  return (
    <SecondaryVerticalNav
      ariaLabel="凭证与接入子导航"
      items={navItems}
      value={section}
      onChange={(next) => onSectionChange(next as IntegrationSection)}
      panelIdPrefix={panelPrefix}
    >
      {section === "runtime" ? (
        <VStack gap={6} style={{ minInlineSize: 0 }}>
          <VStack gap={4} style={{ minInlineSize: 0 }}>
            <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
              <VStack gap={0.5}>
                <Heading level={3} accessibilityLevel={2}>
                  应用调用凭证（Client Secrets）
                </Heading>
                <Text type="supporting" color="secondary">
                  配置在运行中的 Docker 容器环境变量里，用于后台调用其他子应用接口
                </Text>
              </VStack>
              <Button
                label="生成新密钥"
                icon={<Icon icon={PlusIcon} size="sm" />}
                variant="primary"
                onClick={handleGenerateClientSecret}
              />
            </HStack>

            {app.clientSecrets.length === 0 ? (
              <Card padding={6}>
                <EmptyState
                  title="暂无应用调用密钥"
                  description="如该子应用需要主动调用其他内部服务，可生成 Client Secret"
                  icon={<Icon icon={KeyIcon} size="lg" />}
                  actions={
                    <Button
                      label="生成新密钥"
                      icon={<Icon icon={PlusIcon} size="sm" />}
                      variant="primary"
                      onClick={handleGenerateClientSecret}
                    />
                  }
                />
              </Card>
            ) : (
              <VStack gap={3} role="list" aria-label="Client secrets">
                {app.clientSecrets.map((secret) => {
                  const isRevealed = Boolean(revealedSecrets[secret.id]);
                  const canDelete = app.clientSecrets.length > 1;
                  return (
                    <Card key={secret.id} padding={4} role="listitem">
                      <VStack gap={3}>
                        <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
                          <HStack gap={2} vAlign="center" style={{ minInlineSize: 0, flex: 1 }}>
                            <Icon icon="wrench" size="sm" color="secondary" />
                            <StackItem size="fill" style={{ minInlineSize: 0 }}>
                              <Text type="code" style={{ overflowWrap: "anywhere" }}>
                                {isRevealed
                                  ? secret.secretPreview
                                  : `ac_sec_••••••••${secret.lastFour}`}
                              </Text>
                            </StackItem>
                          </HStack>

                          <HStack gap={1} vAlign="center">
                            {isRevealed && (
                              <Button
                                label="复制"
                                icon={<Icon icon="copy" size="sm" />}
                                variant="ghost"
                                size="sm"
                                onClick={() => copyText(secret.secretPreview, "Client Secret")}
                              />
                            )}
                            <Button
                              label={isRevealed ? "隐藏" : "查看"}
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                setRevealedSecrets((prev) => ({
                                  ...prev,
                                  [secret.id]: !isRevealed,
                                }))
                              }
                            />
                            <Button
                              label="删除"
                              variant="ghost"
                              size="sm"
                              isDisabled={!canDelete}
                              tooltip={!canDelete ? "至少保留一枚密钥" : undefined}
                              onClick={() => setDeletingSecret(secret)}
                            />
                          </HStack>
                        </HStack>

                        <HStack gap={3} wrap="wrap">
                          <Text type="supporting" color="secondary" className="tabular-nums">
                            {`创建于 ${dateFormatter.format(new Date(secret.createdAt))}`}
                          </Text>
                          <Text type="supporting" color="secondary">
                            {`创建者：${secret.createdBy}`}
                          </Text>
                          <Text type="supporting" color="secondary" className="tabular-nums">
                            {secret.lastUsedAt
                              ? `最近使用：${dateFormatter.format(new Date(secret.lastUsedAt))}`
                              : "从未使用"}
                          </Text>
                        </HStack>
                      </VStack>
                    </Card>
                  );
                })}
              </VStack>
            )}
          </VStack>

          <VStack gap={4} style={{ minInlineSize: 0 }}>
            <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
              <VStack gap={0.5}>
                <Heading level={3} accessibilityLevel={2}>
                  服务端接入模板
                </Heading>
                <Text type="supporting" color="secondary">
                  自动填入应用标识、Traefik 网关标签与 M2M 换票客户端
                </Text>
              </VStack>
              <SegmentedControl
                label="选择服务端接入模板"
                value={runtimeTemplate}
                onChange={(value) => setRuntimeTemplate(value as "traefik" | "m2m")}
                size="sm"
              >
                <SegmentedControlItem value="traefik" label="Traefik Labels" />
                <SegmentedControlItem value="m2m" label="M2M 调用" />
              </SegmentedControl>
            </HStack>

            <CodeBlock
              code={snippetCode}
              language={snippetLanguage}
              width="100%"
              hasCopyButton
              hasLanguageLabel
              hasLineNumbers
              size="sm"
            />
          </VStack>
        </VStack>
      ) : (
        <VStack gap={6} style={{ minInlineSize: 0 }}>
          <VStack gap={4} style={{ minInlineSize: 0 }}>
            <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
              <VStack gap={0.5}>
                <Heading level={3} accessibilityLevel={2}>
                  GitHub Actions 同步凭证
                </Heading>
                <Text type="supporting" color="secondary">
                  仅用于 GitHub Actions 在发版时同步约定路径中的 Scope 声明
                </Text>
              </VStack>
              <Button
                label="新建凭证"
                icon={<Icon icon={PlusIcon} size="sm" />}
                variant="primary"
                onClick={() => setCreateCredOpen(true)}
              />
            </HStack>

            {app.syncCredentials.length === 0 ? (
              <Card padding={6}>
                <EmptyState
                  title="暂无 GitHub Actions 同步凭证"
                  description="推荐绑定 GitHub OIDC 免密钥联邦身份，或创建 Deploy Token 写入仓库 Secrets"
                  icon={<Icon icon={KeyIcon} size="lg" />}
                  actions={
                    <Button
                      label="新建凭证"
                      icon={<Icon icon={PlusIcon} size="sm" />}
                      variant="primary"
                      onClick={() => setCreateCredOpen(true)}
                    />
                  }
                />
              </Card>
            ) : (
              <VStack gap={3} role="list" aria-label="GitHub Actions 同步凭证列表">
                {app.syncCredentials.map((cred) => {
                  const isRevealed = Boolean(revealedSyncCreds[cred.id]);
                  return (
                    <Card key={cred.id} padding={4} role="listitem">
                      <VStack gap={3}>
                        <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
                          <HStack gap={2} vAlign="center" wrap="wrap">
                            <Icon icon={KeyIcon} size="sm" color="secondary" />
                            <Text type="label">{cred.name}</Text>
                            <Badge
                              label={cred.type === "oidc_federation" ? "GitHub OIDC" : "Deploy Token"}
                              variant={cred.type === "oidc_federation" ? "info" : "neutral"}
                            />
                          </HStack>

                          <HStack gap={1} vAlign="center">
                            {cred.type === "deploy_token" && cred.secretPreview && (
                              <>
                                {isRevealed && (
                                  <Button
                                    label="复制"
                                    icon={<Icon icon="copy" size="sm" />}
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => copyText(cred.secretPreview ?? "", cred.name)}
                                  />
                                )}
                                <Button
                                  label={isRevealed ? "隐藏" : "查看"}
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    setRevealedSyncCreds((prev) => ({
                                      ...prev,
                                      [cred.id]: !isRevealed,
                                    }))
                                  }
                                />
                              </>
                            )}
                            <Button
                              label="吊销"
                              variant="ghost"
                              size="sm"
                              onClick={() => setRevokingCredential(cred)}
                            />
                          </HStack>
                        </HStack>

                        <div className="internal-app-surface-box">
                          {cred.type === "oidc_federation" ? (
                            <Text type="code" style={{ overflowWrap: "anywhere" }}>
                              {`sub: ${cred.subjectPattern ?? ""}`}
                            </Text>
                          ) : (
                            <Text type="code" style={{ overflowWrap: "anywhere" }}>
                              {isRevealed
                                ? cred.secretPreview
                                : `ac_sync_••••••••••••${cred.tokenLastFour ?? "0000"}`}
                            </Text>
                          )}
                        </div>

                        <HStack gap={3} wrap="wrap">
                          <Text type="supporting" color="secondary">
                            {`权限：scopes:sync（${app.namespacePrefix}:*）`}
                          </Text>
                          <Text type="supporting" color="secondary" className="tabular-nums">
                            {cred.lastUsedAt
                              ? `最近使用：${dateFormatter.format(new Date(cred.lastUsedAt))}`
                              : "从未使用"}
                          </Text>
                        </HStack>
                      </VStack>
                    </Card>
                  );
                })}
              </VStack>
            )}
          </VStack>

          <VStack gap={4} style={{ minInlineSize: 0 }}>
            <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
              <VStack gap={0.5}>
                <Heading level={3} accessibilityLevel={2}>
                  CI 同步模板
                </Heading>
                <Text type="supporting" color="secondary">
                  自动填入当前约定路径、监听分支与同步 Workflow
                </Text>
              </VStack>
              <SegmentedControl
                label="选择 CI 同步模板"
                value={githubTemplate}
                onChange={(value) => setGithubTemplate(value as "scopes" | "github")}
                size="sm"
              >
                <SegmentedControlItem value="scopes" label="scopes.json" />
                <SegmentedControlItem value="github" label="GitHub Actions" />
              </SegmentedControl>
            </HStack>

            <CodeBlock
              code={snippetCode}
              language={snippetLanguage}
              width="100%"
              hasCopyButton
              hasLanguageLabel
              hasLineNumbers
              size="sm"
            />
          </VStack>
        </VStack>
      )}

      {createCredOpen && (
        <CreateGitHubCredentialDialog
          app={app}
          isOpen={createCredOpen}
          onOpenChange={setCreateCredOpen}
          onCreated={(created) => {
            if (created.type === "deploy_token") {
              setRevealedSyncCreds((prev) => ({ ...prev, [created.id]: true }));
            }
          }}
        />
      )}

      <AlertDialog
        isOpen={deletingSecret !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingSecret(null);
        }}
        title="删除这枚密钥？"
        description={`删除后，尾号 ${deletingSecret?.lastFour ?? ""} 的 Client Secret 将立即失效`}
        actionLabel="删除密钥"
        cancelLabel="取消"
        onAction={handleConfirmDeleteSecret}
      />

      <AlertDialog
        isOpen={revokingCredential !== null}
        onOpenChange={(open) => {
          if (!open) setRevokingCredential(null);
        }}
        title="吊销这枚同步凭证？"
        description={`吊销「${revokingCredential?.name ?? ""}」后，GitHub Actions 将无法继续同步 ${app.scopeManifestPath}`}
        actionLabel="吊销凭证"
        cancelLabel="取消"
        onAction={handleConfirmRevokeSync}
      />
    </SecondaryVerticalNav>
  );
}

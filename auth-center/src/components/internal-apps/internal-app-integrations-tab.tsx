"use client";

import { useId, useState, type FormEvent } from "react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { FieldLabel } from "@astryxdesign/core/Field";
import { FieldStatus } from "@astryxdesign/core/FieldStatus";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Layout, LayoutContent, LayoutFooter } from "@astryxdesign/core/Layout";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  buildCiCdSnippet,
  type CiCdCredential,
  type InternalApp,
} from "@/common/internal-apps-mock";
import { useAppToast } from "@/components/app-toast";
import { KeyIcon, PlusIcon } from "@/components/internal-apps/icons";
import { useInternalAppsStore } from "@/components/internal-apps/use-internal-apps-store";

const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Shanghai",
});

const CREDENTIAL_SCOPES = [
  { value: "config:write", label: "配置写入（config:write）" },
  { value: "scopes:sync", label: "Scopes 同步（scopes:sync）" },
  { value: "release:publish", label: "配置发布（release:publish）" },
] as const;

function CreateCredentialDialog({
  app,
  isOpen,
  onOpenChange,
}: {
  app: InternalApp;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const toast = useAppToast();
  const { createCredential } = useInternalAppsStore();
  const formId = useId();
  const scopesLabelId = useId();

  const [name, setName] = useState("");
  const [type, setType] = useState<CiCdCredential["type"]>("oidc_federation");
  const [provider, setProvider] = useState<CiCdCredential["provider"]>("GitHub Actions");
  const [subjectPattern, setSubjectPattern] = useState(
    `repo:internal/${app.id}:ref:refs/heads/main`,
  );
  const [scopes, setScopes] = useState<string[]>(["config:write", "scopes:sync"]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function toggleScope(scopeKey: string, checked: boolean) {
    setScopes((prev) =>
      checked
        ? prev.includes(scopeKey)
          ? prev
          : [...prev, scopeKey]
        : prev.filter((item) => item !== scopeKey),
    );
    if (errors.scopes) setErrors((prev) => ({ ...prev, scopes: "" }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = "请输入凭证名称";
    if (type === "oidc_federation" && !subjectPattern.trim()) {
      nextErrors.subjectPattern = "请输入 OIDC Subject 匹配规则";
    }
    if (scopes.length === 0) nextErrors.scopes = "至少选择一个流水线权限";

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    createCredential(app.id, {
      name,
      type,
      provider,
      subjectPattern,
      scopes,
    });
    toast({ body: `CI/CD 凭证「${name.trim()}」已创建`, uniqueID: "internal-app-cred-create" });
    onOpenChange(false);
  }

  return (
    <Dialog isOpen={isOpen} onOpenChange={onOpenChange} purpose="form" width={540}>
      <Layout
        header={<DialogHeader title="新建 CI/CD 身份凭证" onOpenChange={onOpenChange} />}
        content={
          <LayoutContent>
            <form id={formId} onSubmit={handleSubmit} noValidate>
              <FormLayout defaultOptionality="required">
                <TextInput
                  label="凭证名称"
                  value={name}
                  onChange={(value) => {
                    setName(value);
                    if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
                  }}
                  placeholder="例如：GitHub Actions Release"
                  status={errors.name ? { type: "error", message: errors.name } : undefined}
                  hasAutoFocus
                  isRequired
                  width="100%"
                />
                <div className="internal-app-two-col">
                  <Selector
                    label="凭证类型"
                    value={type}
                    onChange={(value) => {
                      const nextType = value as CiCdCredential["type"];
                      setType(nextType);
                      if (nextType === "deploy_token") setProvider("Internal Runner");
                      else if (provider === "Internal Runner") setProvider("GitHub Actions");
                    }}
                    options={[
                      { value: "oidc_federation", label: "OIDC 联邦身份（免静态密钥）" },
                      { value: "deploy_token", label: "部署密钥（Deploy Token）" },
                    ]}
                    width="100%"
                  />
                  <Selector
                    label="集成平台"
                    value={provider}
                    onChange={(value) => setProvider(value as CiCdCredential["provider"])}
                    options={[
                      { value: "GitHub Actions", label: "GitHub Actions" },
                      { value: "GitLab CI", label: "GitLab CI" },
                      { value: "Internal Runner", label: "Internal Runner" },
                    ]}
                    width="100%"
                  />
                </div>
                {type === "oidc_federation" && (
                  <TextInput
                    label="OIDC Subject 匹配规则"
                    value={subjectPattern}
                    onChange={(value) => {
                      setSubjectPattern(value);
                      if (errors.subjectPattern) setErrors((prev) => ({ ...prev, subjectPattern: "" }));
                    }}
                    description="用于校验外部 CI Runner 换取短期令牌时的工作流来源"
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

                <VStack gap={2} role="group" aria-labelledby={scopesLabelId}>
                  <FieldLabel
                    label="流水线权限范围"
                    inputID={`${scopesLabelId}-${CREDENTIAL_SCOPES[0].value}`}
                    labelID={scopesLabelId}
                    isGroupLabel
                    isRequired
                  />
                  <VStack gap={2}>
                    {CREDENTIAL_SCOPES.map((item) => (
                      <CheckboxInput
                        key={item.value}
                        id={`${scopesLabelId}-${item.value}`}
                        label={item.label}
                        value={scopes.includes(item.value)}
                        onChange={(checked) => toggleScope(item.value, checked)}
                      />
                    ))}
                  </VStack>
                  {errors.scopes && (
                    <FieldStatus type="error" variant="detached" message={errors.scopes} />
                  )}
                </VStack>
              </FormLayout>
            </form>
          </LayoutContent>
        }
        footer={
          <LayoutFooter hasDivider>
            <HStack gap={2} hAlign="end">
              <Button label="取消" onClick={() => onOpenChange(false)} />
              <Button label="生成凭证" type="submit" form={formId} variant="primary" />
            </HStack>
          </LayoutFooter>
        }
      />
    </Dialog>
  );
}

export function InternalAppIntegrationsTab({ app }: { app: InternalApp }) {
  const toast = useAppToast();
  const { rotateCredential, revokeCredential } = useInternalAppsStore();

  const [revealedCredentials, setRevealedCredentials] = useState<Record<string, boolean>>({});
  const [createCredOpen, setCreateCredOpen] = useState(false);
  const [revokingCredential, setRevokingCredential] = useState<CiCdCredential | null>(null);
  const [snippetTemplate, setSnippetTemplate] = useState<"github" | "gitlab" | "manifest">("github");

  const snippetCode = buildCiCdSnippet(app, snippetTemplate);

  async function copyText(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast({ body: `${label} 已复制`, uniqueID: "internal-app-integrations-copy" });
    } catch {
      toast({ body: "复制失败，请手动复制", type: "error", uniqueID: "internal-app-integrations-copy" });
    }
  }

  function handleConfirmRevoke() {
    if (!revokingCredential) return;
    revokeCredential(app.id, revokingCredential.id);
    toast({
      body: `凭证「${revokingCredential.name}」已吊销`,
      uniqueID: "internal-app-cred-revoke",
    });
    setRevokingCredential(null);
  }

  return (
    <div className="internal-app-split-even">
      {/* Left column: CI/CD Credentials */}
      <VStack gap={4} style={{ minInlineSize: 0 }}>
        <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
          <VStack gap={0.5}>
            <Heading level={3} accessibilityLevel={2}>
              CI/CD 身份凭证
            </Heading>
            <Text type="supporting" color="secondary">
              用于自动化流水线换取短期令牌并同步配置与 Scopes
            </Text>
          </VStack>
          <Button
            label="新建凭证"
            icon={<Icon icon={PlusIcon} size="sm" />}
            variant="primary"
            onClick={() => setCreateCredOpen(true)}
          />
        </HStack>

        {app.cicd.credentials.length === 0 ? (
          <Card padding={6}>
            <EmptyState
              title="暂无 CI/CD 凭证"
              description="绑定 OIDC 联邦身份或创建部署密钥，使流水线安全写入配置与 Scopes"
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
          <VStack gap={3} role="list" aria-label="CI/CD 身份凭证列表">
            {app.cicd.credentials.map((cred) => {
              const isRevealed = Boolean(revealedCredentials[cred.id]);
              return (
                <Card key={cred.id} padding={4} role="listitem">
                  <VStack gap={3}>
                    <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
                      <HStack gap={2} vAlign="center" wrap="wrap">
                        <Icon icon={KeyIcon} size="sm" color="secondary" />
                        <Text type="label">{cred.name}</Text>
                        <Badge
                          label={cred.type === "oidc_federation" ? "OIDC 联邦" : "部署密钥"}
                          variant={cred.type === "oidc_federation" ? "info" : "neutral"}
                        />
                        <Text type="supporting" color="secondary">
                          {cred.provider}
                        </Text>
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
                                setRevealedCredentials((prev) => ({
                                  ...prev,
                                  [cred.id]: !isRevealed,
                                }))
                              }
                            />
                            <Button
                              label="轮换"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                rotateCredential(app.id, cred.id);
                                setRevealedCredentials((prev) => ({ ...prev, [cred.id]: true }));
                                toast({
                                  body: `已为「${cred.name}」轮换新密钥`,
                                  uniqueID: "internal-app-cred-rotate",
                                });
                              }}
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
                          sub: {cred.subjectPattern}
                        </Text>
                      ) : (
                        <Text type="code" style={{ overflowWrap: "anywhere" }}>
                          {isRevealed
                            ? cred.secretPreview
                            : `ac_live_••••••••••••${cred.tokenLastFour ?? "0000"}`}
                        </Text>
                      )}
                    </div>

                    <HStack gap={3} wrap="wrap">
                      <Text type="supporting" color="secondary">
                        权限：{cred.scopes.join(", ")}
                      </Text>
                      <Text type="supporting" color="secondary">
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

      {/* Right column: Live Pipeline Templates */}
      <VStack gap={4} style={{ minInlineSize: 0 }}>
        <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
          <VStack gap={0.5}>
            <Heading level={3} accessibilityLevel={2}>
              流水线集成模板
            </Heading>
            <Text type="supporting" color="secondary">
              自动填入当前应用标识、分支规则与已启用的 Scopes
            </Text>
          </VStack>
          <SegmentedControl
            label="选择 CI/CD 模板"
            value={snippetTemplate}
            onChange={(value) => setSnippetTemplate(value as "github" | "gitlab" | "manifest")}
            size="sm"
          >
            <SegmentedControlItem value="github" label="GitHub Actions" />
            <SegmentedControlItem value="gitlab" label="GitLab CI" />
            <SegmentedControlItem value="manifest" label="auth-center.yaml" />
          </SegmentedControl>
        </HStack>

        <CodeBlock
          code={snippetCode}
          language="yaml"
          width="100%"
          hasCopyButton
          hasLanguageLabel
          hasLineNumbers
          size="sm"
        />
      </VStack>

      {createCredOpen && (
        <CreateCredentialDialog app={app} isOpen={createCredOpen} onOpenChange={setCreateCredOpen} />
      )}

      <AlertDialog
        isOpen={revokingCredential !== null}
        onOpenChange={(open) => {
          if (!open) setRevokingCredential(null);
        }}
        title="吊销这枚 CI/CD 凭证？"
        description={`吊销「${revokingCredential?.name ?? ""}」后，使用该身份的自动化流水线将立即失去同步权限`}
        actionLabel="吊销凭证"
        cancelLabel="取消"
        onAction={handleConfirmRevoke}
      />
    </div>
  );
}

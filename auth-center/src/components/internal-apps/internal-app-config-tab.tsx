"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { FieldLabel } from "@astryxdesign/core/Field";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  AUTH_MODE_LABELS,
  type InternalApp,
  type SsoAuthMode,
} from "@/common/internal-apps-mock";
import { useAppToast } from "@/components/app-toast";
import { PlusIcon } from "@/components/internal-apps/icons";
import { useInternalAppsStore } from "@/components/internal-apps/use-internal-apps-store";

const AUTH_CENTER_ENDPOINTS = [
  { label: "会话校验端点", value: "https://auth.internal.local/api/internal/session" },
  { label: "令牌交换端点", value: "https://auth.internal.local/oauth/token" },
  { label: "用户信息端点", value: "https://auth.internal.local/oauth/userinfo" },
  { label: "JWKS 公钥", value: "https://auth.internal.local/.well-known/jwks.json" },
  { label: "OIDC 发现文档", value: "https://auth.internal.local/.well-known/openid-configuration" },
] as const;

const AUTH_MODE_DESCRIPTIONS: Record<SsoAuthMode, { title: string; description: string }> = {
  hybrid: {
    title: "混合认证模式",
    description: "浏览器端共享主域 SSO 会话 Cookie，服务端与后端任务通过 Token 交换获取隔离凭据",
  },
  session_cookie: {
    title: "共享会话 Cookie 模式",
    description: "依赖认证中心统一签发的 HttpOnly 会话 Cookie 完成免密登录与实时登出联动",
  },
  token_exchange: {
    title: "Token 交换模式",
    description: "适用于沙箱运行时或跨子域微服务，通过短期令牌交换完成身份与 Scopes 鉴权",
  },
};

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function InternalAppConfigTab({ app }: { app: InternalApp }) {
  const router = useRouter();
  const toast = useAppToast();
  const { updateAppConfig, deleteApp } = useInternalAppsStore();

  const [authMode, setAuthMode] = useState<SsoAuthMode>(app.authMode);
  const [sessionMaxAge, setSessionMaxAge] = useState(String(app.sessionMaxAgeMinutes));
  const [autoProvisionUser, setAutoProvisionUser] = useState(app.autoProvisionUser);
  const [requireMfaForAdmin, setRequireMfaForAdmin] = useState(app.requireMfaForAdmin);

  const [baseUrl, setBaseUrl] = useState(app.baseUrl);
  const [callbackPath, setCallbackPath] = useState(app.callbackPath);
  const [logoutWebhookUrl, setLogoutWebhookUrl] = useState(app.logoutWebhookUrl);
  const [origins, setOrigins] = useState(() =>
    (app.trustedOrigins.length ? app.trustedOrigins : [""]).map((value, id) => ({ id, value })),
  );

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  const formRef = useRef<HTMLFormElement>(null);
  const originsLabelId = useId();
  const nextOriginId = useRef(origins.length);
  const focusSelector = useRef<string | undefined>(undefined);
  const originInputId = (id: number) => `${originsLabelId}-${id}`;

  useEffect(() => {
    if (focusSelector.current) {
      formRef.current?.querySelector<HTMLElement>(focusSelector.current)?.focus();
      focusSelector.current = undefined;
    }
  }, [errors, origins]);

  const authModeInfo = AUTH_MODE_DESCRIPTIONS[authMode];
  const fieldStatus = (field: string) =>
    errors[field] ? { type: "error" as const, message: errors[field] } : undefined;

  function addOrigin() {
    const id = nextOriginId.current++;
    focusSelector.current = `[id="${originInputId(id)}"]`;
    setOrigins((items) => [...items, { id, value: "" }]);
  }

  function removeOrigin(index: number) {
    const remaining = origins.filter((_, position) => position !== index);
    if (remaining.length === 0) return;

    focusSelector.current = `[id="${originInputId(remaining[Math.min(index, remaining.length - 1)].id)}"]`;
    setOrigins(remaining);
    setErrors((prev) => {
      const next = { ...prev };
      delete next[originInputId(origins[index].id)];
      return next;
    });
  }

  async function copyValue(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast({ body: `${label} 已复制`, uniqueID: "internal-app-config-copy" });
    } catch {
      toast({ body: "复制失败，请手动复制", type: "error", uniqueID: "internal-app-config-copy" });
    }
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};

    const parsedMinutes = Number(sessionMaxAge);
    if (!Number.isFinite(parsedMinutes) || parsedMinutes < 5 || parsedMinutes > 10080) {
      nextErrors.sessionMaxAge = "会话有效期需在 5 至 10080 分钟之间";
    }

    const trimmedBaseUrl = baseUrl.trim();
    const trimmedCallbackPath = callbackPath.trim();
    const trimmedLogoutUrl = logoutWebhookUrl.trim();

    if (!trimmedBaseUrl || !isValidHttpUrl(trimmedBaseUrl)) {
      nextErrors.baseUrl = "应用地址格式无效";
    }
    if (!trimmedCallbackPath.startsWith("/")) {
      nextErrors.callbackPath = "登录回调路径需以 / 开头";
    }
    if (trimmedLogoutUrl && !isValidHttpUrl(trimmedLogoutUrl)) {
      nextErrors.logoutWebhookUrl = "单点登出通知地址格式无效";
    }

    const validOrigins: string[] = [];
    let hasInvalidOrigin = false;
    for (const item of origins) {
      const trimmed = item.value.trim();
      if (!trimmed) continue;
      if (!isValidHttpUrl(trimmed)) {
        nextErrors[originInputId(item.id)] = "请输入以 http:// 或 https:// 开头的有效地址";
        hasInvalidOrigin = true;
      } else {
        validOrigins.push(trimmed.replace(/\/+$/, ""));
      }
    }

    if (validOrigins.length === 0 && !hasInvalidOrigin) {
      nextErrors[originInputId(origins[0].id)] = "至少填写一个有效的可信来源地址";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast({ body: "请检查配置字段中的错误提示", type: "error", uniqueID: "internal-app-config-save" });
      return;
    }

    const dedupedOrigins = Array.from(new Set(validOrigins));
    updateAppConfig(app.id, {
      authMode,
      sessionMaxAgeMinutes: Math.round(parsedMinutes),
      autoProvisionUser,
      requireMfaForAdmin,
      trustedOrigins: dedupedOrigins,
      baseUrl: trimmedBaseUrl.replace(/\/+$/, ""),
      callbackPath: trimmedCallbackPath,
      logoutWebhookUrl: trimmedLogoutUrl,
    });

    setOrigins(dedupedOrigins.map((value) => ({ id: nextOriginId.current++, value })));
    setErrors({});
    toast({
      body: "基本配置已保存，可前往 CI/CD 同步发布",
      uniqueID: "internal-app-config-save",
    });
  }

  function handleDelete() {
    deleteApp(app.id);
    setConfirmDelete(false);
    toast({ body: `子应用「${app.name}」已删除`, uniqueID: "internal-app-delete" });
    router.replace("/admin/internal-apps");
  }

  return (
    <div className="internal-app-two-pane">
      <form ref={formRef} onSubmit={handleSave} noValidate style={{ minInlineSize: 0 }}>
        <VStack gap={5}>
          <Card padding={5}>
            <VStack gap={5}>
              <VStack gap={4}>
                <Heading level={3} accessibilityLevel={2}>
                  认证策略
                </Heading>

                <FormLayout defaultOptionality="required">
                  <div className="internal-app-two-col">
                    <Selector
                      label="认证模式"
                      value={authMode}
                      onChange={(value) => setAuthMode(value as SsoAuthMode)}
                      options={[
                        { value: "hybrid", label: AUTH_MODE_LABELS.hybrid },
                        { value: "session_cookie", label: AUTH_MODE_LABELS.session_cookie },
                        { value: "token_exchange", label: AUTH_MODE_LABELS.token_exchange },
                      ]}
                      width="100%"
                    />
                    <TextInput
                      label="会话有效期（分钟）"
                      type="text"
                      inputMode="numeric"
                      value={sessionMaxAge}
                      onChange={(value) => {
                        setSessionMaxAge(value);
                        if (errors.sessionMaxAge) setErrors((prev) => ({ ...prev, sessionMaxAge: "" }));
                      }}
                      status={fieldStatus("sessionMaxAge")}
                      isRequired
                      width="100%"
                    />
                  </div>

                  <Switch
                    label="首次登录自动同步账号档案"
                    description="用户首次访问子应用时，自动初始化基础资料与默认角色权限"
                    value={autoProvisionUser}
                    onChange={setAutoProvisionUser}
                  />
                  <Switch
                    label="管理角色访问强制验证多因素认证"
                    description="持有管理员角色或管理级 Scopes 时要求通过强认证校验"
                    value={requireMfaForAdmin}
                    onChange={setRequireMfaForAdmin}
                  />
                </FormLayout>
              </VStack>

              <Divider />

              <VStack gap={4}>
                <Heading level={3} accessibilityLevel={2}>
                  接入端点
                </Heading>

                <FormLayout defaultOptionality="required">
                  <TextInput
                    label="应用地址（Base URL）"
                    type="url"
                    value={baseUrl}
                    onChange={(value) => {
                      setBaseUrl(value);
                      if (errors.baseUrl) setErrors((prev) => ({ ...prev, baseUrl: "" }));
                    }}
                    status={fieldStatus("baseUrl")}
                    hasSpellCheck={false}
                    autoCapitalize="none"
                    hasAutoCorrect={false}
                    isRequired
                    width="100%"
                  />
                  <div className="internal-app-two-col">
                    <TextInput
                      label="登录回调路径"
                      value={callbackPath}
                      onChange={(value) => {
                        setCallbackPath(value);
                        if (errors.callbackPath) setErrors((prev) => ({ ...prev, callbackPath: "" }));
                      }}
                      status={fieldStatus("callbackPath")}
                      hasSpellCheck={false}
                      autoCapitalize="none"
                      hasAutoCorrect={false}
                      isRequired
                      width="100%"
                    />
                    <TextInput
                      label="单点登出通知地址"
                      type="url"
                      value={logoutWebhookUrl}
                      onChange={(value) => {
                        setLogoutWebhookUrl(value);
                        if (errors.logoutWebhookUrl) setErrors((prev) => ({ ...prev, logoutWebhookUrl: "" }));
                      }}
                      status={fieldStatus("logoutWebhookUrl")}
                      hasSpellCheck={false}
                      autoCapitalize="none"
                      hasAutoCorrect={false}
                      isOptional
                      width="100%"
                    />
                  </div>
                </FormLayout>
              </VStack>

              <Divider />

              <VStack gap={4}>
                <Heading level={3} accessibilityLevel={2}>
                  安全配置
                </Heading>

                <FormLayout defaultOptionality="required">
                  <VStack gap={2} role="group" aria-labelledby={originsLabelId}>
                    <FieldLabel
                      label="可信来源（Trusted Origins）"
                      description="登录成功或跨域交换令牌时仅允许以下来源"
                      inputID={originInputId(origins[0].id)}
                      labelID={originsLabelId}
                      isGroupLabel
                      isRequired
                    />
                    {origins.map(({ id, value }, index) => {
                      const inputId = originInputId(id);
                      return (
                        <HStack key={id} gap={2} vAlign="start">
                          <StackItem size="fill" style={{ minInlineSize: 0 }}>
                            <TextInput
                              id={inputId}
                              label={`可信来源 ${index + 1}`}
                              isLabelHidden
                              type="url"
                              value={value}
                              onChange={(next) => {
                                setOrigins((items) =>
                                  items.map((item) => (item.id === id ? { id, value: next } : item)),
                                );
                                if (errors[inputId]) setErrors((prev) => ({ ...prev, [inputId]: "" }));
                              }}
                              placeholder="https://app.internal.local"
                              status={fieldStatus(inputId)}
                              isRequired
                              hasSpellCheck={false}
                              autoCapitalize="none"
                              hasAutoCorrect={false}
                              width="100%"
                            />
                          </StackItem>
                          {origins.length > 1 && (
                            <Button
                              type="button"
                              label={`删除第 ${index + 1} 个可信来源`}
                              icon={<Icon icon="close" size="sm" />}
                              isIconOnly
                              variant="ghost"
                              onClick={() => removeOrigin(index)}
                            />
                          )}
                        </HStack>
                      );
                    })}
                    <HStack>
                      <Button
                        type="button"
                        label="添加可信来源"
                        icon={<Icon icon={PlusIcon} size="sm" />}
                        onClick={addOrigin}
                      />
                    </HStack>
                  </VStack>
                </FormLayout>
              </VStack>
            </VStack>
          </Card>

          <HStack>
            <Button label="保存配置" type="submit" variant="primary" />
          </HStack>
        </VStack>
      </form>

      <VStack as="aside" gap={4} aria-label="接入凭证与认证端点">
        <Card padding={5}>
          <VStack gap={4}>
            <Heading level={3} accessibilityLevel={2}>
              子应用接入信息
            </Heading>

            <VStack gap={1}>
              <Text type="supporting" color="secondary">
                应用标识（App Key）
              </Text>
              <div className="internal-app-endpoint-row">
                <Text type="code" maxLines={1}>
                  {app.appKey}
                </Text>
                <IconButton
                  label="复制应用标识"
                  tooltip="复制应用标识"
                  icon={<Icon icon="copy" size="sm" />}
                  variant="ghost"
                  size="sm"
                  onClick={() => copyValue(app.appKey, "应用标识")}
                />
              </div>
            </VStack>

            <Banner
              status="info"
              title={authModeInfo.title}
              description={authModeInfo.description}
              collapsible={false}
            />
          </VStack>
        </Card>

        <Card padding={5}>
          <VStack gap={4}>
            <Heading level={3} accessibilityLevel={2}>
              认证中心端点
            </Heading>

            <VStack gap={3}>
              {AUTH_CENTER_ENDPOINTS.map((endpoint, index) => (
                <VStack key={endpoint.label} gap={3}>
                  {index > 0 && <Divider />}
                  <VStack gap={0.5}>
                    <Text type="supporting" color="secondary">
                      {endpoint.label}
                    </Text>
                    <div className="internal-app-endpoint-row">
                      <StackItem size="fill" style={{ minInlineSize: 0 }}>
                        <Text type="code" maxLines={1}>
                          {endpoint.value}
                        </Text>
                      </StackItem>
                      <IconButton
                        label={`复制${endpoint.label}`}
                        tooltip={`复制${endpoint.label}`}
                        icon={<Icon icon="copy" size="sm" />}
                        variant="ghost"
                        size="sm"
                        onClick={() => copyValue(endpoint.value, endpoint.label)}
                      />
                    </div>
                  </VStack>
                </VStack>
              ))}
            </VStack>
          </VStack>
        </Card>

        <Card padding={5}>
          <VStack gap={3}>
            <Heading level={3} accessibilityLevel={2}>
              危险操作
            </Heading>
            <Text type="supporting" color="secondary">
              删除后无法恢复，接入配置、自定义 Scopes 与 CI/CD 凭证将一并移除
            </Text>
            <HStack>
              <Button
                label="删除子应用"
                variant="destructive"
                size="sm"
                onClick={() => setConfirmDelete(true)}
              />
            </HStack>
          </VStack>
        </Card>
      </VStack>

      <AlertDialog
        isOpen={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="删除这个内部子应用？"
        description={`将移除「${app.name}」的接入配置、Scopes 与 CI/CD 凭证`}
        actionLabel="删除子应用"
        cancelLabel="取消"
        onAction={handleDelete}
      />
    </div>
  );
}

"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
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
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import type { InternalApp } from "@/common/internal-apps-mock";
import { useAppToast } from "@/components/app-toast";
import { PlusIcon } from "@/components/internal-apps/icons";
import { useInternalAppsStore } from "@/components/internal-apps/use-internal-apps-store";

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

const subscribeNoop = () => () => {};
const getClientOrigin = () => window.location.origin;
const getServerOrigin = () => "https://auth.corp.internal.local";

export function InternalAppConfigTab({ app }: { app: InternalApp }) {
  const router = useRouter();
  const toast = useAppToast();
  const { updateAppConfig, deleteApp } = useInternalAppsStore();
  const authOrigin = useSyncExternalStore(subscribeNoop, getClientOrigin, getServerOrigin);

  const [tokenTtlMinutes, setTokenTtlMinutes] = useState(String(app.tokenTtlMinutes));
  const [apiPathPrefix, setApiPathPrefix] = useState(app.apiPathPrefix);
  const [publicPaths, setPublicPaths] = useState(() =>
    (app.publicPaths.length ? app.publicPaths : [""]).map((value, id) => ({ id, value })),
  );

  const [baseUrl, setBaseUrl] = useState(app.baseUrl);
  const [origins, setOrigins] = useState(() =>
    (app.trustedOrigins.length ? app.trustedOrigins : []).map((value, id) => ({ id, value })),
  );

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  const formRef = useRef<HTMLFormElement>(null);
  const publicPathsLabelId = useId();
  const originsLabelId = useId();
  const nextPublicPathId = useRef(publicPaths.length);
  const nextOriginId = useRef(origins.length);
  const focusSelector = useRef<string | undefined>(undefined);

  const publicPathInputId = (id: number) => `${publicPathsLabelId}-${id}`;
  const originInputId = (id: number) => `${originsLabelId}-${id}`;

  useEffect(() => {
    if (focusSelector.current) {
      formRef.current?.querySelector<HTMLElement>(focusSelector.current)?.focus();
      focusSelector.current = undefined;
    }
  }, [errors, publicPaths, origins]);

  const fieldStatus = (field: string) =>
    errors[field] ? { type: "error" as const, message: errors[field] } : undefined;

  function addPublicPath() {
    const id = nextPublicPathId.current++;
    focusSelector.current = `[id="${publicPathInputId(id)}"]`;
    setPublicPaths((items) => [...items, { id, value: "" }]);
  }

  function removePublicPath(index: number) {
    const remaining = publicPaths.filter((_, position) => position !== index);
    if (remaining.length > 0) {
      focusSelector.current = `[id="${publicPathInputId(remaining[Math.min(index, remaining.length - 1)].id)}"]`;
    }
    setPublicPaths(remaining);
    setErrors((prev) => {
      const next = { ...prev };
      delete next[publicPathInputId(publicPaths[index].id)];
      return next;
    });
  }

  function addOrigin() {
    const id = nextOriginId.current++;
    focusSelector.current = `[id="${originInputId(id)}"]`;
    setOrigins((items) => [...items, { id, value: "" }]);
  }

  function removeOrigin(index: number) {
    const remaining = origins.filter((_, position) => position !== index);
    if (remaining.length > 0) {
      focusSelector.current = `[id="${originInputId(remaining[Math.min(index, remaining.length - 1)].id)}"]`;
    }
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
      toast({ body: `${label}已复制`, uniqueID: "internal-app-config-copy" });
    } catch {
      toast({ body: "复制失败，请手动复制", type: "error", uniqueID: "internal-app-config-copy" });
    }
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};

    const parsedMinutes = Number(tokenTtlMinutes);
    if (!Number.isFinite(parsedMinutes) || parsedMinutes < 5 || parsedMinutes > 1440) {
      nextErrors.tokenTtlMinutes = "令牌有效期需在 5 至 1440 分钟之间";
    }

    const trimmedApiPrefix = apiPathPrefix.trim();
    if (!trimmedApiPrefix.startsWith("/")) {
      nextErrors.apiPathPrefix = "API 路径前缀需以 / 开头";
    }

    const validPublicPaths: string[] = [];
    for (const item of publicPaths) {
      const trimmed = item.value.trim();
      if (!trimmed) continue;
      if (!trimmed.startsWith("/")) {
        nextErrors[publicPathInputId(item.id)] = "白名单路径需以 / 开头";
      } else {
        validPublicPaths.push(trimmed);
      }
    }

    const trimmedBaseUrl = baseUrl.trim();
    if (!trimmedBaseUrl || !isValidHttpUrl(trimmedBaseUrl)) {
      nextErrors.baseUrl = "应用地址格式无效";
    }

    const validOrigins: string[] = [];
    for (const item of origins) {
      const trimmed = item.value.trim();
      if (!trimmed) continue;
      if (!isValidHttpUrl(trimmed)) {
        nextErrors[originInputId(item.id)] = "请输入以 http:// 或 https:// 开头的有效地址";
      } else {
        validOrigins.push(trimmed.replace(/\/+$/, ""));
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast({ body: "请检查配置字段中的错误提示", type: "error", uniqueID: "internal-app-config-save" });
      return;
    }

    const dedupedPublicPaths = Array.from(new Set(validPublicPaths));
    const dedupedOrigins = Array.from(new Set(validOrigins));

    updateAppConfig(app.id, {
      tokenTtlMinutes: Math.round(parsedMinutes),
      apiPathPrefix: trimmedApiPrefix,
      publicPaths: dedupedPublicPaths,
      baseUrl: trimmedBaseUrl.replace(/\/+$/, ""),
      trustedOrigins: dedupedOrigins,
    });

    setPublicPaths(
      (dedupedPublicPaths.length ? dedupedPublicPaths : [""]).map((value) => ({
        id: nextPublicPathId.current++,
        value,
      })),
    );
    setOrigins(dedupedOrigins.map((value) => ({ id: nextOriginId.current++, value })));
    setErrors({});
    toast({
      body: "基本配置已保存",
      uniqueID: "internal-app-config-save",
    });
  }

  function handleDelete() {
    deleteApp(app.id);
    setConfirmDelete(false);
    toast({ body: `子应用「${app.name}」已删除`, uniqueID: "internal-app-delete" });
    router.replace("/admin/internal-apps");
  }

  const gatewayEndpoints = [
    { label: "ForwardAuth 校验端点", value: "http://auth-service:4000/internal/auth/verify" },
    { label: "Scope 声明同步端点", value: `${authOrigin}/internal/scopes/sync` },
    { label: "M2M 令牌端点", value: `${authOrigin}/oauth/token` },
    { label: "JWKS 公钥端点", value: `${authOrigin}/.well-known/jwks.json` },
  ];

  return (
    <div className="internal-app-two-pane">
      <form ref={formRef} onSubmit={handleSave} noValidate style={{ minInlineSize: 0 }}>
        <VStack gap={5}>
          <Card padding={5}>
            <VStack gap={5}>
              <VStack gap={4}>
                <Heading level={3} accessibilityLevel={2}>
                  网关鉴权策略
                </Heading>

                <FormLayout defaultOptionality="required">
                  <div className="internal-app-two-col">
                    <TextInput
                      label="M2M 令牌有效期（分钟）"
                      description="仅控制 client_credentials 访问令牌时长，浏览器登录态复用主域共享 Cookie"
                      type="text"
                      inputMode="numeric"
                      value={tokenTtlMinutes}
                      onChange={(value) => {
                        setTokenTtlMinutes(value);
                        if (errors.tokenTtlMinutes) {
                          setErrors((prev) => ({ ...prev, tokenTtlMinutes: "" }));
                        }
                      }}
                      status={fieldStatus("tokenTtlMinutes")}
                      isRequired
                      width="100%"
                    />
                    <TextInput
                      label="API 路径前缀"
                      description="匹配该前缀的未登录请求返回 401 JSON，其余页面路径 302 跳转至统一登录"
                      value={apiPathPrefix}
                      onChange={(value) => {
                        setApiPathPrefix(value);
                        if (errors.apiPathPrefix) {
                          setErrors((prev) => ({ ...prev, apiPathPrefix: "" }));
                        }
                      }}
                      status={fieldStatus("apiPathPrefix")}
                      hasSpellCheck={false}
                      autoCapitalize="none"
                      hasAutoCorrect={false}
                      isRequired
                      width="100%"
                    />
                  </div>

                  <VStack gap={2} role="group" aria-labelledby={publicPathsLabelId}>
                    <FieldLabel
                      label="免鉴权白名单路径"
                      description="Traefik ForwardAuth 对以下路径直接放行，常用于健康检查与公开静态资源"
                      inputID={
                        publicPaths[0] ? publicPathInputId(publicPaths[0].id) : publicPathsLabelId
                      }
                      labelID={publicPathsLabelId}
                      isGroupLabel
                      isOptional
                    />
                    {publicPaths.map(({ id, value }, index) => {
                      const inputId = publicPathInputId(id);
                      return (
                        <HStack key={id} gap={2} vAlign="start">
                          <StackItem size="fill" style={{ minInlineSize: 0 }}>
                            <TextInput
                              id={inputId}
                              label={`免鉴权路径 ${index + 1}`}
                              isLabelHidden
                              value={value}
                              onChange={(next) => {
                                setPublicPaths((items) =>
                                  items.map((item) =>
                                    item.id === id ? { id, value: next } : item,
                                  ),
                                );
                                if (errors[inputId]) {
                                  setErrors((prev) => ({ ...prev, [inputId]: "" }));
                                }
                              }}
                              placeholder="/health"
                              status={fieldStatus(inputId)}
                              hasSpellCheck={false}
                              autoCapitalize="none"
                              hasAutoCorrect={false}
                              width="100%"
                            />
                          </StackItem>
                          <Button
                            type="button"
                            label={`删除第 ${index + 1} 个免鉴权路径`}
                            icon={<Icon icon="close" size="sm" />}
                            isIconOnly
                            variant="ghost"
                            onClick={() => removePublicPath(index)}
                          />
                        </HStack>
                      );
                    })}
                    <HStack>
                      <Button
                        type="button"
                        label="添加白名单路径"
                        icon={<Icon icon={PlusIcon} size="sm" />}
                        onClick={addPublicPath}
                      />
                    </HStack>
                  </VStack>
                </FormLayout>
              </VStack>

              <Divider />

              <VStack gap={4}>
                <Heading level={3} accessibilityLevel={2}>
                  接入端点与回跳
                </Heading>

                <FormLayout defaultOptionality="required">
                  <TextInput
                    label="应用地址（Base URL）"
                    description="用于 Traefik 转发时按访问域名识别当前子应用并匹配路由规则"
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

                  <VStack gap={2} role="group" aria-labelledby={originsLabelId}>
                    <FieldLabel
                      label="额外可信回跳来源"
                      description="登录完成后允许 Deep Link 回跳的额外来源，默认自动允许当前应用地址"
                      inputID={origins[0] ? originInputId(origins[0].id) : originsLabelId}
                      labelID={originsLabelId}
                      isGroupLabel
                      isOptional
                    />
                    {origins.map(({ id, value }, index) => {
                      const inputId = originInputId(id);
                      return (
                        <HStack key={id} gap={2} vAlign="start">
                          <StackItem size="fill" style={{ minInlineSize: 0 }}>
                            <TextInput
                              id={inputId}
                              label={`可信回跳来源 ${index + 1}`}
                              isLabelHidden
                              type="url"
                              value={value}
                              onChange={(next) => {
                                setOrigins((items) =>
                                  items.map((item) => (item.id === id ? { id, value: next } : item)),
                                );
                                if (errors[inputId]) setErrors((prev) => ({ ...prev, [inputId]: "" }));
                              }}
                              placeholder="https://app.corp.internal.local"
                              status={fieldStatus(inputId)}
                              hasSpellCheck={false}
                              autoCapitalize="none"
                              hasAutoCorrect={false}
                              width="100%"
                            />
                          </StackItem>
                          <Button
                            type="button"
                            label={`删除第 ${index + 1} 个可信回跳来源`}
                            icon={<Icon icon="close" size="sm" />}
                            isIconOnly
                            variant="ghost"
                            onClick={() => removeOrigin(index)}
                          />
                        </HStack>
                      );
                    })}
                    <HStack>
                      <Button
                        type="button"
                        label="添加回跳来源"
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

      <VStack as="aside" gap={4} aria-label="接入概览与认证端点">
        <Card padding={5}>
          <VStack gap={4}>
            <Heading level={3} accessibilityLevel={2}>
              接入概览
            </Heading>

            <VStack gap={1}>
              <Text type="supporting" color="secondary">
                应用标识（Client ID）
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

            <VStack gap={1}>
              <Text type="supporting" color="secondary">
                Scope 前缀约束
              </Text>
              <Text type="code">{`${app.namespacePrefix}:*`}</Text>
            </VStack>

            <Banner
              status="info"
              title="共享二级域 Cookie + ForwardAuth"
              description="浏览器访问通过主域 HttpOnly Cookie 统一鉴权，服务互调通过 Bearer 令牌校验，网关自动注入 X-User-Id、X-Client-Id 与 X-Scopes"
              collapsible={false}
            />
          </VStack>
        </Card>

        <Card padding={5}>
          <VStack gap={4}>
            <Heading level={3} accessibilityLevel={2}>
              网关与认证端点
            </Heading>

            <VStack gap={3}>
              {gatewayEndpoints.map((endpoint, index) => (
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
              删除后无法恢复，接入配置、声明的 Scopes、凭证及关联会话将一并移除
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
        description={`将移除「${app.name}」的接入配置、Scopes 与 GitHub Actions 同步凭证`}
        actionLabel="删除子应用"
        cancelLabel="取消"
        onAction={handleDelete}
      />
    </div>
  );
}

"use client";

import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { Layout, LayoutContent, LayoutFooter } from "@astryxdesign/core/Layout";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { applicationIdenticon } from "@/common/application-identicon";
import { AUTH_MODE_LABELS, type SsoAuthMode } from "@/common/internal-apps-mock";
import { useAppToast } from "@/components/app-toast";
import { useInternalAppsStore } from "@/components/internal-apps/use-internal-apps-store";

function toAppSlug(name: string): string {
  const normalized = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return normalized ? `internal.${normalized}` : "";
}

function isValidUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function CreateInternalAppDialog({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const toast = useAppToast();
  const { apps, createApp } = useInternalAppsStore();
  const formId = useId();
  const [name, setName] = useState("");
  const [appKey, setAppKey] = useState("");
  const [appKeyEdited, setAppKeyEdited] = useState(false);
  const [description, setDescription] = useState("");
  const [authMode, setAuthMode] = useState<SsoAuthMode>("hybrid");
  const [baseUrl, setBaseUrl] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const identiconSeed = appKey.trim() || name.trim() || "new-internal-app";
  const status = (field: string) =>
    errors[field] ? { type: "error" as const, message: errors[field] } : undefined;

  function handleNameChange(value: string) {
    setName(value);
    if (!appKeyEdited) {
      setAppKey(toAppSlug(value));
      if (errors.appKey) setErrors((prev) => ({ ...prev, appKey: "" }));
    }
    if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
  }

  function handleAppKeyChange(value: string) {
    setAppKeyEdited(true);
    setAppKey(value);
    if (errors.appKey) setErrors((prev) => ({ ...prev, appKey: "" }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    const trimmedName = name.trim();
    const trimmedKey = appKey.trim();
    const trimmedBaseUrl = baseUrl.trim();

    if (!trimmedName) nextErrors.name = "请输入子应用名称";
    if (!trimmedKey) {
      nextErrors.appKey = "请输入应用标识";
    } else if (!/^[a-z][a-z0-9._-]{2,48}$/.test(trimmedKey)) {
      nextErrors.appKey = "仅支持小写字母开头，包含字母、数字、点或连字符";
    } else if (apps.some((item) => item.appKey === trimmedKey)) {
      nextErrors.appKey = "该应用标识已被使用";
    }

    if (!trimmedBaseUrl) {
      nextErrors.baseUrl = "请输入应用地址";
    } else if (!isValidUrl(trimmedBaseUrl)) {
      nextErrors.baseUrl = "请输入以 http:// 或 https:// 开头的有效地址";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast({ body: "请检查表单信息", type: "error", uniqueID: "internal-app-create" });
      return;
    }

    const created = createApp({
      name: trimmedName,
      appKey: trimmedKey,
      description,
      authMode,
      baseUrl: trimmedBaseUrl,
    });

    toast({ body: "内部子应用已创建", uniqueID: "internal-app-create" });
    onOpenChange(false);
    router.push(`/admin/internal-apps/${created.id}`);
  }

  return (
    <Dialog isOpen={isOpen} onOpenChange={onOpenChange} purpose="form" width={560}>
      <Layout
        header={<DialogHeader title="新建内部子应用" onOpenChange={onOpenChange} />}
        content={
          <LayoutContent>
            <form id={formId} onSubmit={handleSubmit} noValidate>
              <VStack gap={5}>
                <HStack gap={3} vAlign="center" className="internal-app-surface-box">
                  <Avatar
                    src={applicationIdenticon(identiconSeed)}
                    name={name || "新子应用"}
                    size="lg"
                    shape="rounded"
                    tooltip={false}
                  />
                  <StackItem size="fill" style={{ minInlineSize: 0 }}>
                    <VStack gap={0.5}>
                      <Text type="label" maxLines={1}>
                        {name.trim() || "未命名内部子应用"}
                      </Text>
                      <Text type="code" color="secondary" maxLines={1}>
                        {appKey.trim() || "internal.app-slug"}
                      </Text>
                    </VStack>
                  </StackItem>
                </HStack>

                <FormLayout defaultOptionality="required">
                  <TextInput
                    label="应用名称"
                    value={name}
                    onChange={handleNameChange}
                    placeholder="例如：审批中心"
                    status={status("name")}
                    hasAutoFocus
                    isRequired
                    width="100%"
                  />
                  <TextInput
                    label="应用标识"
                    value={appKey}
                    onChange={handleAppKeyChange}
                    placeholder="internal.approval"
                    description="全局唯一标识，用于 SSO 会话鉴权与 CI/CD 声明式配置"
                    status={status("appKey")}
                    hasSpellCheck={false}
                    autoCapitalize="none"
                    hasAutoCorrect={false}
                    isRequired
                    width="100%"
                  />
                  <TextArea
                    label="应用简介"
                    value={description}
                    onChange={setDescription}
                    placeholder="简述子应用职责与接入认证中心的场景"
                    rows={2}
                    isOptional
                    width="100%"
                  />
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
                    label="应用地址"
                    type="url"
                    value={baseUrl}
                    onChange={(value) => {
                      setBaseUrl(value);
                      if (errors.baseUrl) setErrors((prev) => ({ ...prev, baseUrl: "" }));
                    }}
                    placeholder="https://app.internal.local"
                    status={status("baseUrl")}
                    hasSpellCheck={false}
                    autoCapitalize="none"
                    hasAutoCorrect={false}
                    isRequired
                    width="100%"
                  />
                </FormLayout>
              </VStack>
            </form>
          </LayoutContent>
        }
        footer={
          <LayoutFooter hasDivider>
            <HStack gap={2} hAlign="end">
              <Button label="取消" onClick={() => onOpenChange(false)} />
              <Button label="创建子应用" type="submit" form={formId} variant="primary" />
            </HStack>
          </LayoutFooter>
        }
      />
    </Dialog>
  );
}

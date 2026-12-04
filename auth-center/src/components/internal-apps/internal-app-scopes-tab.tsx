"use client";

import { Fragment, useId, useMemo, useState, type ReactNode } from "react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Code } from "@astryxdesign/core/Code";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Divider } from "@astryxdesign/core/Divider";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { FieldStatus } from "@astryxdesign/core/FieldStatus";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Layout, LayoutContent, LayoutFooter } from "@astryxdesign/core/Layout";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { applicationIdenticon } from "@/common/application-identicon";
import {
  buildAppTokenExample,
  buildAuthorizeExample,
  buildPermissionsJson,
  buildScopeCatalog,
  getCatalogScopeByKey,
  parsePermissionsJson,
  PLATFORM_SCOPE_PROVIDER_ID,
  SCOPE_IDENTITY_LABELS,
  SCOPE_TEMPLATES,
  type CatalogScope,
  type InternalApp,
  type ScopeIdentity,
  type ScopeIdentityFilter,
  type ScopeProviderKind,
  type ScopeTemplate,
} from "@/common/internal-apps-mock";
import { useAppToast } from "@/components/app-toast";
import { ShieldIcon } from "@/components/internal-apps/icons";
import {
  SecondaryVerticalNav,
  type SecondaryNavItem,
} from "@/components/internal-apps/secondary-vertical-nav";
import { useInternalAppsStore } from "@/components/internal-apps/use-internal-apps-store";

function ScopeTemplatesDialog({
  app,
  isOpen,
  onOpenChange,
}: {
  app: InternalApp;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const toast = useAppToast();
  const { applyScopeGrants } = useInternalAppsStore();

  const userSet = useMemo(() => new Set(app.permissions.user), [app.permissions.user]);
  const appSet = useMemo(() => new Set(app.permissions.app), [app.permissions.app]);

  function isTemplateApplied(template: ScopeTemplate): boolean {
    const allUserGranted = template.scopes.user.every((key) => userSet.has(key));
    const allAppGranted = template.scopes.app.every((key) => appSet.has(key));
    return allUserGranted && allAppGranted;
  }

  function handleApplyTemplate(template: ScopeTemplate) {
    applyScopeGrants(app.id, template.scopes, "merge");
    toast({
      body: `已开通「${template.name}」权限包`,
      uniqueID: "internal-app-template-apply",
    });
    onOpenChange(false);
  }

  return (
    <Dialog isOpen={isOpen} onOpenChange={onOpenChange} purpose="form" width={640}>
      <Layout
        header={<DialogHeader title="能力场景模板" onOpenChange={onOpenChange} />}
        content={
          <LayoutContent>
            <VStack gap={4}>
              <Text type="supporting" color="secondary">
                选择常见业务场景模板，一键补充开通对应的用户身份与应用身份权限
              </Text>
              <VStack gap={3}>
                {SCOPE_TEMPLATES.map((template) => {
                  const applied = isTemplateApplied(template);
                  return (
                    <Card key={template.id} padding={4}>
                      <VStack gap={3}>
                        <HStack gap={3} vAlign="start" hAlign="between" wrap="wrap">
                          <StackItem size="fill" style={{ minInlineSize: "min(100%, 240px)" }}>
                            <VStack gap={1}>
                              <HStack gap={2} vAlign="center" wrap="wrap">
                                <Text type="label">{template.name}</Text>
                                {applied && <Badge label="已全部开通" variant="success" />}
                              </HStack>
                              <Text type="supporting" color="secondary">
                                {template.description}
                              </Text>
                            </VStack>
                          </StackItem>
                          <Button
                            label={applied ? "已全部开通" : "一键开通"}
                            variant={applied ? "secondary" : "primary"}
                            size="sm"
                            isDisabled={applied}
                            onClick={() => handleApplyTemplate(template)}
                          />
                        </HStack>

                        <VStack gap={2}>
                          {template.scopes.user.length > 0 && (
                            <HStack gap={1.5} vAlign="center" wrap="wrap">
                              <Text type="supporting" color="secondary">
                                用户身份：
                              </Text>
                              {template.scopes.user.map((key) => (
                                <Code key={key}>{key}</Code>
                              ))}
                            </HStack>
                          )}
                          {template.scopes.app.length > 0 && (
                            <HStack gap={1.5} vAlign="center" wrap="wrap">
                              <Text type="supporting" color="secondary">
                                应用身份：
                              </Text>
                              {template.scopes.app.map((key) => (
                                <Code key={key}>{key}</Code>
                              ))}
                            </HStack>
                          )}
                        </VStack>
                      </VStack>
                    </Card>
                  );
                })}
              </VStack>
            </VStack>
          </LayoutContent>
        }
        footer={
          <LayoutFooter hasDivider>
            <HStack gap={2} hAlign="end">
              <Button label="关闭" onClick={() => onOpenChange(false)} />
            </HStack>
          </LayoutFooter>
        }
      />
    </Dialog>
  );
}

function ImportExportScopesDialog({
  app,
  activeIdentity,
  isOpen,
  onOpenChange,
}: {
  app: InternalApp;
  activeIdentity: ScopeIdentity;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const toast = useAppToast();
  const { applyScopeGrants } = useInternalAppsStore();

  const [mode, setMode] = useState<"export" | "import">("export");
  const [rawJson, setRawJson] = useState("");
  const [replaceExisting, setReplaceExisting] = useState(false);

  const exportedJson = buildPermissionsJson(app);
  const parsed = useMemo(
    () => (rawJson.trim() ? parsePermissionsJson(rawJson, activeIdentity) : null),
    [rawJson, activeIdentity],
  );
  const canSubmitImport = Boolean(
    parsed && parsed.ok && (parsed.user.length > 0 || parsed.app.length > 0),
  );

  function handleConfirmImport() {
    if (!parsed || !parsed.ok) return;
    applyScopeGrants(
      app.id,
      { user: parsed.user, app: parsed.app },
      replaceExisting ? "replace" : "merge",
    );
    toast({
      body: replaceExisting ? "已按导入清单覆盖权限配置" : "已按导入清单补充开通权限",
      uniqueID: "internal-app-scopes-import",
    });
    onOpenChange(false);
  }

  return (
    <Dialog isOpen={isOpen} onOpenChange={onOpenChange} purpose="form" width={620}>
      <Layout
        header={<DialogHeader title="导入 / 导出权限配置" onOpenChange={onOpenChange} />}
        content={
          <LayoutContent>
            <VStack gap={4}>
              <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
                <SegmentedControl
                  label="选择操作模式"
                  value={mode}
                  onChange={(value) => setMode(value as "export" | "import")}
                  size="sm"
                >
                  <SegmentedControlItem value="export" label="导出 JSON" />
                  <SegmentedControlItem value="import" label="导入 JSON" />
                </SegmentedControl>
                {mode === "export" && (
                  <Button
                    label="填入导入框体验"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setRawJson(exportedJson);
                      setMode("import");
                    }}
                  />
                )}
              </HStack>

              {mode === "export" ? (
                <VStack gap={3}>
                  <Text type="supporting" color="secondary">
                    导出当前应用已开通的双身份权限清单，可用于文档沉淀、脚本校验或跨应用复用
                  </Text>
                  <CodeBlock
                    code={exportedJson}
                    language="json"
                    width="100%"
                    hasCopyButton
                    hasLanguageLabel
                    size="sm"
                  />
                </VStack>
              ) : (
                <VStack gap={4}>
                  <FormLayout>
                    <TextArea
                      label="权限 JSON"
                      description="支持 { scopes: { user: [...], app: [...] } }、{ user, app } 或单个身份的权限标识数组"
                      value={rawJson}
                      onChange={setRawJson}
                      placeholder={
                        '{\n  "scopes": {\n    "user": ["openid", "profile", "base:record:read"],\n    "app": ["base:record:read", "base:sync"]\n  }\n}'
                      }
                      rows={8}
                      hasSpellCheck={false}
                      width="100%"
                    />
                    <Switch
                      label="覆盖现有权限"
                      description="开启后将替换为导入清单中的权限；关闭则保留已有权限并追加开通"
                      value={replaceExisting}
                      onChange={setReplaceExisting}
                    />
                  </FormLayout>

                  {parsed && !parsed.ok && (
                    <FieldStatus type="error" variant="detached" message={parsed.error} />
                  )}

                  {parsed && parsed.ok && (
                    <VStack gap={3}>
                      {parsed.ignored.length > 0 && (
                        <Banner
                          status="warning"
                          title="部分权限未匹配已同步目录或不支持对应身份"
                          description={`已自动忽略：${parsed.ignored.join("、")}`}
                          collapsible={false}
                        />
                      )}
                      <div className="internal-app-surface-box">
                        <VStack gap={3}>
                          <Text type="label">解析预览</Text>
                          <VStack gap={1.5}>
                            <Text type="supporting" color="secondary">
                              用户身份（{parsed.user.length} 项）
                            </Text>
                            {parsed.user.length > 0 ? (
                              <HStack gap={1.5} wrap="wrap">
                                {parsed.user.map((key) => (
                                  <Code key={key}>{key}</Code>
                                ))}
                              </HStack>
                            ) : (
                              <Text type="supporting" color="secondary">
                                无匹配项
                              </Text>
                            )}
                          </VStack>
                          <Divider />
                          <VStack gap={1.5}>
                            <Text type="supporting" color="secondary">
                              应用身份（{parsed.app.length} 项）
                            </Text>
                            {parsed.app.length > 0 ? (
                              <HStack gap={1.5} wrap="wrap">
                                {parsed.app.map((key) => (
                                  <Code key={key}>{key}</Code>
                                ))}
                              </HStack>
                            ) : (
                              <Text type="supporting" color="secondary">
                                无匹配项
                              </Text>
                            )}
                          </VStack>
                        </VStack>
                      </div>
                    </VStack>
                  )}
                </VStack>
              )}
            </VStack>
          </LayoutContent>
        }
        footer={
          <LayoutFooter hasDivider>
            <HStack gap={2} hAlign="end">
              <Button label={mode === "export" ? "关闭" : "取消"} onClick={() => onOpenChange(false)} />
              {mode === "import" && (
                <Button
                  label="确认导入"
                  variant="primary"
                  isDisabled={!canSubmitImport}
                  onClick={handleConfirmImport}
                />
              )}
            </HStack>
          </LayoutFooter>
        }
      />
    </Dialog>
  );
}

function ScopeExamplesDrawerContent({
  app,
  initialIdentity,
  onClose,
}: {
  app: InternalApp;
  initialIdentity: ScopeIdentity;
  onClose: () => void;
}) {
  const [previewIdentity, setPreviewIdentity] = useState<ScopeIdentity>(initialIdentity);

  const authorizeExample = buildAuthorizeExample(app);
  const appTokenExample = buildAppTokenExample(app);

  const grantedUserCatalog = useMemo(
    () =>
      app.permissions.user
        .map((key) => getCatalogScopeByKey(key))
        .filter((scope): scope is CatalogScope => Boolean(scope)),
    [app.permissions.user],
  );
  const approvalAppCatalog = useMemo(
    () =>
      app.permissions.app
        .map((key) => getCatalogScopeByKey(key))
        .filter((scope): scope is CatalogScope => Boolean(scope?.requireApproval)),
    [app.permissions.app],
  );

  return (
    <Layout
      header={<DrawerHeader title="请求与授权示例" hasDivider onOpenChange={(open) => !open && onClose()} />}
      content={
        <LayoutContent>
          <VStack gap={4}>
            <SegmentedControl
              label="选择示例身份"
              value={previewIdentity}
              onChange={(value) => setPreviewIdentity(value as ScopeIdentity)}
              size="sm"
            >
              <SegmentedControlItem value="user" label={SCOPE_IDENTITY_LABELS.user} />
              <SegmentedControlItem value="app" label={SCOPE_IDENTITY_LABELS.app} />
            </SegmentedControl>

            {previewIdentity === "user" ? (
              <VStack gap={4}>
                <VStack gap={2}>
                  <Text type="label">用户授权请求示例</Text>
                  <Text type="supporting" color="secondary">
                    基于当前已开通的用户身份权限实时拼接 OAuth 授权请求参数
                  </Text>
                  <CodeBlock
                    code={authorizeExample}
                    language="plaintext"
                    width="100%"
                    hasCopyButton
                    size="sm"
                  />
                </VStack>

                <Divider />

                <VStack gap={2}>
                  <Text type="label">用户授权页预览</Text>
                  <Text type="supporting" color="secondary">
                    {app.name} 请求获取以下权限
                  </Text>
                  <VStack gap={2}>
                    {grantedUserCatalog.map((scope) => (
                      <HStack key={scope.key} gap={2} vAlign="start">
                        <Icon icon="success" color="success" size="sm" />
                        <StackItem size="fill" style={{ minInlineSize: 0 }}>
                          <VStack gap={0.5}>
                            <Text type="supporting" weight="medium">
                              {scope.name}
                            </Text>
                            <Text type="supporting" color="secondary">
                              {scope.description}
                            </Text>
                          </VStack>
                        </StackItem>
                      </HStack>
                    ))}
                  </VStack>
                </VStack>
              </VStack>
            ) : (
              <VStack gap={4}>
                <VStack gap={2}>
                  <Text type="label">应用令牌请求示例</Text>
                  <Text type="supporting" color="secondary">
                    已开通的应用身份权限可通过客户端凭证换取访问令牌
                  </Text>
                  <CodeBlock
                    code={appTokenExample}
                    language="plaintext"
                    width="100%"
                    hasCopyButton
                    size="sm"
                  />
                </VStack>

                <Divider />

                <VStack gap={2}>
                  <Text type="label">安全审批提示</Text>
                  <Text type="supporting" color="secondary">
                    应用身份不经过用户授权确认页，开通后由应用凭证直接换取访问令牌
                  </Text>
                  {approvalAppCatalog.length === 0 ? (
                    <Text type="supporting" color="secondary">
                      当前已开通的应用身份权限均无需额外审批
                    </Text>
                  ) : (
                    <VStack gap={2}>
                      {approvalAppCatalog.map((scope) => (
                        <HStack key={scope.key} gap={2} vAlign="start">
                          <Icon icon="warning" color="warning" size="sm" />
                          <StackItem size="fill" style={{ minInlineSize: 0 }}>
                            <VStack gap={0.5}>
                              <HStack gap={1.5} vAlign="center" wrap="wrap">
                                <Code>{scope.key}</Code>
                                <Text type="supporting" weight="medium">
                                  {scope.name}
                                </Text>
                              </HStack>
                              <Text type="supporting" color="secondary">
                                {scope.description}
                              </Text>
                            </VStack>
                          </StackItem>
                        </HStack>
                      ))}
                    </VStack>
                  )}
                </VStack>
              </VStack>
            )}
          </VStack>
        </LayoutContent>
      }
      footer={
        <LayoutFooter hasDivider>
          <HStack gap={2} hAlign="end">
            <Button label="关闭" onClick={onClose} />
          </HStack>
        </LayoutFooter>
      }
    />
  );
}

function ScopeExamplesDialog({
  app,
  initialIdentity,
  sessionKey,
  isOpen,
  onOpenChange,
}: {
  app: InternalApp;
  initialIdentity: ScopeIdentity;
  sessionKey: number;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Drawer
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      side="end"
      label="请求与授权示例"
      purpose="info"
      width="min(760px, 92vw)"
    >
      <ScopeExamplesDrawerContent
        key={sessionKey}
        app={app}
        initialIdentity={initialIdentity}
        onClose={() => onOpenChange(false)}
      />
    </Drawer>
  );
}

const UNKNOWN_PROVIDER_ID = "unknown";

function providerRank(providerId: string, currentAppId: string): number {
  if (providerId === PLATFORM_SCOPE_PROVIDER_ID) return 0;
  if (providerId === currentAppId) return 1;
  if (providerId === UNKNOWN_PROVIDER_ID) return 3;
  return 2;
}

function matchesScopeQuery(scope: CatalogScope, query: string): boolean {
  if (!query) return true;
  return [scope.key, scope.name, scope.description, scope.providerName].some((field) =>
    field.toLowerCase().includes(query),
  );
}

type ScopeGroup<T> = {
  providerId: string;
  providerName: string;
  providerKind: ScopeProviderKind;
  items: T[];
};

function groupByProvider<T extends { providerId: string; providerName: string; providerKind: ScopeProviderKind }>(
  items: readonly T[],
  currentAppId: string,
): ScopeGroup<T>[] {
  const buckets = new Map<string, ScopeGroup<T>>();
  for (const item of items) {
    const existing = buckets.get(item.providerId);
    if (existing) {
      existing.items.push(item);
    } else {
      buckets.set(item.providerId, {
        providerId: item.providerId,
        providerName: item.providerName,
        providerKind: item.providerKind,
        items: [item],
      });
    }
  }
  return [...buckets.values()].sort((a, b) => {
    const rankDiff = providerRank(a.providerId, currentAppId) - providerRank(b.providerId, currentAppId);
    if (rankDiff !== 0) return rankDiff;
    return a.providerName.localeCompare(b.providerName, "zh");
  });
}

function buildProviderNavItems(
  catalog: readonly CatalogScope[],
  currentAppId: string,
  includeUnknown = false,
): SecondaryNavItem[] {
  const items: SecondaryNavItem[] = [
    { value: "all", label: "全部来源" },
    { value: PLATFORM_SCOPE_PROVIDER_ID, label: "平台" },
    { value: currentAppId, label: "本应用" },
  ];
  const otherProviders = new Map<string, string>();
  for (const scope of catalog) {
    if (scope.providerKind !== "app" || scope.providerId === currentAppId) {
      continue;
    }
    if (!otherProviders.has(scope.providerId)) {
      otherProviders.set(scope.providerId, scope.providerName);
    }
  }
  const sortedOthers = Array.from(otherProviders.entries()).sort((a, b) =>
    a[1].localeCompare(b[1], "zh"),
  );
  for (const [id, name] of sortedOthers) {
    items.push({ value: id, label: name });
  }
  if (includeUnknown) {
    items.push({ value: UNKNOWN_PROVIDER_ID, label: "未同步" });
  }
  return items;
}

function ScopeProviderHeading({
  providerId,
  providerName,
  providerKind,
  currentAppId,
  count,
}: {
  providerId: string;
  providerName: string;
  providerKind: ScopeProviderKind;
  currentAppId: string;
  count: number;
}) {
  return (
    <HStack gap={2} vAlign="center" wrap="wrap">
      {providerKind === "app" ? (
        <Avatar
          src={applicationIdenticon(providerId)}
          name={providerName}
          size={20}
          shape="rounded"
          tooltip={false}
        />
      ) : (
        <Icon icon={ShieldIcon} size="sm" color="secondary" />
      )}
      <Text type="supporting" weight="medium">
        {providerName}
      </Text>
      {providerId === currentAppId && <Badge label="本应用" variant="info" />}
      <Text type="supporting" color="secondary">
        {count} 项
      </Text>
    </HStack>
  );
}

type GrantedScopeItem = {
  key: string;
  scope?: CatalogScope;
  providerId: string;
  providerName: string;
  providerKind: ScopeProviderKind;
  userGranted: boolean;
  appGranted: boolean;
};

function GrantedScopeRow({
  item,
  onGrant,
  onRequestRevoke,
}: {
  item: GrantedScopeItem;
  onGrant: (identity: ScopeIdentity) => void;
  onRequestRevoke: (identity: ScopeIdentity) => void;
}) {
  const { scope } = item;
  const supportsUser = scope ? scope.supportedIdentities.includes("user") : item.userGranted;
  const supportsApp = scope ? scope.supportedIdentities.includes("app") : item.appGranted;
  const userLocked = Boolean(scope?.isRequiredForUser);

  return (
    <div role="listitem" style={{ padding: "var(--spacing-4) var(--spacing-5)" }}>
      <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
        <StackItem size="fill" style={{ minInlineSize: "min(100%, 260px)" }}>
          <VStack gap={1}>
            <HStack gap={2} vAlign="center" wrap="wrap">
              {scope?.name && <Text type="label">{scope.name}</Text>}
              <Code>{item.key}</Code>
              {item.userGranted && <Badge label="用户身份" variant="info" />}
              {item.appGranted && <Badge label="应用身份" variant="purple" />}
              {scope?.requireApproval && <Badge label="需审批" variant="warning" />}
              {userLocked && item.userGranted && <Badge label="默认开通" variant="neutral" />}
            </HStack>
            <Text type="supporting" color="secondary">
              {scope?.description ?? "该 scope 未出现在已同步目录中"}
            </Text>
          </VStack>
        </StackItem>
        <HStack gap={2} vAlign="center" wrap="wrap">
          {supportsUser && !item.userGranted && !userLocked && (
            <Button label="开通用户身份" size="sm" variant="secondary" onClick={() => onGrant("user")} />
          )}
          {supportsApp && !item.appGranted && (
            <Button label="开通应用身份" size="sm" variant="secondary" onClick={() => onGrant("app")} />
          )}
          {item.userGranted && !userLocked && (
            <Button label="取消用户身份" size="sm" variant="ghost" onClick={() => onRequestRevoke("user")} />
          )}
          {item.appGranted && (
            <Button label="取消应用身份" size="sm" variant="ghost" onClick={() => onRequestRevoke("app")} />
          )}
        </HStack>
      </HStack>
    </div>
  );
}

function PickerScopeRow({
  scope,
  identity,
  isGranted,
  otherIdentityGranted,
  isSelected,
  onSelectChange,
}: {
  scope: CatalogScope;
  identity: ScopeIdentity;
  isGranted: boolean;
  otherIdentityGranted: boolean;
  isSelected: boolean;
  onSelectChange: (checked: boolean) => void;
}) {
  const isLocked = identity === "user" && Boolean(scope.isRequiredForUser);
  const otherIdentity = scope.supportedIdentities.find((item) => item !== identity);
  const otherIdentityHint = otherIdentity
    ? otherIdentityGranted
      ? `${SCOPE_IDENTITY_LABELS[otherIdentity]}已开通`
      : `也可开通${SCOPE_IDENTITY_LABELS[otherIdentity]}`
    : null;

  return (
    <div role="listitem" style={{ padding: "var(--spacing-4) var(--spacing-5)" }}>
      <HStack gap={3} vAlign="start">
        <CheckboxInput
          label={`选择 ${scope.name}`}
          isLabelHidden
          size="sm"
          value={isGranted || isLocked || isSelected}
          isDisabled={isGranted || isLocked}
          disabledMessage={
            isLocked ? "系统基础权限默认开通，不可取消" : isGranted ? "当前身份已开通" : undefined
          }
          onChange={onSelectChange}
        />
        <StackItem size="fill" style={{ minInlineSize: 0 }}>
          <VStack gap={1}>
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Text type="label">{scope.name}</Text>
              <Code>{scope.key}</Code>
              {isGranted && <Badge label="已开通" variant="success" />}
              {scope.requireApproval && <Badge label="需审批" variant="warning" />}
              {otherIdentityHint && (
                <Text type="supporting" color="secondary">
                  {otherIdentityHint}
                </Text>
              )}
            </HStack>
            <Text type="supporting" color="secondary">
              {scope.description}
            </Text>
          </VStack>
        </StackItem>
      </HStack>
    </div>
  );
}

function ScopeProviderBrowser({
  ariaLabel,
  className,
  navItems,
  value,
  onChange,
  searchLabel,
  searchPlaceholder,
  query,
  onQueryChange,
  toolbarEnd,
  subToolbar,
  children,
}: {
  ariaLabel: string;
  className?: string;
  navItems: readonly SecondaryNavItem[];
  value: string;
  onChange: (nextProvider: string) => void;
  searchLabel: string;
  searchPlaceholder: string;
  query: string;
  onQueryChange: (value: string) => void;
  toolbarEnd?: ReactNode;
  subToolbar?: ReactNode;
  children: ReactNode;
}) {
  const navPrefix = useId();
  return (
    <SecondaryVerticalNav
      ariaLabel={ariaLabel}
      className={className}
      items={navItems}
      value={value}
      onChange={onChange}
      panelIdPrefix={navPrefix}
    >
      <VStack gap={4} style={{ minInlineSize: 0 }}>
        <HStack gap={3} vAlign="center" wrap="wrap">
          <StackItem size="fill" style={{ minInlineSize: "min(100%, 220px)" }}>
            <TextInput
              label={searchLabel}
              isLabelHidden
              type="search"
              value={query}
              onChange={onQueryChange}
              placeholder={searchPlaceholder}
              startIcon={<Icon icon="search" size="sm" />}
              hasClear
              width="100%"
            />
          </StackItem>
          {toolbarEnd}
        </HStack>

        <Card padding={0} style={{ minInlineSize: 0 }}>
          {subToolbar && (
            <>
              <div
                style={{
                  padding: "var(--spacing-3) var(--spacing-5)",
                  background: "var(--color-background-surface)",
                }}
              >
                {subToolbar}
              </div>
              <Divider />
            </>
          )}

          {children}
        </Card>
      </VStack>
    </SecondaryVerticalNav>
  );
}

function ScopeProviderGroupList<T>({
  ariaLabel,
  currentAppId,
  showGroupHeaders,
  groups,
  getItemKey,
  renderItem,
}: {
  ariaLabel: string;
  currentAppId: string;
  showGroupHeaders: boolean;
  groups: readonly ScopeGroup<T>[];
  getItemKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
}) {
  return (
    <div role="list" aria-label={ariaLabel}>
      {groups.map((group, groupIndex) => (
        <Fragment key={group.providerId}>
          {groupIndex > 0 && <Divider />}
          {showGroupHeaders && (
            <>
              <div
                style={{
                  padding: "var(--spacing-3) var(--spacing-5)",
                  background: "var(--color-background-surface)",
                }}
              >
                <ScopeProviderHeading
                  providerId={group.providerId}
                  providerName={group.providerName}
                  providerKind={group.providerKind}
                  currentAppId={currentAppId}
                  count={group.items.length}
                />
              </div>
              <Divider />
            </>
          )}
          {group.items.map((item, itemIndex) => (
            <Fragment key={getItemKey(item)}>
              {itemIndex > 0 && <Divider />}
              {renderItem(item)}
            </Fragment>
          ))}
        </Fragment>
      ))}
    </div>
  );
}

function GrantScopesDrawerContent({
  app,
  catalog,
  initialIdentity,
  initialProviderId,
  onClose,
  onGrant,
}: {
  app: InternalApp;
  catalog: readonly CatalogScope[];
  initialIdentity: ScopeIdentity;
  initialProviderId?: string;
  onClose: () => void;
  onGrant: (identity: ScopeIdentity, keys: string[]) => void;
}) {
  const [identity, setIdentity] = useState<ScopeIdentity>(initialIdentity);
  const [providerId, setProviderId] = useState(
    initialProviderId &&
      initialProviderId !== "all" &&
      initialProviderId !== UNKNOWN_PROVIDER_ID
      ? initialProviderId
      : app.id,
  );
  const [query, setQuery] = useState("");
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);

  const grantedSet = useMemo(() => new Set(app.permissions[identity]), [app.permissions, identity]);
  const normalizedQuery = query.trim().toLowerCase();
  const currentAppPublishes = catalog.some((scope) => scope.providerId === app.id);

  const navItems = useMemo(
    () => buildProviderNavItems(catalog, app.id, false),
    [catalog, app.id],
  );

  const effectiveProvider = navItems.some((item) => item.value === providerId) ? providerId : "all";

  const visibleScopes = useMemo(
    () =>
      catalog.filter((scope) => {
        if (!scope.supportedIdentities.includes(identity)) return false;
        if (effectiveProvider !== "all" && scope.providerId !== effectiveProvider) return false;
        return matchesScopeQuery(scope, normalizedQuery);
      }),
    [catalog, identity, effectiveProvider, normalizedQuery],
  );

  const groupedScopes = useMemo(() => {
    const ordered = [...visibleScopes].sort((a, b) => {
      const rankDiff = providerRank(a.providerId, app.id) - providerRank(b.providerId, app.id);
      if (rankDiff !== 0) return rankDiff;
      return a.providerName.localeCompare(b.providerName, "zh");
    });
    return groupByProvider(ordered, app.id);
  }, [visibleScopes, app.id]);

  const selectableKeys = useMemo(
    () =>
      visibleScopes
        .filter((scope) => !grantedSet.has(scope.key) && !(identity === "user" && scope.isRequiredForUser))
        .map((scope) => scope.key),
    [visibleScopes, grantedSet, identity],
  );
  const selectedSet = useMemo(() => new Set(selectedKeys), [selectedKeys]);
  const selectedVisibleCount = selectableKeys.filter((key) => selectedSet.has(key)).length;
  const allSelectableChecked = selectableKeys.length > 0 && selectedVisibleCount === selectableKeys.length;
  const someSelectableChecked = selectedVisibleCount > 0 && selectedVisibleCount < selectableKeys.length;

  function handleIdentityChange(nextIdentity: ScopeIdentity) {
    if (nextIdentity === identity) return;
    setIdentity(nextIdentity);
    setSelectedKeys([]);
    setQuery("");
  }

  function handleProviderChange(nextProvider: string) {
    setProviderId(nextProvider);
    setQuery("");
  }

  function toggleSelectAll(checked: boolean) {
    setSelectedKeys((prev) => {
      if (checked) return Array.from(new Set([...prev, ...selectableKeys]));
      const visible = new Set(selectableKeys);
      return prev.filter((key) => !visible.has(key));
    });
  }

  function toggleSelectOne(key: string, checked: boolean) {
    setSelectedKeys((prev) => {
      if (checked) return prev.includes(key) ? prev : [...prev, key];
      return prev.filter((item) => item !== key);
    });
  }

  function handleConfirm() {
    if (selectedKeys.length === 0) return;
    onGrant(identity, selectedKeys);
    onClose();
  }

  return (
    <Layout
      header={<DrawerHeader title="开通权限" hasDivider onOpenChange={(open) => !open && onClose()} />}
      content={
        <LayoutContent>
          <VStack gap={4}>
            <SegmentedControl
              label="选择开通身份"
              value={identity}
              onChange={(value) => handleIdentityChange(value as ScopeIdentity)}
              size="sm"
            >
              <SegmentedControlItem value="user" label={SCOPE_IDENTITY_LABELS.user} />
              <SegmentedControlItem value="app" label={SCOPE_IDENTITY_LABELS.app} />
            </SegmentedControl>

            <ScopeProviderBrowser
              ariaLabel="权限来源"
              className="internal-app-scope-picker"
              navItems={navItems}
              value={effectiveProvider}
              onChange={handleProviderChange}
              searchLabel="搜索权限"
              searchPlaceholder="搜索权限名称、标识或说明"
              query={query}
              onQueryChange={setQuery}
              subToolbar={
                visibleScopes.length > 0 ? (
                  <HStack gap={3} vAlign="center">
                    <CheckboxInput
                      label="全选未开通"
                      size="sm"
                      value={
                        allSelectableChecked
                          ? true
                          : someSelectableChecked
                            ? "indeterminate"
                            : false
                      }
                      isDisabled={selectableKeys.length === 0}
                      onChange={toggleSelectAll}
                    />
                    {selectedKeys.length > 0 && (
                      <Text type="supporting" color="secondary">
                        已选 {selectedKeys.length} 项
                      </Text>
                    )}
                  </HStack>
                ) : undefined
              }
            >
              {visibleScopes.length === 0 ? (
                <div style={{ padding: "var(--spacing-6)" }}>
                  {normalizedQuery ? (
                    <EmptyState
                      title="没有匹配的权限"
                      description="尝试调整搜索关键词或切换来源"
                      icon={<Icon icon={ShieldIcon} size="lg" />}
                      actions={<Button label="清空搜索" onClick={() => setQuery("")} />}
                    />
                  ) : effectiveProvider === app.id && !currentAppPublishes ? (
                    <EmptyState
                      title="本应用尚未同步 scope"
                      description="可改选平台或其他子应用，为当前应用开通它们发布的权限"
                      icon={<Icon icon={ShieldIcon} size="lg" />}
                    />
                  ) : (
                    <EmptyState
                      title={`该来源没有${SCOPE_IDENTITY_LABELS[identity]}权限`}
                      description="切换身份或来源后继续选择"
                      icon={<Icon icon={ShieldIcon} size="lg" />}
                    />
                  )}
                </div>
              ) : (
                <ScopeProviderGroupList
                  ariaLabel="可开通权限"
                  currentAppId={app.id}
                  showGroupHeaders={effectiveProvider === "all"}
                  groups={groupedScopes}
                  getItemKey={(scope) => scope.key}
                  renderItem={(scope) => (
                    <PickerScopeRow
                      scope={scope}
                      identity={identity}
                      isGranted={grantedSet.has(scope.key)}
                      otherIdentityGranted={scope.supportedIdentities.some(
                        (item) => item !== identity && app.permissions[item].includes(scope.key),
                      )}
                      isSelected={selectedSet.has(scope.key)}
                      onSelectChange={(checked) => toggleSelectOne(scope.key, checked)}
                    />
                  )}
                />
              )}
            </ScopeProviderBrowser>
          </VStack>
        </LayoutContent>
      }
      footer={
        <LayoutFooter hasDivider>
          <HStack gap={2} hAlign="end">
            <Button label="取消" onClick={onClose} />
            <Button
              label={selectedKeys.length > 0 ? `确认开通（${selectedKeys.length}）` : "确认开通"}
              variant="primary"
              isDisabled={selectedKeys.length === 0}
              onClick={handleConfirm}
            />
          </HStack>
        </LayoutFooter>
      }
    />
  );
}

function GrantScopesDialog({
  app,
  catalog,
  initialIdentity,
  initialProviderId,
  sessionKey,
  isOpen,
  onOpenChange,
  onGrant,
}: {
  app: InternalApp;
  catalog: readonly CatalogScope[];
  initialIdentity: ScopeIdentity;
  initialProviderId?: string;
  sessionKey: number;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onGrant: (identity: ScopeIdentity, keys: string[]) => void;
}) {
  return (
    <Drawer
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      side="end"
      label="开通权限"
      purpose="form"
      width="min(1040px, 92vw)"
    >
      <GrantScopesDrawerContent
        key={sessionKey}
        app={app}
        catalog={catalog}
        initialIdentity={initialIdentity}
        initialProviderId={initialProviderId}
        onClose={() => onOpenChange(false)}
        onGrant={onGrant}
      />
    </Drawer>
  );
}

export function InternalAppScopesTab({
  app,
  identityFilter,
  onIdentityFilterChange,
  provider,
  onProviderChange,
}: {
  app: InternalApp;
  identityFilter: ScopeIdentityFilter;
  onIdentityFilterChange: (identity: ScopeIdentityFilter) => void;
  provider: string;
  onProviderChange: (nextProvider: string) => void;
}) {
  const toast = useAppToast();
  const { apps, grantScopes, revokeScopes } = useInternalAppsStore();
  const catalog = useMemo(() => buildScopeCatalog(apps), [apps]);
  const catalogByKey = useMemo(() => new Map(catalog.map((scope) => [scope.key, scope])), [catalog]);

  const [query, setQuery] = useState("");
  const [grantOpen, setGrantOpen] = useState(false);
  const [grantSession, setGrantSession] = useState(0);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [importExportOpen, setImportExportOpen] = useState(false);
  const [examplesOpen, setExamplesOpen] = useState(false);
  const [examplesSession, setExamplesSession] = useState(0);
  const [revoking, setRevoking] = useState<{ key: string; identity: ScopeIdentity } | null>(null);

  function openGrantDrawer() {
    setGrantSession((count) => count + 1);
    setGrantOpen(true);
  }

  function openExamplesDrawer() {
    setExamplesSession((count) => count + 1);
    setExamplesOpen(true);
  }

  const normalizedQuery = query.trim().toLowerCase();
  const dialogIdentity: ScopeIdentity = identityFilter === "app" ? "app" : "user";

  const hasUnknownProvider = useMemo(
    () =>
      [...app.permissions.user, ...app.permissions.app].some((key) => !catalogByKey.has(key)),
    [app.permissions, catalogByKey],
  );

  const navItems = useMemo(
    () => buildProviderNavItems(catalog, app.id, hasUnknownProvider),
    [catalog, app.id, hasUnknownProvider],
  );

  const effectiveProvider = navItems.some((item) => item.value === provider) ? provider : "all";

  const providerName =
    effectiveProvider === app.id
      ? app.name
      : (navItems.find((item) => item.value === effectiveProvider)?.label ?? "权限");
  const panelTitle = effectiveProvider === "all" ? "全部来源" : providerName;

  const { grantedItems, providerAllGrantedCount, providerIdentityGrantedCount } = useMemo(() => {
    const userSet = new Set(app.permissions.user);
    const appSet = new Set(app.permissions.app);
    const keys = new Set([...app.permissions.user, ...app.permissions.app]);
    const items: GrantedScopeItem[] = [];
    let allCount = 0;
    let identityCount = 0;

    for (const key of keys) {
      const userGranted = userSet.has(key);
      const appGranted = appSet.has(key);
      const scope = catalogByKey.get(key);
      const itemProviderId = scope?.providerId ?? UNKNOWN_PROVIDER_ID;

      if (effectiveProvider !== "all" && itemProviderId !== effectiveProvider) continue;
      allCount += 1;

      if (identityFilter === "user" && !userGranted) continue;
      if (identityFilter === "app" && !appGranted) continue;
      identityCount += 1;

      if (normalizedQuery) {
        const haystack = [key, scope?.name, scope?.description, scope?.providerName]
          .filter((field): field is string => Boolean(field))
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(normalizedQuery)) continue;
      }

      items.push({
        key,
        scope,
        providerId: itemProviderId,
        providerName: scope?.providerName ?? "未同步",
        providerKind: scope?.providerKind ?? "platform",
        userGranted,
        appGranted,
      });
    }

    const catalogOrder = new Map(catalog.map((scope, index) => [scope.key, index]));
    items.sort((a, b) => (catalogOrder.get(a.key) ?? 9999) - (catalogOrder.get(b.key) ?? 9999));

    return {
      grantedItems: items,
      providerAllGrantedCount: allCount,
      providerIdentityGrantedCount: identityCount,
    };
  }, [app.permissions, effectiveProvider, identityFilter, catalog, catalogByKey, normalizedQuery]);

  const grantedGroups = useMemo(
    () => groupByProvider(grantedItems, app.id),
    [grantedItems, app.id],
  );

  function handleProviderChange(nextProvider: string) {
    onProviderChange(nextProvider);
    setQuery("");
  }

  function handleGrant(identity: ScopeIdentity, keys: string[]) {
    if (keys.length === 0) return;
    grantScopes(app.id, identity, keys);
    toast({
      body:
        keys.length === 1
          ? `已开通${SCOPE_IDENTITY_LABELS[identity]}权限「${keys[0]}」`
          : `已开通 ${keys.length} 项${SCOPE_IDENTITY_LABELS[identity]}权限`,
      uniqueID: "internal-app-scope-grant",
    });
  }

  function handleConfirmRevoke() {
    if (!revoking) return;
    revokeScopes(app.id, revoking.identity, [revoking.key]);
    toast({
      body: `已取消${SCOPE_IDENTITY_LABELS[revoking.identity]}权限「${revoking.key}」`,
      uniqueID: "internal-app-scope-revoke",
    });
    setRevoking(null);
  }

  return (
    <VStack gap={4}>
      <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
        <StackItem size="fill" style={{ minInlineSize: "min(100%, 280px)" }}>
          <VStack gap={1}>
            <Heading level={3} accessibilityLevel={2}>
              已开通权限
            </Heading>
            <Text type="supporting" color="secondary">
              权限目录由平台和各子应用同步，这里管理当前应用已开通的 scope
            </Text>
          </VStack>
        </StackItem>
        <HStack gap={2} vAlign="center" wrap="wrap">
          <Button label="开通权限" variant="primary" size="sm" onClick={openGrantDrawer} />
          <Button label="能力模板" variant="secondary" size="sm" onClick={() => setTemplatesOpen(true)} />
          <Button
            label="导入 / 导出"
            variant="secondary"
            size="sm"
            onClick={() => setImportExportOpen(true)}
          />
          <Button label="请求示例" variant="ghost" size="sm" onClick={openExamplesDrawer} />
        </HStack>
      </HStack>

      <ScopeProviderBrowser
        ariaLabel="已开通权限来源"
        navItems={navItems}
        value={effectiveProvider}
        onChange={handleProviderChange}
        searchLabel="搜索已开通权限"
        searchPlaceholder="搜索权限名称、标识或来源"
        query={query}
        onQueryChange={setQuery}
        toolbarEnd={
          <Selector
            label="筛选身份"
            isLabelHidden
            value={identityFilter}
            onChange={(value) => onIdentityFilterChange(value as ScopeIdentityFilter)}
            width={148}
            options={[
              { value: "all", label: "全部身份" },
              { value: "user", label: "用户身份" },
              { value: "app", label: "应用身份" },
            ]}
          />
        }
      >
        {grantedItems.length === 0 ? (
          <div style={{ padding: "var(--spacing-6)" }}>
            {providerAllGrantedCount === 0 ? (
              <EmptyState
                title={
                  effectiveProvider === "all"
                    ? "尚未开通权限"
                    : `尚未开通来自「${providerName}」的权限`
                }
                description="可开通本应用、其他子应用或平台同步的 scope"
                icon={<Icon icon={ShieldIcon} size="lg" />}
                actions={
                  <HStack gap={2}>
                    <Button label="开通权限" variant="primary" onClick={openGrantDrawer} />
                    {effectiveProvider === "all" && (
                      <Button label="能力模板" onClick={() => setTemplatesOpen(true)} />
                    )}
                  </HStack>
                }
              />
            ) : providerIdentityGrantedCount === 0 ? (
              <EmptyState
                title={
                  identityFilter === "app" ? "尚未开通应用身份权限" : "尚未开通用户身份权限"
                }
                description="可为当前来源开通对应身份权限，或切换查看全部身份"
                icon={<Icon icon={ShieldIcon} size="lg" />}
                actions={
                  <HStack gap={2}>
                    <Button label="开通权限" variant="primary" onClick={openGrantDrawer} />
                    <Button label="查看全部身份" onClick={() => onIdentityFilterChange("all")} />
                  </HStack>
                }
              />
            ) : (
              <EmptyState
                title="没有匹配的权限"
                description="尝试调整搜索关键词或身份筛选"
                icon={<Icon icon={ShieldIcon} size="lg" />}
                actions={
                  <Button
                    label="清空筛选"
                    onClick={() => {
                      setQuery("");
                      onIdentityFilterChange("all");
                    }}
                  />
                }
              />
            )}
          </div>
        ) : (
          <ScopeProviderGroupList
            ariaLabel={effectiveProvider === "all" ? "已开通权限" : `${panelTitle} 已开通权限`}
            currentAppId={app.id}
            showGroupHeaders={effectiveProvider === "all"}
            groups={grantedGroups}
            getItemKey={(item) => item.key}
            renderItem={(item) => (
              <GrantedScopeRow
                item={item}
                onGrant={(identity) => handleGrant(identity, [item.key])}
                onRequestRevoke={(identity) => setRevoking({ key: item.key, identity })}
              />
            )}
          />
        )}
      </ScopeProviderBrowser>

      <GrantScopesDialog
        app={app}
        catalog={catalog}
        initialIdentity={dialogIdentity}
        initialProviderId={effectiveProvider}
        sessionKey={grantSession}
        isOpen={grantOpen}
        onOpenChange={setGrantOpen}
        onGrant={handleGrant}
      />

      {templatesOpen && (
        <ScopeTemplatesDialog app={app} isOpen={templatesOpen} onOpenChange={setTemplatesOpen} />
      )}

      {importExportOpen && (
        <ImportExportScopesDialog
          app={app}
          activeIdentity={dialogIdentity}
          isOpen={importExportOpen}
          onOpenChange={setImportExportOpen}
        />
      )}

      <ScopeExamplesDialog
        app={app}
        initialIdentity={dialogIdentity}
        sessionKey={examplesSession}
        isOpen={examplesOpen}
        onOpenChange={setExamplesOpen}
      />

      <AlertDialog
        isOpen={revoking !== null}
        onOpenChange={(open) => {
          if (!open) setRevoking(null);
        }}
        title={
          revoking
            ? `取消开通「${revoking.key}」的${SCOPE_IDENTITY_LABELS[revoking.identity]}？`
            : "取消开通？"
        }
        description={
          revoking?.identity === "app"
            ? "取消后，新签发的应用身份令牌将不再包含该权限"
            : "取消后，新签发的用户身份令牌将不再包含该权限"
        }
        actionLabel="取消开通"
        cancelLabel="保留"
        onAction={handleConfirmRevoke}
      />
    </VStack>
  );
}

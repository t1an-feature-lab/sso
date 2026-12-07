"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { edgeCompSlot, Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout";
import { Selector, SelectorOption, type SelectorOptionData } from "@astryxdesign/core/Selector";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { Switch } from "@astryxdesign/core/Switch";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Tooltip } from "@astryxdesign/core/Tooltip";
import { applicationIdenticon } from "@/common/application-identicon";
import type { InternalApp, ScopeIdentityFilter } from "@/common/internal-apps-mock";
import type { PublicUser } from "@/common/types";
import { useAppToast } from "@/components/app-toast";
import { BookIcon } from "@/components/internal-apps/icons";
import {
  CICD_SECTIONS,
  InternalAppCiCdTab,
  type CiCdSection,
} from "@/components/internal-apps/internal-app-cicd-tab";
import { InternalAppConfigTab } from "@/components/internal-apps/internal-app-config-tab";
import { InternalAppDetailSkeleton } from "@/components/internal-apps/internal-app-detail-skeleton";
import {
  InternalAppIntegrationsTab,
  type IntegrationSection,
} from "@/components/internal-apps/internal-app-integrations-tab";
import { InternalAppScopesTab } from "@/components/internal-apps/internal-app-scopes-tab";
import {
  InternalAppSessionsTab,
  type SessionKind,
} from "@/components/internal-apps/internal-app-sessions-tab";
import { TopBarAccountMenu } from "@/components/internal-apps/top-bar-account-menu";
import { useInternalAppsStore } from "@/components/internal-apps/use-internal-apps-store";
import "@/components/internal-apps/internal-apps.css";

const PRIMARY_TABS = ["config", "scopes", "cicd", "integrations", "sessions"] as const;
type PrimaryTab = (typeof PRIMARY_TABS)[number];

const dateFormatter = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "Asia/Shanghai",
});

export function InternalAppDetail({ appId, user }: { appId: string; user: PublicUser }) {
  const toast = useAppToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { apps, hydrated, getAppById, updateAppMeta } = useInternalAppsStore();
  const panelId = useId();
  const topBarRef = useRef<HTMLDivElement>(null);

  const app = getAppById(appId);

  useLayoutEffect(() => {
    const header = topBarRef.current;
    if (!header) return;
    const host = header.closest("main");
    if (!(host instanceof HTMLElement)) return;

    const syncHeight = () => {
      const height = Math.ceil(header.getBoundingClientRect().height);
      host.style.setProperty("--internal-app-topbar-height", `${height}px`);
    };

    syncHeight();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(syncHeight);
    observer.observe(header);
    return () => observer.disconnect();
  }, [hydrated, app?.id]);

  const rawTab = searchParams.get("tab");
  const tab: PrimaryTab = PRIMARY_TABS.includes(rawTab as PrimaryTab)
    ? (rawTab as PrimaryTab)
    : "config";
  const rawSection = searchParams.get("section");
  const cicdSection: CiCdSection =
    rawSection && CICD_SECTIONS.includes(rawSection as CiCdSection)
      ? (rawSection as CiCdSection)
      : "settings";
  const rawIdentity = searchParams.get("identity");
  const scopeIdentity: ScopeIdentityFilter =
    rawIdentity === "user" || rawIdentity === "app" ? rawIdentity : "all";
  const rawProvider = searchParams.get("provider");
  const scopeProvider = rawProvider?.trim() || "all";
  const rawSessionKind = searchParams.get("kind");
  const sessionKind: SessionKind = rawSessionKind === "tokens" ? "tokens" : "users";
  const rawSub = searchParams.get("sub");
  const integrationSection: IntegrationSection = rawSub === "github" ? "github" : "runtime";

  const appOptions = useMemo<SelectorOptionData[]>(
    () =>
      apps.map((item) => ({
        value: item.id,
        label: item.name,
        description: item.status === "disabled" ? `${item.appKey} · 已停用` : item.appKey,
        icon: (
          <Avatar
            src={applicationIdenticon(item.id)}
            name={item.name}
            size={20}
            shape="rounded"
            tooltip={false}
          />
        ),
      })),
    [apps],
  );

  function handleSwitchApp(nextAppId: string) {
    if (!nextAppId || nextAppId === appId) return;
    const params = new URLSearchParams();
    if (tab !== "config") {
      params.set("tab", tab);
    }
    if (tab === "scopes") {
      if (scopeIdentity !== "all") params.set("identity", scopeIdentity);
      if (scopeProvider !== "all") {
        params.set("provider", scopeProvider === appId ? nextAppId : scopeProvider);
      }
    }
    if (tab === "cicd" && cicdSection !== "settings") {
      params.set("section", cicdSection);
    }
    if (tab === "integrations" && integrationSection !== "runtime") {
      params.set("sub", integrationSection);
    }
    if (tab === "sessions" && sessionKind !== "users") {
      params.set("kind", sessionKind);
    }
    const query = params.toString();
    router.push(
      query ? `/admin/internal-apps/${nextAppId}?${query}` : `/admin/internal-apps/${nextAppId}`,
    );
  }

  const topBar = (
    <LayoutHeader
      ref={topBarRef}
      hasDivider
      role="banner"
      label="应用顶部导航"
      padding={3}
      style={{
        position: "sticky",
        top: 0,
        zIndex: 20,
        background: "var(--color-background-body)",
      }}
    >
      <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
        <HStack gap={2} vAlign="center" style={{ minInlineSize: 0 }}>
          <StackItem xstyle={edgeCompSlot.inset("var(--spacing-2)")} style={{ marginInlineEnd: 0 }}>
            <IconButton
              label="返回内部子应用"
              tooltip="返回内部子应用"
              icon={<Icon icon="chevronLeft" size="sm" />}
              variant="ghost"
              size="sm"
              href="/admin/internal-apps"
            />
          </StackItem>
          <Divider
            orientation="vertical"
            aria-hidden
            style={{ height: "var(--spacing-4)", flexShrink: 0 }}
          />
          <Selector
            label="切换内部子应用"
            isLabelHidden
            variant="ghost"
            size="sm"
            placement="below"
            hasSearch
            searchPlaceholder="搜索子应用"
            emptySearchText="未找到匹配的子应用"
            emptyText="暂无内部子应用"
            placeholder="选择内部子应用"
            value={app?.id}
            options={appOptions}
            onChange={handleSwitchApp}
            renderValue={(option) => (
              <SelectorOption icon={option.icon} label={option.label} layout="inline" />
            )}
            renderOption={(option) => (
              <SelectorOption
                icon={option.icon}
                label={option.label}
                description={option.description}
              />
            )}
          />
        </HStack>

        <HStack gap={2} vAlign="center">
          <IconButton
            label="接入文档"
            tooltip="接入文档"
            icon={<Icon icon={BookIcon} size="sm" />}
            variant="ghost"
            size="sm"
            href="/docs/internal-apps"
            target="_blank"
          />
          <TopBarAccountMenu user={user} />
        </HStack>
      </HStack>
    </LayoutHeader>
  );

  if (!hydrated) {
    return (
      <InternalAppDetailSkeleton
        header={topBar}
        tab={tab}
        cicdSection={cicdSection}
        scopeProvider={scopeProvider}
        integrationSection={integrationSection}
        sessionKind={sessionKind}
      />
    );
  }

  if (!app) {
    return (
      <VStack as="main" minHeight="100dvh">
        <Layout
          height="auto"
          contentWidth={1200}
          header={topBar}
          content={
            <LayoutContent isScrollable={false}>
              <Card padding={6}>
                <EmptyState
                  title="未找到该内部子应用"
                  description="该子应用可能已被删除或示例数据尚未恢复"
                  icon={<Icon icon="wrench" size="lg" />}
                  actions={
                    <Button label="返回内部子应用" variant="primary" href="/admin/internal-apps" />
                  }
                />
              </Card>
            </LayoutContent>
          }
        />
      </VStack>
    );
  }

  function setTab(nextTab: string) {
    if (!PRIMARY_TABS.includes(nextTab as PrimaryTab) || nextTab === tab) return;
    const url = new URL(window.location.href);
    url.searchParams.set("tab", nextTab);
    if (nextTab !== "scopes") {
      url.searchParams.delete("identity");
      url.searchParams.delete("provider");
    }
    if (nextTab !== "cicd") {
      url.searchParams.delete("section");
    }
    if (nextTab !== "integrations") {
      url.searchParams.delete("sub");
    }
    if (nextTab !== "sessions") {
      url.searchParams.delete("kind");
    }
    window.history.pushState(null, "", url);
  }

  function setIntegrationSection(nextSection: IntegrationSection) {
    if (nextSection === integrationSection) return;
    const url = new URL(window.location.href);
    url.searchParams.set("tab", "integrations");
    if (nextSection === "runtime") {
      url.searchParams.delete("sub");
    } else {
      url.searchParams.set("sub", nextSection);
    }
    window.history.pushState(null, "", url);
  }

  function openGitHubIntegrations() {
    const url = new URL(window.location.href);
    url.searchParams.set("tab", "integrations");
    url.searchParams.set("sub", "github");
    url.searchParams.delete("section");
    url.searchParams.delete("identity");
    url.searchParams.delete("provider");
    url.searchParams.delete("kind");
    window.history.pushState(null, "", url);
  }

  function setCiCdSection(nextSection: CiCdSection) {
    if (nextSection === cicdSection) return;
    const url = new URL(window.location.href);
    url.searchParams.set("tab", "cicd");
    if (nextSection === "settings") {
      url.searchParams.delete("section");
    } else {
      url.searchParams.set("section", nextSection);
    }
    window.history.pushState(null, "", url);
  }

  function setScopeIdentity(nextIdentity: ScopeIdentityFilter) {
    if (nextIdentity === scopeIdentity) return;
    const url = new URL(window.location.href);
    url.searchParams.set("tab", "scopes");
    if (nextIdentity === "all") {
      url.searchParams.delete("identity");
    } else {
      url.searchParams.set("identity", nextIdentity);
    }
    window.history.pushState(null, "", url);
  }

  function setScopeProvider(nextProvider: string) {
    if (nextProvider === scopeProvider) return;
    const url = new URL(window.location.href);
    url.searchParams.set("tab", "scopes");
    if (nextProvider === "all") {
      url.searchParams.delete("provider");
    } else {
      url.searchParams.set("provider", nextProvider);
    }
    window.history.pushState(null, "", url);
  }

  function setSessionKind(nextKind: SessionKind) {
    if (nextKind === sessionKind) return;
    const url = new URL(window.location.href);
    url.searchParams.set("tab", "sessions");
    if (nextKind === "users") {
      url.searchParams.delete("kind");
    } else {
      url.searchParams.set("kind", nextKind);
    }
    window.history.pushState(null, "", url);
  }

  async function copyText(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast({ body: `${label}已复制`, uniqueID: "internal-app-detail-copy" });
    } catch {
      toast({ body: "复制失败，请手动复制", type: "error", uniqueID: "internal-app-detail-copy" });
    }
  }

  return (
    <VStack as="main" minHeight="100dvh">
      <Layout
        height="auto"
        contentWidth={1200}
        header={topBar}
        content={
          <LayoutContent isScrollable={false}>
            <VStack as="section" gap={6}>
              <InternalAppHeader
                key={app.id}
                app={app}
                onUpdateMeta={(patch) => updateAppMeta(app.id, patch)}
                onCopy={copyText}
              />

              <VStack gap={4}>
                <TabList
                  value={tab}
                  onChange={setTab}
                  aria-label="内部子应用管理"
                  role="tablist"
                  hasDivider
                  isFullBleed
                >
                  <Tab value="config" label="基本配置" panelId={`${panelId}-config`} />
                  <Tab value="scopes" label="权限管理" panelId={`${panelId}-scopes`} />
                  <Tab value="cicd" label="CI/CD" panelId={`${panelId}-cicd`} />
                  <Tab value="integrations" label="凭证与接入" panelId={`${panelId}-integrations`} />
                  <Tab value="sessions" label="会话与令牌" panelId={`${panelId}-sessions`} />
                </TabList>

                <div
                  id={`${panelId}-config`}
                  role="tabpanel"
                  aria-label="基本配置"
                  hidden={tab !== "config"}
                  tabIndex={0}
                >
                  <InternalAppConfigTab key={app.id} app={app} />
                </div>

                <div
                  id={`${panelId}-scopes`}
                  role="tabpanel"
                  aria-label="权限管理"
                  hidden={tab !== "scopes"}
                  tabIndex={0}
                >
                  <InternalAppScopesTab
                    key={app.id}
                    app={app}
                    identityFilter={scopeIdentity}
                    onIdentityFilterChange={setScopeIdentity}
                    provider={tab === "scopes" ? scopeProvider : "all"}
                    onProviderChange={setScopeProvider}
                  />
                </div>

                <div
                  id={`${panelId}-cicd`}
                  role="tabpanel"
                  aria-label="CI/CD"
                  hidden={tab !== "cicd"}
                  tabIndex={0}
                >
                  <InternalAppCiCdTab
                    key={app.id}
                    app={app}
                    section={tab === "cicd" ? cicdSection : "settings"}
                    onSectionChange={setCiCdSection}
                    onGoToIntegrations={openGitHubIntegrations}
                  />
                </div>

                <div
                  id={`${panelId}-integrations`}
                  role="tabpanel"
                  aria-label="凭证与接入"
                  hidden={tab !== "integrations"}
                  tabIndex={0}
                >
                  <InternalAppIntegrationsTab
                    key={app.id}
                    app={app}
                    section={tab === "integrations" ? integrationSection : "runtime"}
                    onSectionChange={setIntegrationSection}
                  />
                </div>

                <div
                  id={`${panelId}-sessions`}
                  role="tabpanel"
                  aria-label="会话与令牌"
                  hidden={tab !== "sessions"}
                  tabIndex={0}
                >
                  <InternalAppSessionsTab
                    key={app.id}
                    app={app}
                    kind={tab === "sessions" ? sessionKind : "users"}
                    onKindChange={setSessionKind}
                  />
                </div>
              </VStack>
            </VStack>
          </LayoutContent>
        }
      />
    </VStack>
  );
}

function InternalAppHeader({
  app,
  onUpdateMeta,
  onCopy,
}: {
  app: InternalApp;
  onUpdateMeta: (patch: Partial<Pick<InternalApp, "name" | "description" | "status">>) => void;
  onCopy: (value: string, label: string) => void;
}) {
  const toast = useAppToast();
  const [editingField, setEditingField] = useState<"name" | "description" | null>(null);
  const [nameDraft, setNameDraft] = useState(app.name);
  const [nameError, setNameError] = useState("");
  const [descriptionDraft, setDescriptionDraft] = useState(app.description);
  const skipBlurCommitRef = useRef(false);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const descriptionInputRef = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const target =
      editingField === "name"
        ? nameInputRef.current
        : editingField === "description"
          ? descriptionInputRef.current
          : null;
    if (!target) return;
    target.focus({ preventScroll: true });
    const end = target.value.length;
    target.setSelectionRange(end, end);
  }, [editingField]);

  useLayoutEffect(() => {
    if (editingField !== "description") return;
    const textarea = descriptionInputRef.current;
    if (!textarea) return;
    if (typeof CSS !== "undefined" && CSS.supports("field-sizing", "content")) {
      return;
    }
    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [editingField, descriptionDraft]);

  function startNameEdit() {
    skipBlurCommitRef.current = false;
    setNameDraft(app.name);
    setNameError("");
    setEditingField("name");
  }

  function startDescriptionEdit() {
    skipBlurCommitRef.current = false;
    setDescriptionDraft(app.description);
    setEditingField("description");
  }

  function commitName(revertOnEmpty: boolean) {
    const trimmed = nameDraft.trim();
    if (!trimmed) {
      if (revertOnEmpty) {
        setEditingField(null);
        setNameError("");
        toast({
          body: "应用名称不能为空，已恢复原名称",
          type: "error",
          uniqueID: "internal-app-meta-save",
        });
      } else {
        setNameError("请输入子应用名称");
      }
      return;
    }

    setEditingField(null);
    setNameError("");
    if (trimmed === app.name) return;

    onUpdateMeta({ name: trimmed });
    toast({ body: "应用名称已更新", uniqueID: "internal-app-meta-save" });
  }

  function commitDescription() {
    const trimmed = descriptionDraft.trim();
    setEditingField(null);
    if (trimmed === app.description) return;

    onUpdateMeta({ description: trimmed });
    toast({ body: "应用简介已更新", uniqueID: "internal-app-meta-save" });
  }

  function handleNameKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      skipBlurCommitRef.current = true;
      setEditingField(null);
      setNameError("");
    }
  }

  function handleDescriptionKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      skipBlurCommitRef.current = true;
      setEditingField(null);
      return;
    }

    if (event.key === "Enter" && !event.shiftKey) {
      if (event.nativeEvent.isComposing || event.keyCode === 229) {
        return;
      }
      event.preventDefault();
      commitDescription();
    }
  }

  function handleToggleStatus(checked: boolean) {
    onUpdateMeta({ status: checked ? "active" : "disabled" });
    toast({
      body: checked ? "子应用已启用" : "子应用已停用，网关将拒绝新请求",
      uniqueID: "internal-app-status",
    });
  }

  return (
    <VStack as="header" gap={4}>
      <VStack gap={2}>
        <HStack gap={3} vAlign="center" className="internal-app-title-row">
          <span className="internal-app-title-meta">
            <Avatar
              src={applicationIdenticon(app.id)}
              name={app.name}
              size="lg"
              shape="rounded"
              tooltip={false}
            />
          </span>
          {editingField === "name" ? (
            <div className="internal-app-inline-title-editor">
              <TextInput
                ref={nameInputRef}
                label="应用名称"
                isLabelHidden
                size="lg"
                value={nameDraft}
                onChange={(value) => {
                  setNameDraft(value);
                  if (nameError) setNameError("");
                }}
                onEnter={() => commitName(false)}
                onKeyDown={handleNameKeyDown}
                onBlur={() => {
                  if (skipBlurCommitRef.current) {
                    skipBlurCommitRef.current = false;
                    return;
                  }
                  commitName(true);
                }}
                status={nameError ? { type: "error", message: nameError } : undefined}
                hasAutoFocus
                width="100%"
              />
            </div>
          ) : (
            <Heading level={1} className="internal-app-inline-heading">
              <button
                type="button"
                className="internal-app-inline-trigger internal-app-inline-title"
                onClick={startNameEdit}
                aria-label={`编辑应用名称：${app.name}`}
              >
                <span className="internal-app-inline-title-text">{app.name}</span>
              </button>
            </Heading>
          )}
          <Tooltip
            content="停用后，Traefik ForwardAuth 将立即拦截该子应用的浏览器访问与 M2M 令牌校验"
            placement="above"
          >
            <span className="internal-app-status-switch">
              <Switch
                size="sm"
                label={app.status === "active" ? "已启用" : "已停用"}
                value={app.status === "active"}
                onChange={handleToggleStatus}
              />
            </span>
          </Tooltip>
        </HStack>

        {editingField === "description" ? (
          <div className="internal-app-inline-description-editor">
            <TextArea
              ref={descriptionInputRef}
              label="应用简介"
              isLabelHidden
              rows={1}
              value={descriptionDraft}
              onChange={setDescriptionDraft}
              placeholder="输入应用简介"
              onKeyDown={handleDescriptionKeyDown}
              onBlur={() => {
                if (skipBlurCommitRef.current) {
                  skipBlurCommitRef.current = false;
                  return;
                }
                commitDescription();
              }}
              hasAutoFocus
              width="100%"
            />
          </div>
        ) : (
          <button
            type="button"
            className="internal-app-inline-trigger internal-app-inline-description"
            onClick={startDescriptionEdit}
            aria-label={app.description ? "编辑应用简介" : "添加应用简介"}
          >
            <Text display="block" color={app.description ? "secondary" : "placeholder"}>
              {app.description || "点击添加应用简介"}
            </Text>
          </button>
        )}
      </VStack>

      <div className="internal-app-meta-strip" aria-label="子应用核心概览">
        <div className="internal-app-meta-item">
          <Text type="supporting" color="secondary">
            应用标识
          </Text>
          <div className="internal-app-meta-value">
            <Text type="code">{app.appKey}</Text>
            <IconButton
              label="复制应用标识"
              tooltip="复制应用标识"
              icon={<Icon icon="copy" size="sm" />}
              variant="ghost"
              size="sm"
              onClick={() => onCopy(app.appKey, "应用标识")}
            />
          </div>
        </div>

        <div className="internal-app-meta-item">
          <Text type="supporting" color="secondary">
            创建时间
          </Text>
          <div className="internal-app-meta-value">
            <Text className="tabular-nums">
              {dateFormatter.format(new Date(app.createdAt))}
            </Text>
          </div>
        </div>

        <div className="internal-app-meta-item">
          <Text type="supporting" color="secondary">
            应用地址
          </Text>
          <div className="internal-app-meta-value">
            <Text type="code" maxLines={1}>
              {app.baseUrl}
            </Text>
            <IconButton
              label="复制应用地址"
              tooltip="复制应用地址"
              icon={<Icon icon="copy" size="sm" />}
              variant="ghost"
              size="sm"
              onClick={() => onCopy(app.baseUrl, "应用地址")}
            />
          </div>
        </div>
      </div>
    </VStack>
  );
}

"use client";

import { useId, useMemo, useState } from "react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { Table, pixel, proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import type {
  ActiveAppToken,
  ActiveUserSession,
  InternalApp,
} from "@/common/internal-apps-mock";
import { useAppToast } from "@/components/app-toast";
import { TablePager, useTablePage } from "@/components/table-pagination";
import { KeyIcon, UsersIcon } from "@/components/internal-apps/icons";
import {
  SecondaryVerticalNav,
  type SecondaryNavItem,
} from "@/components/internal-apps/secondary-vertical-nav";
import { useInternalAppsStore } from "@/components/internal-apps/use-internal-apps-store";

export type SessionKind = "users" | "tokens";

const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Shanghai",
});

function UserSessionsPanel({ app }: { app: InternalApp }) {
  const toast = useAppToast();
  const { revokeUserSession, revokeAllUserSessions } = useInternalAppsStore();

  const [search, setSearch] = useState("");
  const [kickTarget, setKickTarget] = useState<ActiveUserSession | null>(null);
  const [confirmKickAll, setConfirmKickAll] = useState(false);

  const query = search.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      app.activeSessions.filter((session) =>
        [session.username, session.loginAccount, session.ip, session.clientInfo].some((value) =>
          value.toLowerCase().includes(query),
        ),
      ),
    [app.activeSessions, query],
  );
  const pagination = useTablePage(filtered);

  function handleConfirmKick() {
    if (!kickTarget) return;
    revokeUserSession(app.id, kickTarget.id);
    pagination.resetPage();
    toast({
      body: `已强制下线「${kickTarget.username}」的共享会话`,
      uniqueID: "internal-app-session-revoke",
    });
    setKickTarget(null);
  }

  function handleConfirmKickAll() {
    revokeAllUserSessions(app.id);
    pagination.resetPage();
    setConfirmKickAll(false);
    toast({
      body: "已强制下线全部活跃共享会话",
      uniqueID: "internal-app-session-revoke",
    });
  }

  const columns: TableColumn<ActiveUserSession>[] = [
    {
      key: "user",
      header: "用户",
      width: proportional(1.2, { minWidth: 160 }),
      renderCell: (session) => (
        <HStack gap={3} vAlign="center">
          <Avatar name={session.username} size="md" tooltip={false} />
          <StackItem size="fill" style={{ minInlineSize: 0 }}>
            <VStack gap={0.5}>
              <Text type="label" maxLines={1} style={{ minInlineSize: 0, maxInlineSize: "15rem" }}>
                {session.username}
              </Text>
              <Text
                type="supporting"
                color="secondary"
                maxLines={1}
                style={{ minInlineSize: 0, maxInlineSize: "15rem" }}
              >
                {session.loginAccount}
              </Text>
            </VStack>
          </StackItem>
        </HStack>
      ),
    },
    {
      key: "sessionMask",
      header: "会话标识",
      width: proportional(1, { minWidth: 140 }),
      renderCell: (session) => (
        <Text type="code" maxLines={1} style={{ minInlineSize: 0, maxInlineSize: "15rem" }}>
          {session.sessionMask}
        </Text>
      ),
    },
    {
      key: "client",
      header: "客户端与 IP",
      width: proportional(1.3, { minWidth: 170 }),
      renderCell: (session) => (
        <Text
          type="supporting"
          maxLines={1}
          style={{ minInlineSize: 0, maxInlineSize: "20rem" }}
        >
          {`${session.clientInfo} · ${session.ip}`}
        </Text>
      ),
    },
    {
      key: "lastVisitedAt",
      header: "最近访问",
      width: pixel(150),
      renderCell: (session) => (
        <Text type="supporting" maxLines={1} style={{ minInlineSize: 0, maxInlineSize: "20rem" }}>
          <time dateTime={session.lastVisitedAt}>
            {dateFormatter.format(new Date(session.lastVisitedAt))}
          </time>
        </Text>
      ),
    },
    {
      key: "expiresAt",
      header: "过期时间",
      width: pixel(150),
      renderCell: (session) => (
        <Text type="supporting" maxLines={1} style={{ minInlineSize: 0, maxInlineSize: "20rem" }}>
          <time dateTime={session.expiresAt}>
            {dateFormatter.format(new Date(session.expiresAt))}
          </time>
        </Text>
      ),
    },
    {
      key: "actions",
      header: "操作",
      width: pixel(104),
      renderCell: (session) => (
        <Button
          label="强制下线"
          variant="ghost"
          size="sm"
          onClick={() => setKickTarget(session)}
        />
      ),
    },
  ];

  return (
    <VStack gap={4} style={{ minInlineSize: 0 }}>
      <Banner
        status="info"
        title="共享主域会话提示"
        description="列表展示最近访问过当前子应用的活跃会话，强制下线将立即清理共享会话并同步退出该用户在其他内部子应用的登录态"
        collapsible={false}
      />

      <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
        <VStack className="search-field">
          <TextInput
            label="搜索活跃会话"
            isLabelHidden
            type="search"
            value={search}
            onChange={(value) => {
              setSearch(value);
              pagination.resetPage();
            }}
            placeholder="搜索用户名、登录账号或 IP"
            startIcon={<Icon icon="search" size="sm" />}
            hasClear
            width="100%"
          />
        </VStack>
        <Button
          label="全部强制下线"
          variant="destructive"
          isDisabled={app.activeSessions.length === 0}
          onClick={() => setConfirmKickAll(true)}
        />
      </HStack>

      <Card padding={0}>
        <Table
          aria-label="活跃用户会话"
          data={pagination.data}
          columns={columns}
          idKey="id"
          rowIndexStart={pagination.rowIndexStart}
          rowCount={filtered.length}
          density="balanced"
          textOverflow="truncate"
          hasHover
          emptyState={
            <EmptyState
              title={app.activeSessions.length ? "没有匹配的活跃会话" : "暂无活跃用户会话"}
              description={
                app.activeSessions.length
                  ? "尝试调整搜索关键词"
                  : "用户通过浏览器访问当前子应用并完成认证后，会话将展示在此处"
              }
              icon={<Icon icon={UsersIcon} size="lg" />}
              actions={
                query ? (
                  <Button
                    label="清空搜索"
                    onClick={() => {
                      setSearch("");
                      pagination.resetPage();
                    }}
                  />
                ) : undefined
              }
            />
          }
        />
      </Card>

      <TablePager {...pagination.controls} label="活跃用户会话分页" />

      <AlertDialog
        isOpen={kickTarget !== null}
        onOpenChange={(open) => {
          if (!open) setKickTarget(null);
        }}
        title="强制下线该会话？"
        description={`将立即撤销「${kickTarget?.username ?? ""}」的共享登录会话，并同步退出该用户在其他内部子应用的登录态`}
        actionLabel="强制下线"
        cancelLabel="取消"
        onAction={handleConfirmKick}
      />

      <AlertDialog
        isOpen={confirmKickAll}
        onOpenChange={setConfirmKickAll}
        title="强制下线全部活跃会话？"
        description="将立即撤销当前应用的全部活跃共享会话，涉及用户将同步退出所有内部子应用的登录态"
        actionLabel="全部下线"
        cancelLabel="取消"
        onAction={handleConfirmKickAll}
      />
    </VStack>
  );
}

function AppTokensPanel({ app }: { app: InternalApp }) {
  const toast = useAppToast();
  const { revokeAppToken, revokeAllAppTokens } = useInternalAppsStore();

  const [search, setSearch] = useState("");
  const [revokeTarget, setRevokeTarget] = useState<ActiveAppToken | null>(null);
  const [confirmRevokeAll, setConfirmRevokeAll] = useState(false);

  const query = search.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      app.activeTokens.filter((token) =>
        [token.tokenMask, token.secretLastFour, token.scopes.join(" ")].some((value) =>
          value.toLowerCase().includes(query),
        ),
      ),
    [app.activeTokens, query],
  );
  const pagination = useTablePage(filtered);

  function handleConfirmRevoke() {
    if (!revokeTarget) return;
    revokeAppToken(app.id, revokeTarget.id);
    pagination.resetPage();
    toast({
      body: `已撤销令牌「${revokeTarget.tokenMask}」`,
      uniqueID: "internal-app-token-revoke",
    });
    setRevokeTarget(null);
  }

  function handleConfirmRevokeAll() {
    revokeAllAppTokens(app.id);
    pagination.resetPage();
    setConfirmRevokeAll(false);
    toast({
      body: "已撤销全部 M2M 应用令牌",
      uniqueID: "internal-app-token-revoke",
    });
  }

  const columns: TableColumn<ActiveAppToken>[] = [
    {
      key: "tokenMask",
      header: "令牌标识",
      width: proportional(1, { minWidth: 150 }),
      renderCell: (token) => (
        <Text type="code" maxLines={1} style={{ minInlineSize: 0, maxInlineSize: "15rem" }}>
          {token.tokenMask}
        </Text>
      ),
    },
    {
      key: "secretLastFour",
      header: "签发密钥",
      width: pixel(116),
      renderCell: (token) => (
        <Text type="code" maxLines={1} style={{ minInlineSize: 0, maxInlineSize: "15rem" }}>
          {`••••${token.secretLastFour}`}
        </Text>
      ),
    },
    {
      key: "scopes",
      header: "已授权权限",
      width: proportional(1.8, { minWidth: 180 }),
      renderCell: (token) => (
        <Text
          type="supporting"
          maxLines={1}
          style={{ minInlineSize: 0, maxInlineSize: "20rem" }}
        >
          {token.scopes.length ? token.scopes.join(" ") : "—"}
        </Text>
      ),
    },
    {
      key: "issuedAt",
      header: "签发时间",
      width: pixel(150),
      renderCell: (token) => (
        <Text type="supporting" maxLines={1} style={{ minInlineSize: 0, maxInlineSize: "20rem" }}>
          <time dateTime={token.issuedAt}>
            {dateFormatter.format(new Date(token.issuedAt))}
          </time>
        </Text>
      ),
    },
    {
      key: "expiresAt",
      header: "过期时间",
      width: pixel(150),
      renderCell: (token) => (
        <Text type="supporting" maxLines={1} style={{ minInlineSize: 0, maxInlineSize: "20rem" }}>
          <time dateTime={token.expiresAt}>
            {dateFormatter.format(new Date(token.expiresAt))}
          </time>
        </Text>
      ),
    },
    {
      key: "actions",
      header: "操作",
      width: pixel(88),
      renderCell: (token) => (
        <Button
          label="撤销"
          variant="ghost"
          size="sm"
          onClick={() => setRevokeTarget(token)}
        />
      ),
    },
  ];

  return (
    <VStack gap={4} style={{ minInlineSize: 0 }}>
      <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
        <VStack className="search-field">
          <TextInput
            label="搜索应用令牌"
            isLabelHidden
            type="search"
            value={search}
            onChange={(value) => {
              setSearch(value);
              pagination.resetPage();
            }}
            placeholder="搜索令牌标识或权限 Scope"
            startIcon={<Icon icon="search" size="sm" />}
            hasClear
            width="100%"
          />
        </VStack>
        <Button
          label="撤销全部令牌"
          variant="destructive"
          isDisabled={app.activeTokens.length === 0}
          onClick={() => setConfirmRevokeAll(true)}
        />
      </HStack>

      <Card padding={0}>
        <Table
          aria-label="M2M 应用令牌"
          data={pagination.data}
          columns={columns}
          idKey="id"
          rowIndexStart={pagination.rowIndexStart}
          rowCount={filtered.length}
          density="balanced"
          textOverflow="truncate"
          hasHover
          emptyState={
            <EmptyState
              title={app.activeTokens.length ? "没有匹配的应用令牌" : "暂无活跃 M2M 令牌"}
              description={
                app.activeTokens.length
                  ? "尝试调整搜索关键词"
                  : "子应用通过 client_credentials 换取的短期访问令牌将展示在此处"
              }
              icon={<Icon icon={KeyIcon} size="lg" />}
              actions={
                query ? (
                  <Button
                    label="清空搜索"
                    onClick={() => {
                      setSearch("");
                      pagination.resetPage();
                    }}
                  />
                ) : undefined
              }
            />
          }
        />
      </Card>

      <TablePager {...pagination.controls} label="M2M 应用令牌分页" />

      <AlertDialog
        isOpen={revokeTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRevokeTarget(null);
        }}
        title="撤销这枚应用令牌？"
        description={`撤销「${revokeTarget?.tokenMask ?? ""}」后，Traefik ForwardAuth 将立即拒绝携带该令牌的服务调用`}
        actionLabel="确认撤销"
        cancelLabel="取消"
        onAction={handleConfirmRevoke}
      />

      <AlertDialog
        isOpen={confirmRevokeAll}
        onOpenChange={setConfirmRevokeAll}
        title="撤销全部应用令牌？"
        description="将立即从缓存中移除当前子应用的全部活跃 M2M 令牌，服务需重新使用 Client Secret 换取"
        actionLabel="撤销全部令牌"
        cancelLabel="取消"
        onAction={handleConfirmRevokeAll}
      />
    </VStack>
  );
}

export function InternalAppSessionsTab({
  app,
  kind,
  onKindChange,
}: {
  app: InternalApp;
  kind: SessionKind;
  onKindChange: (nextKind: SessionKind) => void;
}) {
  const panelPrefix = useId();
  const navItems: readonly SecondaryNavItem[] = [
    { value: "users", label: "活跃用户会话", icon: UsersIcon },
    { value: "tokens", label: "M2M 应用令牌", icon: KeyIcon },
  ];

  return (
    <SecondaryVerticalNav
      ariaLabel="会话与令牌子导航"
      items={navItems}
      value={kind}
      onChange={(next) => onKindChange(next as SessionKind)}
      panelIdPrefix={panelPrefix}
    >
      {kind === "users" ? <UserSessionsPanel app={app} /> : <AppTokensPanel app={app} />}
    </SecondaryVerticalNav>
  );
}

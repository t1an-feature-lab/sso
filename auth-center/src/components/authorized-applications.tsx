"use client";

import { useId, useRef, useState } from "react";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { DropdownMenu, DropdownMenuDivider, DropdownMenuItem } from "@astryxdesign/core/DropdownMenu";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { FieldStatus } from "@astryxdesign/core/Field";
import { Icon } from "@astryxdesign/core/Icon";
import { Layout, LayoutContent, LayoutFooter } from "@astryxdesign/core/Layout";
import { List, ListItem } from "@astryxdesign/core/List";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { Table, pixel, proportional, useTableStickyColumns, type TableColumn } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { getOAuthScopeDetails } from "@/common/oauth-scope-details";
import type { AuthorizedApplication } from "@/common/types";
import { useAppToast } from "@/components/app-toast";
import { TablePager, useTablePage } from "@/components/table-pagination";
import { revokeOwnApplicationAuthorizationAction } from "@/server/application/revoke-authorization";
import { updateOwnApplicationAuthorizationScopesAction } from "@/server/application/update-authorization-scopes";

const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Shanghai",
});

function ScopePermissionItem({ scope, checked, isDisabled, onChange }: {
  scope: string;
  checked: boolean;
  isDisabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  const descriptionId = useId();
  const checkboxRef = useRef<HTMLInputElement>(null);
  const { title, description } = getOAuthScopeDetails(scope);
  const required = scope === "openid";

  return (
    <ListItem
      label={title}
      description={<Text id={descriptionId} type="supporting" wordBreak="break-word">{scope} · {description}</Text>}
      interactiveRef={required || isDisabled ? undefined : checkboxRef}
      endContent={required ? (
        <Badge label="登录必需" variant="neutral" />
      ) : (
        <CheckboxInput
          ref={checkboxRef}
          label={`保留「${title}」权限`}
          aria-describedby={descriptionId}
          isLabelHidden
          size="sm"
          value={checked}
          isDisabled={isDisabled}
          onChange={onChange}
        />
      )}
    />
  );
}

export function AuthorizedApplications({ applications }: { applications: AuthorizedApplication[] }) {
  const toast = useAppToast();
  const pagination = useTablePage(applications);
  const sticky = useTableStickyColumns<AuthorizedApplication>({ endKeys: ["actions"] });
  const formId = useId();
  const [sheet, setSheet] = useState<{
    application: AuthorizedApplication;
    action: "manage" | "revoke";
    isOpen: boolean;
  } | null>(null);
  const [removedScopes, setRemovedScopes] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const actionInFlight = useRef(false);
  const selected = sheet?.application;
  const isRevoking = sheet?.action === "revoke";
  const title = isRevoking ? "撤销授权" : "管理权限";
  const hasEditableScopes = selected?.scopes.some((scope) => scope !== "openid") ?? false;
  const showsSubmit = isRevoking || hasEditableScopes;
  const removesAll = Boolean(selected && removedScopes.length > 0 && removedScopes.length === selected.scopes.length);

  function openSheet(application: AuthorizedApplication, action: "manage" | "revoke") {
    if (actionInFlight.current) return;
    setRemovedScopes([]);
    setSheet({ application, action, isOpen: true });
  }

  function closeSheet(open: boolean) {
    if (!open && !actionInFlight.current) {
      setSheet((current) => current && { ...current, isOpen: false });
    }
  }

  async function submit() {
    if (!sheet?.isOpen || actionInFlight.current) return;
    const { action, application } = sheet;
    if (action === "manage" && (removedScopes.length === 0 || removesAll)) return;

    actionInFlight.current = true;
    setPending(true);
    try {
      const result = action === "manage"
        ? await updateOwnApplicationAuthorizationScopesAction(application.id, removedScopes)
        : await revokeOwnApplicationAuthorizationAction(application.id);
      if (result.error) {
        toast({ body: result.error, type: "error" });
        return;
      }

      setSheet({ ...sheet, isOpen: false });
      toast({ body: result.success ?? (action === "manage" ? "已更新应用权限" : "已撤销授权") });
    } catch {
      toast({ body: action === "manage" ? "保存失败，请稍后重试" : "撤销失败，请稍后重试", type: "error" });
    } finally {
      actionInFlight.current = false;
      setPending(false);
    }
  }

  const columns: TableColumn<AuthorizedApplication>[] = [
    {
      key: "name",
      header: "应用名称",
      width: proportional(1, { minWidth: 112 }),
      renderCell: (application) => (
        <HStack gap={2} vAlign="center">
          <Avatar src={application.logoUrl} name={application.name} size="sm" shape="rounded" tooltip={false} />
          <StackItem size="fill">
            <Text type="label" maxLines={1} style={{ minInlineSize: 0, maxInlineSize: "15rem" }}>{application.name}</Text>
          </StackItem>
        </HStack>
      ),
    },
    {
      key: "scopes",
      header: "权限",
      width: proportional(1, { minWidth: 112 }),
      renderCell: (application) => (
        <Text type="supporting" maxLines={1} style={{ minInlineSize: 0, maxInlineSize: "20rem" }}>
          {application.scopes.length ? application.scopes.join(" ") : "无额外权限"}
        </Text>
      ),
    },
    {
      key: "authorizedAt",
      header: "授权时间",
      width: pixel(180),
      renderCell: (application) => (
        <Text type="supporting" maxLines={1} hasTabularNumbers>
          <time dateTime={application.authorizedAt}>{dateFormatter.format(new Date(application.authorizedAt))}</time>
        </Text>
      ),
    },
    {
      key: "actions",
      header: "操作",
      width: pixel(64),
      align: "end",
      renderCell: (application) => (
        <DropdownMenu
          button={{ label: `${application.name} 的操作`, icon: <Icon icon="moreHorizontal" />, isIconOnly: true, variant: "ghost", size: "sm", isDisabled: pending }}
          hasChevron={false}
          alignment="end"
          menuWidth={160}
        >
          <DropdownMenuItem label="管理权限" onClick={() => openSheet(application, "manage")} />
          <DropdownMenuDivider />
          <DropdownMenuItem label="撤销授权" variant="destructive" onClick={() => openSheet(application, "revoke")} />
        </DropdownMenu>
      ),
    },
  ];

  return (
    <>
      <VStack as="section" gap={4} aria-label="已授权应用列表" aria-busy={pending}>
        <Card padding={0}>
          <Table
            aria-label="已授权应用"
            data={pagination.data}
            columns={columns}
            plugins={{ sticky }}
            idKey="id"
            rowCount={applications.length}
            rowIndexStart={pagination.rowIndexStart}
            density="balanced"
            textOverflow="truncate"
            hasHover
            emptyState={(
              <EmptyState
                icon={<Icon icon="check" size="lg" />}
                title="暂无已授权应用"
                description="使用 Auth Center 登录其他应用并同意授权后，应用会显示在这里"
                headingLevel={2}
              />
            )}
          />
        </Card>
        {applications.length > 10 && <TablePager {...pagination.controls} label="已授权应用分页" />}
      </VStack>
      <Drawer
        isOpen={sheet?.isOpen ?? false}
        onOpenChange={closeSheet}
        label={title}
        aria-describedby={isRevoking ? `${formId}-description` : undefined}
        purpose="form"
        side="end"
        width={440}
      >
        <Layout
          header={<DrawerHeader title={title} onOpenChange={pending ? undefined : closeSheet} hasDivider />}
          content={<LayoutContent>
            {selected && (
              <form id={formId} onSubmit={(event) => { event.preventDefault(); void submit(); }} aria-busy={pending}>
                <VStack gap={6}>
                  <HStack gap={3} vAlign="center">
                    <Avatar src={selected.logoUrl} name={selected.name} size="md" shape="rounded" tooltip={false} />
                    <StackItem size="fill"><Text type="label" wordBreak="break-word">{selected.name}</Text></StackItem>
                  </HStack>
                  {isRevoking ? (
                    <Text id={`${formId}-description`}>撤销后，应用需要重新获得授权才能访问你的账号信息</Text>
                  ) : (
                    <VStack gap={4}>
                      <fieldset style={{ border: 0, padding: 0, margin: 0, minInlineSize: 0 }}>
                        <legend style={{ padding: 0, marginBlockEnd: "var(--spacing-2)" }}>
                          <Text type="label">已授予的权限</Text>
                        </legend>
                        {selected.scopes.length ? (
                          <Card padding={0}>
                            <List hasDividers>
                              {selected.scopes.map((scope) => (
                                <ScopePermissionItem
                                  key={scope}
                                  scope={scope}
                                  checked={!removedScopes.includes(scope)}
                                  isDisabled={pending}
                                  onChange={(checked) => setRemovedScopes((scopes) => checked
                                    ? scopes.filter((removed) => removed !== scope)
                                    : [...scopes, scope])}
                                />
                              ))}
                            </List>
                          </Card>
                        ) : (
                          <Text type="supporting">暂无已授予的权限</Text>
                        )}
                      </fieldset>
                      {removesAll ? (
                        <FieldStatus type="error" message="移除全部权限请使用撤销授权" variant="detached" />
                      ) : hasEditableScopes && (
                        <Text type="supporting">保存后，应用的现有令牌会失效</Text>
                      )}
                    </VStack>
                  )}
                </VStack>
              </form>
            )}
          </LayoutContent>}
          footer={<LayoutFooter hasDivider>
            <HStack gap={2} hAlign="end">
              <Button label={showsSubmit ? "取消" : "关闭"} onClick={() => closeSheet(false)} isDisabled={pending} data-autofocus={isRevoking ? "true" : undefined} />
              {showsSubmit && (
                <Button
                  label={isRevoking ? "撤销授权" : "保存修改"}
                  type="submit"
                  form={formId}
                  variant={isRevoking ? "destructive" : "primary"}
                  isDisabled={!isRevoking && (!removedScopes.length || removesAll)}
                  isLoading={pending}
                />
              )}
            </HStack>
          </LayoutFooter>}
        />
      </Drawer>
    </>
  );
}

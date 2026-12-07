"use client";

import { Fragment, useMemo, useState } from "react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Code } from "@astryxdesign/core/Code";
import { Divider } from "@astryxdesign/core/Divider";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Layout, LayoutContent, LayoutFooter } from "@astryxdesign/core/Layout";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  formatEndpointRoute,
  type HttpMethod,
  type ScopeEndpoint,
  type ScopeIdentity,
} from "@/common/internal-apps-mock";
import { useAppToast } from "@/components/app-toast";
import { ShieldIcon } from "@/components/internal-apps/icons";

export const HTTP_METHOD_BADGE_VARIANT: Record<
  HttpMethod,
  "success" | "info" | "warning" | "error"
> = {
  GET: "success",
  POST: "info",
  PUT: "warning",
  PATCH: "warning",
  DELETE: "error",
};

export type ScopeEndpointSheetData = {
  key: string;
  name: string;
  description: string;
  providerName: string;
  providerBaseUrl?: string;
  supportedIdentities: readonly ScopeIdentity[];
  routes: readonly ScopeEndpoint[];
};

function ScopeEndpointsDrawerContent({
  scope,
  onClose,
}: {
  scope: ScopeEndpointSheetData;
  onClose: () => void;
}) {
  const toast = useAppToast();
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();

  const visibleRoutes = useMemo(() => {
    if (!normalizedQuery) return scope.routes;
    return scope.routes.filter((endpoint) =>
      [endpoint.method, endpoint.path, endpoint.summary].some((field) =>
        field.toLowerCase().includes(normalizedQuery),
      ),
    );
  }, [scope.routes, normalizedQuery]);

  async function copyText(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast({ body: `${label}已复制`, uniqueID: "internal-app-scope-endpoint-copy" });
    } catch {
      toast({
        body: "复制失败，请手动复制",
        type: "error",
        uniqueID: "internal-app-scope-endpoint-copy",
      });
    }
  }

  return (
    <Layout
      header={
        <DrawerHeader
          title={scope.name || scope.key}
          hasDivider
          onOpenChange={(open) => !open && onClose()}
        />
      }
      content={
        <LayoutContent>
          <VStack gap={4}>
            <VStack gap={2}>
              <HStack gap={2} vAlign="center" wrap="wrap">
                <HStack gap={1} vAlign="center">
                  <Code>{scope.key}</Code>
                  <IconButton
                    label="复制 Scope 标识"
                    tooltip="复制 Scope 标识"
                    icon={<Icon icon="copy" size="sm" />}
                    variant="ghost"
                    size="sm"
                    onClick={() => copyText(scope.key, "Scope 标识")}
                  />
                </HStack>
                <Badge label={scope.providerName} variant="neutral" />
                {scope.supportedIdentities.includes("user") && (
                  <Badge label="用户身份" variant="info" />
                )}
                {scope.supportedIdentities.includes("app") && (
                  <Badge label="应用身份" variant="purple" />
                )}
              </HStack>

              <Text type="supporting" color="secondary">
                {scope.description}
              </Text>

              {scope.providerBaseUrl && (
                <HStack gap={1.5} vAlign="center" wrap="wrap">
                  <Text type="supporting" color="secondary">
                    所属服务
                  </Text>
                  <Text
                    type="code"
                    maxLines={1}
                    style={{ fontSize: "var(--font-size-sm)" }}
                  >
                    {scope.providerBaseUrl}
                  </Text>
                </HStack>
              )}
            </VStack>

            <Divider />

            <VStack gap={3}>
              <Text type="label">{`包含接口（${scope.routes.length}）`}</Text>

              {scope.routes.length > 3 && (
                <TextInput
                  label="搜索包含接口"
                  isLabelHidden
                  type="search"
                  value={query}
                  onChange={setQuery}
                  placeholder="搜索接口路径、方法或说明"
                  startIcon={<Icon icon="search" size="sm" />}
                  hasClear
                  width="100%"
                />
              )}

              {scope.routes.length === 0 ? (
                <Card padding={6}>
                  <EmptyState
                    title="未绑定业务接口"
                    description="该权限为基础身份 Scope，不直接绑定业务接口"
                    icon={<Icon icon={ShieldIcon} size="lg" />}
                  />
                </Card>
              ) : visibleRoutes.length === 0 ? (
                <Card padding={6}>
                  <EmptyState
                    title="没有匹配的接口"
                    description="尝试调整搜索关键词"
                    icon={<Icon icon={ShieldIcon} size="lg" />}
                    actions={<Button label="清空搜索" onClick={() => setQuery("")} />}
                  />
                </Card>
              ) : (
                <Card padding={0}>
                  <div role="list" aria-label="包含接口列表">
                    {visibleRoutes.map((endpoint, index) => {
                      const routeString = formatEndpointRoute(endpoint);
                      return (
                        <Fragment key={`${endpoint.method}-${endpoint.path}-${index}`}>
                          {index > 0 && <Divider />}
                          <div
                            role="listitem"
                            style={{ padding: "var(--spacing-3) var(--spacing-4)" }}
                          >
                            <HStack gap={2} vAlign="start" hAlign="between">
                              <StackItem size="fill" style={{ minInlineSize: 0 }}>
                                <VStack gap={1}>
                                  <HStack gap={2} vAlign="center" wrap="wrap">
                                    <Badge
                                      label={endpoint.method}
                                      variant={HTTP_METHOD_BADGE_VARIANT[endpoint.method]}
                                    />
                                    <Text type="code" style={{ overflowWrap: "anywhere" }}>
                                      {endpoint.path}
                                    </Text>
                                  </HStack>
                                  {endpoint.summary && (
                                    <Text type="supporting" color="secondary">
                                      {endpoint.summary}
                                    </Text>
                                  )}
                                </VStack>
                              </StackItem>

                              <IconButton
                                label={`复制接口 ${routeString}`}
                                tooltip="复制接口路径"
                                icon={<Icon icon="copy" size="sm" />}
                                variant="ghost"
                                size="sm"
                                onClick={() => copyText(routeString, "接口路径")}
                              />
                            </HStack>
                          </div>
                        </Fragment>
                      );
                    })}
                  </div>
                </Card>
              )}
            </VStack>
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

export function ScopeEndpointsDrawer({
  scope,
  isOpen,
  onOpenChange,
}: {
  scope: ScopeEndpointSheetData | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Drawer
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      side="end"
      label={scope ? `${scope.name} 包含接口` : "接口详情"}
      purpose="info"
      width="min(640px, 92vw)"
    >
      {scope && (
        <ScopeEndpointsDrawerContent
          key={scope.key}
          scope={scope}
          onClose={() => onOpenChange(false)}
        />
      )}
    </Drawer>
  );
}

export function ScopeEndpointsInlineList({
  routes,
}: {
  routes: readonly ScopeEndpoint[];
}) {
  if (routes.length === 0) return null;

  return (
    <div className="internal-app-surface-box" style={{ padding: "var(--spacing-3)" }}>
      <VStack gap={2} role="list" aria-label="包含接口">
        {routes.map((endpoint, index) => (
          <HStack
            key={`${endpoint.method}-${endpoint.path}-${index}`}
            role="listitem"
            gap={2}
            vAlign="center"
            wrap="wrap"
          >
            <Badge
              label={endpoint.method}
              variant={HTTP_METHOD_BADGE_VARIANT[endpoint.method]}
            />
            <Text type="code" style={{ overflowWrap: "anywhere" }}>
              {endpoint.path}
            </Text>
            {endpoint.summary && (
              <Text type="supporting" color="secondary">
                {endpoint.summary}
              </Text>
            )}
          </HStack>
        ))}
      </VStack>
    </div>
  );
}

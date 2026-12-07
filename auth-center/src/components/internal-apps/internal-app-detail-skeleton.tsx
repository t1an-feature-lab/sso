"use client";

import { Fragment, Suspense, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import "@/components/internal-apps/internal-apps.css";

type DetailTab = "config" | "scopes" | "cicd" | "sessions" | "integrations";
type CiCdSection = "settings" | "scopes" | "history";
type SessionKind = "users" | "tokens";

const TAB_PLACEHOLDERS: ReadonlyArray<{ value: DetailTab; width: number }> = [
  { value: "config", width: 60 },
  { value: "scopes", width: 60 },
  { value: "cicd", width: 44 },
  { value: "integrations", width: 74 },
  { value: "sessions", width: 74 },
];

function normalizeTab(tab?: string): DetailTab {
  if (tab === "scopes" || tab === "cicd" || tab === "sessions" || tab === "integrations") return tab;
  return "config";
}

function normalizeCiCdSection(section?: string): CiCdSection {
  if (section === "scopes" || section === "history") return section;
  return "settings";
}

function normalizeSessionKind(kind?: string): SessionKind {
  return kind === "tokens" ? "tokens" : "users";
}

function FieldSkeleton({
  labelWidth = 96,
  height = 36,
  index,
}: {
  labelWidth?: number;
  height?: number;
  index: number;
}) {
  return (
    <VStack gap={1.5}>
      <Skeleton width={labelWidth} height={14} radius={1} index={index} />
      <Skeleton width="100%" height={height} radius={2} index={index + 1} />
    </VStack>
  );
}

function ConfigTabSkeleton() {
  return (
    <div className="internal-app-two-pane">
      <VStack gap={5} style={{ minInlineSize: 0 }}>
        <Card padding={5}>
          <VStack gap={5}>
            <VStack gap={4}>
              <Skeleton width={96} height={24} radius={1} index={15} />
              <div className="internal-app-two-col">
                <FieldSkeleton labelWidth={128} index={16} />
                <FieldSkeleton labelWidth={96} index={18} />
              </div>
              <VStack gap={2}>
                <Skeleton width={120} height={14} radius={1} index={20} />
                <Skeleton width="100%" height={36} radius={2} index={21} />
                <Skeleton width={128} height={36} radius={2} index={22} />
              </VStack>
            </VStack>

            <Divider />

            <VStack gap={4}>
              <Skeleton width={112} height={24} radius={1} index={24} />
              <FieldSkeleton labelWidth={136} index={25} />
              <VStack gap={2}>
                <Skeleton width={140} height={14} radius={1} index={27} />
                <Skeleton width="100%" height={36} radius={2} index={28} />
                <Skeleton width={120} height={36} radius={2} index={29} />
              </VStack>
            </VStack>
          </VStack>
        </Card>

        <Skeleton width={92} height={36} radius={2} index={30} />
      </VStack>

      <VStack gap={4}>
        <Card padding={5}>
          <VStack gap={4}>
            <Skeleton width={96} height={24} radius={1} index={16} />
            <VStack gap={1.5}>
              <Skeleton width={128} height={14} radius={1} index={17} />
              <Skeleton width={168} height={22} radius={1} index={18} />
            </VStack>
            <VStack gap={1}>
              <Skeleton width={96} height={14} radius={1} index={19} />
              <Skeleton width={76} height={20} radius={1} index={20} />
            </VStack>
            <Skeleton width="100%" height={84} radius={2} index={22} />
          </VStack>
        </Card>

        <Card padding={5}>
          <VStack gap={4}>
            <Skeleton width={120} height={24} radius={1} index={23} />
            <VStack gap={3}>
              {[24, 26, 28, 30].map((idx, rowIndex) => (
                <VStack key={idx} gap={3}>
                  {rowIndex > 0 && <Divider />}
                  <VStack gap={1}>
                    <Skeleton width={112} height={14} radius={1} index={idx} />
                    <Skeleton width="88%" height={20} radius={1} index={idx + 1} />
                  </VStack>
                </VStack>
              ))}
            </VStack>
          </VStack>
        </Card>

        <Card padding={5}>
          <VStack gap={3}>
            <Skeleton width={88} height={24} radius={1} index={32} />
            <VStack gap={1.5}>
              <Skeleton width="94%" height={14} radius={1} index={33} />
              <Skeleton width="72%" height={14} radius={1} index={34} />
            </VStack>
            <Skeleton width={96} height={32} radius={2} index={35} />
          </VStack>
        </Card>
      </VStack>
    </div>
  );
}

function ScopeProviderGroupHeaderSkeleton({ index }: { index: number }) {
  return (
    <div
      style={{
        padding: "var(--spacing-3) var(--spacing-5)",
        background: "var(--color-background-surface)",
      }}
    >
      <HStack gap={2} vAlign="center">
        <Skeleton width={20} height={20} radius={1} index={index} />
        <Skeleton width={72} height={16} radius={1} index={index + 1} />
        <Skeleton width={32} height={16} radius={1} index={index + 2} />
      </HStack>
    </div>
  );
}

function GrantedScopeRowSkeleton({
  actionCount = 1,
  index,
}: {
  actionCount?: 1 | 2;
  index: number;
}) {
  return (
    <div style={{ padding: "var(--spacing-4) var(--spacing-5)" }}>
      <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
        <StackItem size="fill" style={{ minInlineSize: "min(100%, 260px)" }}>
          <VStack gap={1.5}>
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Skeleton width={96} height={18} radius={1} index={index} />
              <Skeleton width={128} height={20} radius={1} index={index + 1} />
              <Skeleton width={64} height={20} radius="rounded" index={index + 2} />
              {actionCount === 2 && (
                <Skeleton width={64} height={20} radius="rounded" index={index + 3} />
              )}
            </HStack>
            <Skeleton width="62%" height={14} radius={1} index={index + 4} />
          </VStack>
        </StackItem>
        <HStack gap={1.5} vAlign="center">
          <Skeleton width={92} height={28} radius={2} index={index + 5} />
          <Skeleton width={28} height={28} radius={2} index={index + 6} />
        </HStack>
      </HStack>
    </div>
  );
}

function ScopesTabSkeleton({ scopeProvider }: { scopeProvider: string }) {
  const showGrouped = scopeProvider === "all";

  return (
    <VStack gap={4}>
      <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
        <StackItem size="fill" style={{ minInlineSize: "min(100%, 280px)" }}>
          <VStack gap={1}>
            <Skeleton width={96} height={24} radius={1} index={15} />
            <Skeleton width={320} height={16} radius={1} index={16} />
          </VStack>
        </StackItem>
        <HStack gap={2} vAlign="center" wrap="wrap">
          <Skeleton width={84} height={32} radius={2} index={17} />
          <Skeleton width={76} height={32} radius={2} index={18} />
        </HStack>
      </HStack>

      <div className="internal-app-sublayout">
        <nav className="internal-app-vnav" aria-hidden="true">
          <div className="internal-app-vtab-list">
            {[21, 22, 23, 24, 25, 26].map((idx) => (
              <Skeleton key={idx} width="100%" height={36} radius={2} index={idx} />
            ))}
          </div>
        </nav>

        <VStack gap={4} style={{ minInlineSize: 0 }}>
          <HStack gap={3} vAlign="center" wrap="wrap">
            <StackItem size="fill" style={{ minInlineSize: "min(100%, 220px)" }}>
              <Skeleton width="100%" height={36} radius={2} index={27} />
            </StackItem>
            <Skeleton width={148} height={36} radius={2} index={28} />
          </HStack>

          <Card padding={0} style={{ minInlineSize: 0 }}>
            {showGrouped ? (
              <>
                <ScopeProviderGroupHeaderSkeleton index={31} />
                <Divider />
                <GrantedScopeRowSkeleton actionCount={1} index={34} />
                <Divider />
                <GrantedScopeRowSkeleton actionCount={1} index={41} />
                <Divider />
                <GrantedScopeRowSkeleton actionCount={2} index={48} />
                <Divider />
                <ScopeProviderGroupHeaderSkeleton index={55} />
                <Divider />
                <GrantedScopeRowSkeleton actionCount={2} index={58} />
                <Divider />
                <GrantedScopeRowSkeleton actionCount={2} index={65} />
              </>
            ) : (
              <>
                <GrantedScopeRowSkeleton actionCount={1} index={31} />
                <Divider />
                <GrantedScopeRowSkeleton actionCount={2} index={38} />
                <Divider />
                <GrantedScopeRowSkeleton actionCount={2} index={45} />
                <Divider />
                <GrantedScopeRowSkeleton actionCount={1} index={52} />
              </>
            )}
          </Card>
        </VStack>
      </div>
    </VStack>
  );
}

function CiCdTabSkeleton({ section }: { section: CiCdSection }) {
  return (
    <div className="internal-app-sublayout">
      <nav className="internal-app-vnav" aria-hidden="true">
        <div className="internal-app-vtab-list">
          {[15, 16, 17].map((idx) => (
            <Skeleton key={idx} width="100%" height={36} radius={2} index={idx} />
          ))}
        </div>
      </nav>

      {section === "settings" && (
        <Card padding={5} style={{ minInlineSize: 0 }}>
          <VStack gap={5}>
            <VStack gap={1}>
              <Skeleton width={176} height={24} radius={1} index={18} />
              <Skeleton width={320} height={16} radius={1} index={19} />
            </VStack>

            <VStack gap={4}>
              <FieldSkeleton labelWidth={96} index={20} />
              <div className="internal-app-two-col">
                <FieldSkeleton labelWidth={72} index={22} />
                <FieldSkeleton labelWidth={112} index={24} />
              </div>
              <HStack gap={2} vAlign="end">
                <StackItem size="fill" style={{ minInlineSize: 0 }}>
                  <FieldSkeleton labelWidth={112} index={26} />
                </StackItem>
                <Skeleton width={36} height={36} radius={2} index={28} />
              </HStack>
              <FieldSkeleton labelWidth={96} index={29} />
            </VStack>

            <Divider />

            <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
              <Skeleton width={220} height={18} radius={1} index={32} />
              <Skeleton width={92} height={36} radius={2} index={33} />
            </HStack>
          </VStack>
        </Card>
      )}

      {section === "scopes" && (
        <VStack gap={4} style={{ minInlineSize: 0 }}>
          <VStack gap={1}>
            <Skeleton width={144} height={24} radius={1} index={18} />
            <Skeleton width={300} height={16} radius={1} index={19} />
          </VStack>
          <Skeleton width="100%" height={36} radius={2} index={20} />
          <Card padding={0}>
            {[21, 27, 33].map((idx, rowIndex) => (
              <Fragment key={idx}>
                {rowIndex > 0 && <Divider />}
                <div style={{ padding: "var(--spacing-4) var(--spacing-5)" }}>
                  <VStack gap={2}>
                    <HStack gap={2} vAlign="center">
                      <Skeleton width={120} height={18} radius={1} index={idx} />
                      <Skeleton width={140} height={20} radius={1} index={idx + 1} />
                      <Skeleton width={64} height={20} radius="rounded" index={idx + 2} />
                    </HStack>
                    <Skeleton width="70%" height={14} radius={1} index={idx + 3} />
                    <HStack gap={2}>
                      <Skeleton width={150} height={20} radius={1} index={idx + 4} />
                      <Skeleton width={150} height={20} radius={1} index={idx + 5} />
                    </HStack>
                  </VStack>
                </div>
              </Fragment>
            ))}
          </Card>
        </VStack>
      )}

      {section === "history" && (
        <VStack gap={4} style={{ minInlineSize: 0 }}>
          <VStack gap={1}>
            <Skeleton width={96} height={24} radius={1} index={18} />
            <Skeleton width={280} height={16} radius={1} index={19} />
          </VStack>
          <Card padding={0}>
            {[20, 26, 32].map((idx, rowIndex) => (
              <Fragment key={idx}>
                {rowIndex > 0 && <Divider />}
                <div style={{ padding: "var(--spacing-4) var(--spacing-5)" }}>
                  <VStack gap={2}>
                    <HStack gap={2} vAlign="center" hAlign="between">
                      <HStack gap={2} vAlign="center">
                        <Skeleton width={72} height={20} radius={1} index={idx} />
                        <Skeleton width={64} height={20} radius="rounded" index={idx + 1} />
                        <Skeleton width={140} height={20} radius={1} index={idx + 2} />
                      </HStack>
                      <Skeleton width={116} height={14} radius={1} index={idx + 3} />
                    </HStack>
                    <Skeleton width="62%" height={14} radius={1} index={idx + 4} />
                    <Skeleton width={180} height={14} radius={1} index={idx + 5} />
                  </VStack>
                </div>
              </Fragment>
            ))}
          </Card>
        </VStack>
      )}
    </div>
  );
}

function SessionsTabSkeleton({ kind }: { kind: SessionKind }) {
  return (
    <div className="internal-app-sublayout">
      <nav className="internal-app-vnav" aria-hidden="true">
        <div className="internal-app-vtab-list">
          {[15, 16].map((idx) => (
            <Skeleton key={idx} width="100%" height={36} radius={2} index={idx} />
          ))}
        </div>
      </nav>

      <VStack gap={4} style={{ minInlineSize: 0 }}>
        {kind === "users" && <Skeleton width="100%" height={68} radius={2} index={17} />}

        <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
          <Skeleton width={260} height={36} radius={2} index={18} />
          <Skeleton width={116} height={36} radius={2} index={19} />
        </HStack>

        <Card padding={0}>
          <div style={{ padding: "var(--spacing-3) var(--spacing-5)" }}>
            <HStack gap={4} vAlign="center" hAlign="between">
              <Skeleton width={96} height={14} radius={1} index={20} />
              <Skeleton width={96} height={14} radius={1} index={21} />
              <Skeleton width={120} height={14} radius={1} index={22} />
              <Skeleton width={88} height={14} radius={1} index={23} />
              <Skeleton width={72} height={14} radius={1} index={24} />
            </HStack>
          </div>
          {[25, 30, 35].map((idx) => (
            <div key={idx}>
              <Divider />
              <div style={{ padding: "var(--spacing-4) var(--spacing-5)" }}>
                <HStack gap={4} vAlign="center" hAlign="between">
                  <HStack gap={3} vAlign="center">
                    {kind === "users" && <Skeleton width={32} height={32} radius="rounded" index={idx} />}
                    <VStack gap={1}>
                      <Skeleton width={112} height={16} radius={1} index={idx + 1} />
                      {kind === "users" && <Skeleton width={84} height={12} radius={1} index={idx + 2} />}
                    </VStack>
                  </HStack>
                  <Skeleton width={120} height={18} radius={1} index={idx + 2} />
                  <Skeleton width={148} height={16} radius={1} index={idx + 3} />
                  <Skeleton width={110} height={16} radius={1} index={idx + 4} />
                  <Skeleton width={72} height={28} radius={2} index={idx + 5} />
                </HStack>
              </div>
            </div>
          ))}
        </Card>
      </VStack>
    </div>
  );
}

function IntegrationsTabSkeleton() {
  return (
    <div className="internal-app-sublayout">
      <nav className="internal-app-vnav" aria-hidden="true">
        <div className="internal-app-vtab-list">
          {[15, 16].map((idx) => (
            <Skeleton key={idx} width="100%" height={36} radius={2} index={idx} />
          ))}
        </div>
      </nav>

      <VStack gap={6} style={{ minInlineSize: 0 }}>
        <VStack gap={4}>
          <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
            <VStack gap={0.5}>
              <Skeleton width={180} height={24} radius={1} index={17} />
              <Skeleton width={280} height={16} radius={1} index={18} />
            </VStack>
            <Skeleton width={104} height={36} radius={2} index={19} />
          </HStack>

          <Card padding={4}>
            <VStack gap={3}>
              <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
                <Skeleton width={180} height={18} radius={1} index={20} />
                <HStack gap={2}>
                  <Skeleton width={52} height={28} radius={2} index={21} />
                  <Skeleton width={52} height={28} radius={2} index={22} />
                </HStack>
              </HStack>
              <Skeleton width="76%" height={18} radius={1} index={23} />
              <HStack gap={3}>
                <Skeleton width={140} height={14} radius={1} index={24} />
                <Skeleton width={120} height={14} radius={1} index={25} />
              </HStack>
            </VStack>
          </Card>
        </VStack>

        <VStack gap={4}>
          <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
            <VStack gap={0.5}>
              <Skeleton width={136} height={24} radius={1} index={26} />
              <Skeleton width={240} height={16} radius={1} index={27} />
            </VStack>
            <Skeleton width={196} height={32} radius={2} index={28} />
          </HStack>

          <Skeleton width="100%" height={320} radius={2} index={29} />
        </VStack>
      </VStack>
    </div>
  );
}

export function InternalAppDetailSkeleton({
  header,
  tab,
  cicdSection,
  scopeProvider,
  integrationSection,
  sessionKind,
}: {
  header?: ReactNode;
  tab?: string;
  cicdSection?: string;
  scopeProvider?: string;
  integrationSection?: string;
  sessionKind?: string;
}) {
  const activeTab = normalizeTab(tab);
  const activeCiCdSection = normalizeCiCdSection(cicdSection);
  const activeScopeProvider = scopeProvider?.trim() || "all";
  const activeSessionKind = normalizeSessionKind(sessionKind);
  void integrationSection;

  const defaultHeader = (
    <LayoutHeader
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
        <HStack gap={2} vAlign="center">
          <Skeleton width={28} height={28} radius={1} index={0} />
          <Divider
            orientation="vertical"
            aria-hidden
            style={{ height: "var(--spacing-4)", flexShrink: 0 }}
          />
          <Skeleton width={160} height={28} radius={2} index={1} />
        </HStack>
        <HStack gap={2} vAlign="center">
          <Skeleton width={28} height={28} radius={1} index={2} />
          <Skeleton width={32} height={32} radius="rounded" index={3} />
        </HStack>
      </HStack>
    </LayoutHeader>
  );

  return (
    <VStack as="main" minHeight="100dvh">
      <Layout
        height="auto"
        contentWidth={1200}
        header={header ?? defaultHeader}
        content={
          <LayoutContent isScrollable={false}>
            <VStack as="section" gap={6} aria-busy="true" aria-label="正在加载应用详情">
              <VStack gap={4}>
                <VStack gap={2}>
                  <HStack gap={3} vAlign="center">
                    <Skeleton width={48} height={48} radius={2} index={0} />
                    <Skeleton width={180} height={32} radius={2} index={1} />
                    <Skeleton width={84} height={22} radius="rounded" index={2} />
                  </HStack>
                  <Skeleton width="68%" height={18} radius={1} index={3} />
                </VStack>

                <div className="internal-app-meta-strip">
                  <div className="internal-app-meta-item">
                    <Skeleton width={56} height={14} radius={1} index={4} />
                    <Skeleton width={140} height={22} radius={1} index={5} />
                  </div>
                  <div className="internal-app-meta-item">
                    <Skeleton width={56} height={14} radius={1} index={6} />
                    <Skeleton width={100} height={22} radius={1} index={7} />
                  </div>
                  <div className="internal-app-meta-item">
                    <Skeleton width={56} height={14} radius={1} index={8} />
                    <Skeleton width={220} height={22} radius={1} index={9} />
                  </div>
                </div>
              </VStack>

              <VStack gap={4}>
                <VStack gap={0}>
                  <HStack gap={5} vAlign="center">
                    {TAB_PLACEHOLDERS.map((item, idx) => {
                      const isActive = item.value === activeTab;
                      return (
                        <div
                          key={item.value}
                          style={{
                            position: "relative",
                            paddingBlockEnd: "var(--spacing-2)",
                          }}
                        >
                          <Skeleton width={item.width} height={20} radius={1} index={11 + idx} />
                          {isActive && (
                            <div
                              style={{
                                position: "absolute",
                                insetInline: 0,
                                insetBlockEnd: 0,
                                blockSize: 2,
                                background: "var(--color-accent)",
                              }}
                            />
                          )}
                        </div>
                      );
                    })}
                  </HStack>
                  <Divider />
                </VStack>

                {activeTab === "config" && <ConfigTabSkeleton />}
                {activeTab === "scopes" && (
                  <ScopesTabSkeleton scopeProvider={activeScopeProvider} />
                )}
                {activeTab === "cicd" && <CiCdTabSkeleton section={activeCiCdSection} />}
                {activeTab === "sessions" && (
                  <SessionsTabSkeleton kind={activeSessionKind} />
                )}
                {activeTab === "integrations" && <IntegrationsTabSkeleton />}
              </VStack>
            </VStack>
          </LayoutContent>
        }
      />
    </VStack>
  );
}

function InternalAppDetailRouteSkeletonInner() {
  const searchParams = useSearchParams();
  return (
    <InternalAppDetailSkeleton
      tab={searchParams.get("tab") ?? undefined}
      cicdSection={searchParams.get("section") ?? undefined}
      scopeProvider={searchParams.get("provider") ?? undefined}
      integrationSection={searchParams.get("sub") ?? undefined}
      sessionKind={searchParams.get("kind") ?? undefined}
    />
  );
}

export function InternalAppDetailRouteSkeleton() {
  return (
    <Suspense fallback={<InternalAppDetailSkeleton />}>
      <InternalAppDetailRouteSkeletonInner />
    </Suspense>
  );
}

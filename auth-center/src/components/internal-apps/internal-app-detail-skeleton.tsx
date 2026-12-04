"use client";

import { Fragment, Suspense, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import "@/components/internal-apps/internal-apps.css";

type DetailTab = "config" | "scopes" | "cicd" | "integrations";
type CiCdSection = "pipeline" | "history" | "settings";

const TAB_PLACEHOLDERS: ReadonlyArray<{ value: DetailTab; width: number }> = [
  { value: "config", width: 60 },
  { value: "scopes", width: 60 },
  { value: "cicd", width: 44 },
  { value: "integrations", width: 74 },
];

function normalizeTab(tab?: string): DetailTab {
  if (tab === "scopes" || tab === "cicd" || tab === "integrations") return tab;
  return "config";
}

function normalizeCiCdSection(section?: string): CiCdSection {
  if (section === "history" || section === "settings") return section;
  return "pipeline";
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

function SwitchRowSkeleton({
  titleWidth,
  descriptionWidth,
  index,
}: {
  titleWidth: number;
  descriptionWidth: number | string;
  index: number;
}) {
  return (
    <HStack gap={3} vAlign="start">
      <Skeleton width={32} height={20} radius="rounded" index={index} />
      <VStack gap={1} style={{ flex: 1, minInlineSize: 0 }}>
        <Skeleton width={titleWidth} height={16} radius={1} index={index} />
        <Skeleton width={descriptionWidth} height={14} radius={1} index={index + 1} />
      </VStack>
    </HStack>
  );
}

function ConfigTabSkeleton() {
  return (
    <div className="internal-app-two-pane">
      <VStack gap={5} style={{ minInlineSize: 0 }}>
        <Card padding={5}>
          <VStack gap={5}>
            <VStack gap={4}>
              <Skeleton width={80} height={24} radius={1} index={15} />
              <div className="internal-app-two-col">
                <FieldSkeleton labelWidth={72} index={16} />
                <FieldSkeleton labelWidth={112} index={18} />
              </div>
              <SwitchRowSkeleton titleWidth={148} descriptionWidth="72%" index={20} />
              <SwitchRowSkeleton titleWidth={196} descriptionWidth="66%" index={22} />
            </VStack>

            <Divider />

            <VStack gap={4}>
              <Skeleton width={80} height={24} radius={1} index={24} />
              <FieldSkeleton labelWidth={136} index={25} />
              <div className="internal-app-two-col">
                <FieldSkeleton labelWidth={88} index={27} />
                <FieldSkeleton labelWidth={112} index={29} />
              </div>
            </VStack>

            <Divider />

            <VStack gap={4}>
              <Skeleton width={80} height={24} radius={1} index={31} />
              <VStack gap={2}>
                <VStack gap={1}>
                  <Skeleton width={140} height={14} radius={1} index={32} />
                  <Skeleton width={220} height={14} radius={1} index={33} />
                </VStack>
                <Skeleton width="100%" height={36} radius={2} index={34} />
                <Skeleton width={120} height={36} radius={2} index={35} />
              </VStack>
            </VStack>
          </VStack>
        </Card>

        <Skeleton width={92} height={36} radius={2} index={36} />
      </VStack>

      <VStack gap={4}>
        <Card padding={5}>
          <VStack gap={4}>
            <Skeleton width={120} height={24} radius={1} index={16} />
            <VStack gap={1.5}>
              <Skeleton width={112} height={14} radius={1} index={17} />
              <Skeleton width={168} height={22} radius={1} index={18} />
            </VStack>
            <Skeleton width="100%" height={76} radius={2} index={19} />
          </VStack>
        </Card>

        <Card padding={5}>
          <VStack gap={4}>
            <Skeleton width={112} height={24} radius={1} index={20} />
            <VStack gap={3}>
              {[21, 23, 25, 27, 29].map((idx, rowIndex) => (
                <VStack key={idx} gap={3}>
                  {rowIndex > 0 && <Divider />}
                  <VStack gap={1}>
                    <Skeleton width={96} height={14} radius={1} index={idx} />
                    <Skeleton width="88%" height={20} radius={1} index={idx + 1} />
                  </VStack>
                </VStack>
              ))}
            </VStack>
          </VStack>
        </Card>

        <Card padding={5}>
          <VStack gap={3}>
            <Skeleton width={88} height={24} radius={1} index={31} />
            <VStack gap={1.5}>
              <Skeleton width="94%" height={14} radius={1} index={32} />
              <Skeleton width="72%" height={14} radius={1} index={33} />
            </VStack>
            <Skeleton width={96} height={32} radius={2} index={34} />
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
        <HStack gap={2} vAlign="center">
          <Skeleton width={88} height={30} radius={2} index={index + 5} />
          {actionCount === 2 && (
            <Skeleton width={88} height={30} radius={2} index={index + 6} />
          )}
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
          <Skeleton width={84} height={32} radius={2} index={18} />
          <Skeleton width={96} height={32} radius={2} index={19} />
          <Skeleton width={76} height={32} radius={2} index={20} />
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

function ReleaseStageCardSkeleton({ index }: { index: number }) {
  return (
    <Card padding={5}>
      <VStack gap={4}>
        <HStack gap={3} vAlign="start" hAlign="between" wrap="wrap">
          <VStack gap={1}>
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Skeleton width={220} height={18} radius={1} index={index} />
              <Skeleton width={48} height={22} radius="rounded" index={index + 1} />
            </HStack>
            <Skeleton width={260} height={14} radius={1} index={index + 2} />
          </VStack>
          <Skeleton width={116} height={32} radius={2} index={index + 3} />
        </HStack>

        <Skeleton width="100%" height={3} radius="rounded" index={index + 4} />

        <div className="internal-app-stage-steps">
          {[0, 1, 2, 3, 4, 5, 6].map((step) => (
            <HStack key={step} gap={1.5} vAlign="center">
              <Skeleton width={16} height={16} radius="rounded" index={index + 5 + step} />
              <Skeleton width={56} height={14} radius={1} index={index + 5 + step} />
            </HStack>
          ))}
        </div>
      </VStack>
    </Card>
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

      {section === "pipeline" && (
        <VStack gap={5} style={{ minInlineSize: 0 }}>
          <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
            <VStack gap={0.5}>
              <Skeleton width={88} height={24} radius={1} index={18} />
              <Skeleton width={280} height={16} radius={1} index={19} />
            </VStack>
            <Skeleton width={100} height={36} radius={2} index={20} />
          </HStack>

          <div className="internal-app-stage-card">
            <VStack gap={3}>
              <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
                <Skeleton width={136} height={20} radius={1} index={21} />
                <Skeleton width={56} height={22} radius="rounded" index={22} />
              </HStack>
              <VStack gap={1}>
                <Skeleton width={180} height={14} radius={1} index={23} />
                <Skeleton width={210} height={16} radius={1} index={24} />
                <Skeleton width={160} height={14} radius={1} index={25} />
              </VStack>
            </VStack>

            <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
              <Skeleton width={120} height={20} radius="rounded" index={26} />
              <Skeleton width={96} height={32} radius={2} index={27} />
            </HStack>
          </div>

          <ReleaseStageCardSkeleton index={28} />
        </VStack>
      )}

      {section === "history" && (
        <VStack gap={5} style={{ minInlineSize: 0 }}>
          <ReleaseStageCardSkeleton index={18} />
          <Card padding={0}>
            {[30, 35, 40].map((idx, rowIndex) => (
              <Fragment key={idx}>
                {rowIndex > 0 && <Divider />}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "var(--spacing-2)",
                    padding: "var(--spacing-4) var(--spacing-5)",
                  }}
                >
                  <VStack gap={1.5} style={{ flex: 1, minInlineSize: 0 }}>
                    <HStack gap={2} vAlign="center" wrap="wrap">
                      <Skeleton width={56} height={20} radius={1} index={idx} />
                      <Skeleton width={200} height={18} radius={1} index={idx + 1} />
                      <Skeleton width={48} height={20} radius="rounded" index={idx + 2} />
                    </HStack>
                    <Skeleton width={260} height={14} radius={1} index={idx + 3} />
                  </VStack>
                  {rowIndex > 0 && <Skeleton width={56} height={30} radius={2} index={idx + 4} />}
                </div>
              </Fragment>
            ))}
          </Card>
        </VStack>
      )}

      {section === "settings" && (
        <VStack gap={5} style={{ minInlineSize: 0 }}>
          <Card padding={5}>
            <VStack gap={5}>
              <VStack gap={1}>
                <Skeleton width={144} height={24} radius={1} index={18} />
                <Skeleton width={290} height={16} radius={1} index={19} />
              </VStack>

              <VStack gap={4}>
                <FieldSkeleton labelWidth={64} index={20} />
                <div className="internal-app-two-col">
                  <FieldSkeleton labelWidth={64} index={22} />
                  <FieldSkeleton labelWidth={104} index={24} />
                </div>
                <HStack gap={2} vAlign="end">
                  <StackItem size="fill" style={{ minInlineSize: 0 }}>
                    <FieldSkeleton labelWidth={112} index={26} />
                  </StackItem>
                  <Skeleton width={36} height={36} radius={2} index={28} />
                </HStack>
                <HStack gap={2} vAlign="end">
                  <StackItem size="fill" style={{ minInlineSize: 0 }}>
                    <FieldSkeleton labelWidth={112} index={29} />
                  </StackItem>
                  <Skeleton width={60} height={36} radius={2} index={31} />
                  <Skeleton width={36} height={36} radius={2} index={32} />
                </HStack>
              </VStack>

              <Divider />

              <VStack gap={3}>
                <SwitchRowSkeleton titleWidth={168} descriptionWidth="70%" index={33} />
                <SwitchRowSkeleton titleWidth={184} descriptionWidth="62%" index={35} />
                <SwitchRowSkeleton titleWidth={144} descriptionWidth="68%" index={37} />
              </VStack>

              <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
                <Skeleton width={168} height={16} radius={1} index={39} />
                <HStack gap={2} wrap="wrap">
                  <Skeleton width={112} height={36} radius={2} index={40} />
                  <Skeleton width={92} height={36} radius={2} index={41} />
                </HStack>
              </HStack>
            </VStack>
          </Card>
        </VStack>
      )}
    </div>
  );
}

function IntegrationsTabSkeleton() {
  return (
    <div className="internal-app-split-even">
      <VStack gap={4} style={{ minInlineSize: 0 }}>
        <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
          <VStack gap={0.5}>
            <Skeleton width={120} height={24} radius={1} index={15} />
            <Skeleton width={260} height={16} radius={1} index={16} />
          </VStack>
          <Skeleton width={104} height={36} radius={2} index={17} />
        </HStack>

        <VStack gap={3}>
          {[18, 25].map((idx) => (
            <Card key={idx} padding={4}>
              <VStack gap={3}>
                <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
                  <HStack gap={2} vAlign="center" wrap="wrap">
                    <Skeleton width={16} height={16} radius={1} index={idx} />
                    <Skeleton width={156} height={18} radius={1} index={idx + 1} />
                    <Skeleton width={68} height={20} radius="rounded" index={idx + 2} />
                    <Skeleton width={88} height={16} radius={1} index={idx + 3} />
                  </HStack>
                  <Skeleton width={56} height={28} radius={2} index={idx + 4} />
                </HStack>

                <div className="internal-app-surface-box">
                  <Skeleton width="76%" height={18} radius={1} index={idx + 5} />
                </div>

                <HStack gap={3} wrap="wrap">
                  <Skeleton width={180} height={14} radius={1} index={idx + 6} />
                  <Skeleton width={136} height={14} radius={1} index={idx + 7} />
                </HStack>
              </VStack>
            </Card>
          ))}
        </VStack>
      </VStack>

      <VStack gap={4} style={{ minInlineSize: 0 }}>
        <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
          <VStack gap={0.5}>
            <Skeleton width={120} height={24} radius={1} index={20} />
            <Skeleton width={240} height={16} radius={1} index={21} />
          </VStack>
          <Skeleton width={280} height={32} radius={2} index={22} />
        </HStack>

        <Skeleton width="100%" height={320} radius={2} index={23} />
      </VStack>
    </div>
  );
}

export function InternalAppDetailSkeleton({
  header,
  tab,
  cicdSection,
  scopeProvider,
}: {
  header?: ReactNode;
  tab?: string;
  cicdSection?: string;
  scopeProvider?: string;
}) {
  const activeTab = normalizeTab(tab);
  const activeCiCdSection = normalizeCiCdSection(cicdSection);
  const activeScopeProvider = scopeProvider?.trim() || "all";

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
                    <Skeleton width={76} height={24} radius="rounded" index={2} />
                    <Skeleton width={84} height={22} radius="rounded" index={3} />
                  </HStack>
                  <Skeleton width="68%" height={18} radius={1} index={4} />
                </VStack>

                <div className="internal-app-meta-strip">
                  <div className="internal-app-meta-item">
                    <Skeleton width={56} height={14} radius={1} index={5} />
                    <Skeleton width={140} height={22} radius={1} index={6} />
                  </div>
                  <div className="internal-app-meta-item">
                    <Skeleton width={56} height={14} radius={1} index={7} />
                    <Skeleton width={100} height={22} radius={1} index={8} />
                  </div>
                  <div className="internal-app-meta-item">
                    <Skeleton width={56} height={14} radius={1} index={9} />
                    <Skeleton width={220} height={22} radius={1} index={10} />
                  </div>
                </div>
              </VStack>

              <VStack gap={5}>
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

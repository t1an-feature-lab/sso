"use client";

import { useRef, type CSSProperties, type ReactNode, type SVGProps } from "react";
import { usePathname } from "next/navigation";
import { AppShell } from "@astryxdesign/core/AppShell";
import { Badge } from "@astryxdesign/core/Badge";
import { Divider } from "@astryxdesign/core/Divider";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Layout, LayoutContent, LayoutPanel } from "@astryxdesign/core/Layout";
import { Link } from "@astryxdesign/core/Link";
import { Outline, useOutlineFromDOM } from "@astryxdesign/core/Outline";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import {
  SideNav,
  SideNavHeading,
  SideNavItem,
  SideNavSection,
} from "@astryxdesign/core/SideNav";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Tooltip } from "@astryxdesign/core/Tooltip";
import { useMediaQuery } from "@astryxdesign/core/hooks";
import { useColorMode } from "@/app/providers";

const outlinePanel: CSSProperties = {
  position: "sticky",
  top: 24,
  alignSelf: "start",
  paddingBlockStart: 72,
};

function BookIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
    </svg>
  );
}

function KeyIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="8" cy="8" r="5" />
      <path d="m11.5 11.5 9 9M16 16l3-3M19 19l2-2" />
    </svg>
  );
}

function ShieldIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3 4 6.5v5.2c0 4.6 3.4 8.7 8 9.8 4.6-1.1 8-5.2 8-9.8V6.5L12 3Z" />
      <path d="m9.5 12 1.7 1.7 3.5-3.5" />
    </svg>
  );
}

function FileCodeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
      <path d="M14 2v6h6" />
      <path d="m10 13-2 2 2 2" />
      <path d="m14 13 2 2-2 2" />
    </svg>
  );
}

function ApplicationsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  );
}

function SunIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

function MoonIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
}

function MonitorIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </svg>
  );
}

function AuthCenterBrandIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <path
        d="M12 2 3.75 5v6c0 5.05 3.52 9.45 8.25 10.5 4.73-1.05 8.25-5.45 8.25-10.5V5L12 2Z"
        fill="var(--color-accent)"
      />
      <circle cx="12" cy="9.6" r="2.25" fill="var(--color-on-accent)" />
      <path
        d="M10.85 11.2h2.3l.4 4.1h-3.1l.4-4.1Z"
        fill="var(--color-on-accent)"
      />
    </svg>
  );
}

type DocPageItem = {
  href: string;
  label: string;
  icon: (props: SVGProps<SVGSVGElement>) => ReactNode;
  badge?: string;
};

type DocSection = {
  id: string;
  title: string;
  items: readonly DocPageItem[];
};

const docSections: readonly DocSection[] = [
  {
    id: "oauth-oidc",
    title: "OAuth / OIDC 接入",
    items: [
      { href: "/docs/oauth-oidc", label: "快速开始", icon: BookIcon },
      { href: "/docs/oauth-oidc/oauth", label: "OAuth 2.0", icon: KeyIcon },
      { href: "/docs/oauth-oidc/oidc", label: "OpenID Connect", icon: ShieldIcon },
      { href: "/docs/oauth-oidc/reference", label: "接口、权限与错误码", icon: FileCodeIcon },
    ],
  },
  {
    id: "internal-apps",
    title: "内部应用接入",
    items: [
      { href: "/docs/internal-apps", label: "快速开始", icon: ApplicationsIcon, badge: "待补充" },
    ],
  },
];

export function DocsShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { mode, setMode } = useColorMode();
  const articleRef = useRef<HTMLDivElement>(null);
  const outlineItems = useOutlineFromDOM(articleRef);
  const isNarrow = useMediaQuery("(max-width: 1024px)", true);

  const normalizedPath =
    pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const currentSection = docSections.find((section) =>
    section.items.some((item) => item.href === normalizedPath),
  );
  const sectionPages = currentSection?.items ?? [];
  const currentIndex = sectionPages.findIndex((item) => item.href === normalizedPath);
  const prevPage = currentIndex > 0 ? sectionPages[currentIndex - 1] : null;
  const nextPage =
    currentIndex >= 0 && currentIndex < sectionPages.length - 1
      ? sectionPages[currentIndex + 1]
      : null;

  const themeFooter = (
    <HStack vAlign="center" hAlign="between" width="100%">
      <SegmentedControl
        value={mode}
        onChange={(value) => {
          if (value === "light" || value === "dark" || value === "system") {
            setMode(value);
          }
        }}
        label="切换主题"
        size="sm"
      >
        <Tooltip content="亮色">
          <SegmentedControlItem
            value="light"
            label="亮色"
            isLabelHidden
            icon={<Icon icon={SunIcon} size="sm" />}
          />
        </Tooltip>
        <Tooltip content="暗色">
          <SegmentedControlItem
            value="dark"
            label="暗色"
            isLabelHidden
            icon={<Icon icon={MoonIcon} size="sm" />}
          />
        </Tooltip>
        <Tooltip content="跟随系统">
          <SegmentedControlItem
            value="system"
            label="跟随系统"
            isLabelHidden
            icon={<Icon icon={MonitorIcon} size="sm" />}
          />
        </Tooltip>
      </SegmentedControl>
      <IconButton
        href="/"
        label="返回 Auth Center"
        tooltip="返回 Auth Center"
        variant="ghost"
        size="sm"
        icon={<AuthCenterBrandIcon />}
      />
    </HStack>
  );

  return (
    <AppShell
      variant="section"
      height="fill"
      sideNav={
        <SideNav
          aria-label="Auth Center 接入文档"
          header={<SideNavHeading heading="Auth Center Docs" />}
          footer={themeFooter}
        >
          {docSections.map((section) => (
            <SideNavSection key={section.id} title={section.title}>
              {section.items.map((item) => (
                <SideNavItem
                  key={item.href}
                  href={item.href}
                  label={item.label}
                  icon={item.icon}
                  endContent={item.badge ? <Badge label={item.badge} /> : undefined}
                  isSelected={normalizedPath === item.href}
                />
              ))}
            </SideNavSection>
          ))}
        </SideNav>
      }
    >
      <Layout
        height="auto"
        contentWidth={960}
        end={
          isNarrow || outlineItems.length === 0 ? undefined : (
            <LayoutPanel
              isScrollable={false}
              label="本页目录"
              role="complementary"
              style={outlinePanel}
            >
              <Outline items={outlineItems} label="本页目录" />
            </LayoutPanel>
          )
        }
        content={
          <LayoutContent isScrollable={false} padding={8}>
            <VStack gap={6}>
              {isNarrow && outlineItems.length > 0 && (
                <Outline items={outlineItems} label="本页目录" density="compact" />
              )}
              <article ref={articleRef} className="docs-article">
                {children}
              </article>
              {(prevPage || nextPage) && (
                <>
                  <Divider />
                  <HStack wrap="wrap" gap={4} vAlign="center">
                    <StackItem size="fill">
                      {prevPage ? (
                        <VStack gap={1}>
                          <Text type="supporting" color="secondary">
                            上一篇
                          </Text>
                          <Link
                            href={prevPage.href}
                            isStandalone
                            weight="medium"
                            className="docs-pager-link"
                          >
                            {`← ${prevPage.label}`}
                          </Link>
                        </VStack>
                      ) : null}
                    </StackItem>
                    {nextPage ? (
                      <VStack gap={1} hAlign="end">
                        <Text type="supporting" color="secondary">
                          下一篇
                        </Text>
                        <Link
                          href={nextPage.href}
                          isStandalone
                          weight="medium"
                          className="docs-pager-link"
                        >
                          {`${nextPage.label} →`}
                        </Link>
                      </VStack>
                    ) : null}
                  </HStack>
                </>
              )}
            </VStack>
          </LayoutContent>
        }
      />
    </AppShell>
  );
}

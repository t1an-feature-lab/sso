import type { ReactNode } from "react";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { VStack } from "@astryxdesign/core/VStack";

export function ApplicationFormLayout({
  children,
  contentWidth = 720,
}: {
  children: ReactNode;
  contentWidth?: number;
}) {
  return (
    <VStack as="main" minHeight="100dvh">
      <Layout height="auto" contentWidth={contentWidth}>
        <LayoutContent isScrollable={false}>{children}</LayoutContent>
      </Layout>
    </VStack>
  );
}

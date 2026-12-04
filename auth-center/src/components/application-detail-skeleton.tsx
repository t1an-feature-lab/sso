"use client";

import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack } from "@astryxdesign/core/HStack";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VStack } from "@astryxdesign/core/VStack";

export function ApplicationDetailSkeleton() {
  return (
    <VStack as="section" gap={4} aria-busy="true" aria-label="正在加载应用详情">
      <HStack gap={3} vAlign="center">
        <Skeleton width={28} height={28} radius={1} index={0} />
        <Divider orientation="vertical" aria-hidden style={{ height: "var(--spacing-5)", flexShrink: 0 }} />
        <Skeleton width={180} height={28} radius={2} index={1} />
      </HStack>

      <VStack gap={2}>
        <HStack gap={5} vAlign="center">
          <Skeleton width={72} height={20} radius={1} index={2} />
          <Skeleton width={72} height={20} radius={1} index={3} />
          <Skeleton width={72} height={20} radius={1} index={4} />
        </HStack>
        <Divider />
      </VStack>

      <VStack gap={6}>
        <Card padding={5}>
          <VStack gap={4}>
            <Skeleton width={110} height={22} radius={1} index={5} />
            <VStack gap={1.5}>
              <Skeleton width={80} height={14} radius={1} index={6} />
              <Skeleton width="65%" height={24} radius={1} index={7} />
            </VStack>
            <VStack gap={1.5}>
              <Skeleton width={96} height={14} radius={1} index={8} />
              <Skeleton width="100%" height={36} radius={2} index={9} />
            </VStack>
          </VStack>
        </Card>

        <VStack gap={4}>
          <Skeleton width={110} height={22} radius={1} index={10} />

          <HStack gap={3} vAlign="center">
            <Skeleton width={48} height={48} radius={2} index={11} />
            <Skeleton width={96} height={32} radius={2} index={12} />
          </HStack>

          {[13, 15, 17].map((idx) => (
            <VStack key={idx} gap={1.5}>
              <Skeleton width={72} height={14} radius={1} index={idx} />
              <Skeleton width="100%" height={36} radius={2} index={idx + 1} />
            </VStack>
          ))}
        </VStack>

        <Skeleton width={96} height={36} radius={2} index={19} />
      </VStack>
    </VStack>
  );
}

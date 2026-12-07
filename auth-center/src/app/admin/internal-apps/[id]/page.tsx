import { Suspense } from "react";
import { InternalAppDetail } from "@/components/internal-apps/internal-app-detail";
import { InternalAppDetailSkeleton } from "@/components/internal-apps/internal-app-detail-skeleton";
import { requireAdmin } from "@/server/auth";

function firstSearchParam(value?: string | string[]): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function InternalAppDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    tab?: string | string[];
    section?: string | string[];
    provider?: string | string[];
    sub?: string | string[];
    kind?: string | string[];
  }>;
}) {
  const user = await requireAdmin();
  const { id } = await params;
  const query = await searchParams;

  return (
    <Suspense
      fallback={
        <InternalAppDetailSkeleton
          tab={firstSearchParam(query.tab)}
          cicdSection={firstSearchParam(query.section)}
          scopeProvider={firstSearchParam(query.provider)}
          integrationSection={firstSearchParam(query.sub)}
          sessionKind={firstSearchParam(query.kind)}
        />
      }
    >
      <InternalAppDetail appId={id} user={user} />
    </Suspense>
  );
}

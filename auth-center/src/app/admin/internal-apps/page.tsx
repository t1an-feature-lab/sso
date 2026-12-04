import { InternalApps } from "@/components/internal-apps";
import { requireAdmin } from "@/server/auth";

export default async function InternalAppsPage() {
  await requireAdmin();
  return <InternalApps />;
}

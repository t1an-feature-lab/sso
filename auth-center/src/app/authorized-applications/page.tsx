import { applicationIdenticon } from '@/common/application-identicon';
import { ConsoleShell } from '@/components/app-shell';
import { AuthorizedApplications } from '@/components/authorized-applications';
import { PageHeading } from '@/components/page-heading';
import { requireUser } from '@/server/auth';
import { db } from '@/server/db';

export const metadata = { title: '已授权应用 · Auth Center' };

export default async function AuthorizedApplicationsPage() {
  const user = await requireUser('/authorized-applications');
  const authorizations = await db.userApplicationAuthorization.findMany({
    where: { userId: user.id },
    select: {
      id: true, scopes: true, authorizedAt: true,
      application: { select: { id: true, name: true, logoUpdatedAt: true } },
    },
    orderBy: [{ authorizedAt: 'desc' }, { id: 'asc' }],
  });
  const applications = authorizations.map(({ application, authorizedAt, ...authorization }) => ({
    ...authorization,
    name: application.name,
    logoUrl: application.logoUpdatedAt
      ? `/api/applications/${application.id}/logo?v=${application.logoUpdatedAt.getTime()}`
      : applicationIdenticon(application.id),
    authorizedAt: authorizedAt.toISOString(),
  }));

  return (
    <ConsoleShell user={user}>
      <PageHeading title="已授权应用" />
      <AuthorizedApplications applications={applications} />
    </ConsoleShell>
  );
}

'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import type { PublicUser } from '@/common/types';
import { ConsoleShell } from '@/components/app-shell';
import { ApplicationFormLayout } from '@/components/application-form-layout';

export function AdminFrame({ user, children }: { user: PublicUser; children: ReactNode }) {
  const pathname = usePathname();
  const segments = pathname.split('/').filter(Boolean);
  // 新增和详情保持独立表单页，列表和其他后台页面继续使用侧栏
  const isOAuthApplicationForm = segments[0] === 'admin' && segments[1] === 'applications' && segments.length === 3;
  const isInternalAppDetail = segments[0] === 'admin' && segments[1] === 'internal-apps' && segments.length === 3;

  if (isOAuthApplicationForm) return <ApplicationFormLayout>{children}</ApplicationFormLayout>;
  if (isInternalAppDetail) return <>{children}</>;
  return <ConsoleShell user={user} admin>{children}</ConsoleShell>;
}

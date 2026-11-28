import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { requireAdmin } from '@/server/auth';
import { AdminFrame } from './admin-frame';

export const metadata: Metadata = {
  title: 'Auth Center Admin',
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireAdmin();
  return <AdminFrame user={user}>{children}</AdminFrame>;
}

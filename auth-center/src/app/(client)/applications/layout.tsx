import type { ReactNode } from 'react';
import { ApplicationFormLayout } from '@/components/application-form-layout';

export default function ClientApplicationLayout({ children }: { children: ReactNode }) {
  return <ApplicationFormLayout>{children}</ApplicationFormLayout>;
}

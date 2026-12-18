import type { Metadata } from 'next';
import { requireStaff } from '@/lib/server-api';
import { AdminNav } from '@/components/admin/nav';
import { t } from '@/i18n';

export const metadata: Metadata = { title: t.nav.admin.title, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await requireStaff('/admin');
  return (
    <div data-admin className="lg:grid lg:grid-cols-[14rem_1fr] lg:gap-8">
      <aside className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto lg:rounded-[2rem] lg:bg-ink lg:p-3">
        <p className="eyebrow mb-2 hidden px-3 pt-2 text-terracotta-300 lg:block">{t.nav.admin.title}</p>
        <AdminNav permissions={me.permissions} />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

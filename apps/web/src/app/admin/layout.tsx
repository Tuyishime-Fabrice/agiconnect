import type { Metadata } from 'next';
import { requireStaff } from '@/lib/server-api';
import { AdminNav } from '@/components/admin/nav';
import { t } from '@/i18n';

export const metadata: Metadata = { title: t.nav.admin.title, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await requireStaff('/admin');
  return (
    <div data-admin className="lg:grid lg:grid-cols-[13rem_1fr] lg:gap-6">
      <aside className="lg:sticky lg:top-20 lg:self-start">
        <p className="mb-2 hidden text-xs font-bold uppercase tracking-wide text-slate-500 lg:block">{t.nav.admin.title}</p>
        <AdminNav permissions={me.permissions} />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

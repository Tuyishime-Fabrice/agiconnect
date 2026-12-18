import Link from 'next/link';
import { t } from '@/i18n';
import { StateScreen } from '@/components/state-screen';

export default function NotFound() {
  const n = t.nav.public;
  const links = [
    { href: '/opportunities', label: n.opportunities },
    { href: '/events', label: n.events },
    { href: '/membership', label: n.membership },
    { href: '/contact', label: n.contact },
  ];
  return (
    <StateScreen
      code={t.common.notFoundCode}
      icon="search"
      title={t.common.notFoundTitle}
      body={t.common.notFoundBody}
      actions={
        <Link href="/" className="btn-pill btn-primary">
          {t.common.goHome}
        </Link>
      }
      links={
        <>
          <p className="mb-3 font-semibold text-white">{t.common.findInstead}</p>
          <ul className="flex flex-wrap justify-center gap-2 md:justify-start">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-4 font-semibold text-white no-underline hover:bg-white/10 hover:text-white hover:no-underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </>
      }
    />
  );
}

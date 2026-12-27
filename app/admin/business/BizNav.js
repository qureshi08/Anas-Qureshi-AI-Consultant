'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
const TABS = [
  { href: '/admin/business', label: 'Today' },
  { href: '/admin/business/clients', label: 'Clients' },
  { href: '/admin/business/invoices', label: 'Invoices' },
  { href: '/admin/business/money', label: 'Money' },
  { href: '/admin/business/leads', label: 'Leads' },
  { href: '/admin/business/pipeline', label: 'Pipeline' },
  { href: '/admin/business/tasks', label: 'To do' },
];
export default function BizNav() {
  const path = usePathname();
  return (
    <nav style={{ display: 'flex', gap: 18, borderBottom: '1px solid var(--line)', marginBottom: 24, flexWrap: 'wrap' }}>
      {TABS.map(t => {
        const active = t.href === '/admin/business' ? path === '/admin/business' : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} style={{
            fontSize: 14, fontWeight: active ? 600 : 500, textDecoration: 'none',
            color: active ? 'var(--ink)' : 'var(--ink3)', padding: '0 0 10px',
            borderBottom: active ? '2px solid var(--accent)' : '2px solid transparent', marginBottom: -1,
          }}>{t.label}</Link>
        );
      })}
    </nav>
  );
}

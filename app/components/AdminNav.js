'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

// Menu relocked 2026-10-11 (Anas: "simple, we have Gulf jobs, startup jobs, and freelance is the
// third priority"). The three tracks of the 60-day lock in priority order, then Inboxes (the
// Gmail connection the one click send depends on, reconnect weekly) and Archive. Since
// 2026-10-27 the Gulf jobs tab opens the referrals-first plan page; the applications board
// (/admin/jobs) is one link from it. Founder videos,
// Inbound, AI chats and Call requests moved under Archive; pages and data are kept.
// Business added 2026-12-27 (Anas: "I want it to act like a whole business now").
// It is first because the clients who pay now outrank the job search.
const TABS = [
  { href: '/admin/business', label: 'Business' },
  { href: '/admin/north-star', label: 'North Star' },
  { href: '/admin/jobs/plan', label: '1. Gulf jobs' },
  { href: '/admin/jobs/startups', label: '2. Startup roles' },
  // Added 2026-11-16 (Anas: "along with the saudi jobs, startup roles, and this one too").
  { href: '/admin/jobs/remote', label: '3. Remote jobs' },
  { href: '/admin/freelance', label: '4. Freelance' },
  { href: '/admin/filer', label: 'Filers' },
  { href: '/admin/inboxes', label: 'Inboxes' },
  { href: '/admin/archive', label: 'Archive' },
];

// Archived tools light up the Archive tab while one of them is open.
const ARCHIVE_PATHS = ['/admin/archive', '/admin/pitches', '/admin/inbound', '/admin/chats', '/admin/calls', '/admin/overview', '/admin/outbound', '/admin/cold-email', '/admin/campaigns', '/admin/compose', '/admin/leads', '/admin/send', '/admin/validator', '/admin/whatsapp-cold', '/admin/playbook', '/admin/map'];

export default function AdminNav() {
  const pathname = usePathname();
  return (
    <nav style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 28, background: 'rgba(0,0,0,.05)', borderRadius: 14, padding: 4, width: 'fit-content', maxWidth: '100%' }}>
      {TABS.map(tab => {
        const active = tab.href === '/admin/archive'
          ? ARCHIVE_PATHS.some(p => pathname.startsWith(p))
          : tab.href === '/admin/jobs/plan'
            ? pathname.startsWith('/admin/jobs') && !pathname.startsWith('/admin/jobs/startups') && !pathname.startsWith('/admin/jobs/remote')
            : pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            style={{
              fontSize: 13,
              fontWeight: active ? 600 : 500,
              letterSpacing: '-.01em',
              textDecoration: 'none',
              padding: '7px 14px',
              borderRadius: 10,
              color: 'var(--ink)',
              background: active ? '#fff' : 'transparent',
              boxShadow: active ? '0 1px 3px rgba(0,0,0,.12)' : 'none',
              transition: 'background .2s',
            }}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

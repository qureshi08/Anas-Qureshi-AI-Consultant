import { createClient } from '../../lib/supabase/server';
import LogoutButton from '../components/LogoutButton';
import AdminNav from '../components/AdminNav';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <main style={{ maxWidth: 1100, margin: '0 auto', padding: '36px 24px 96px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--line)', paddingBottom: 16, marginBottom: 24 }}>
        <div>
          <div className="tag">Anas Qureshi · HQ</div>
          <h1 style={{ fontWeight: 700, fontSize: 40, color: 'var(--ink)', lineHeight: 1.05, letterSpacing: '-.035em', marginTop: 4 }}>Your pipeline.</h1>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 12, color: 'var(--ink3)', marginBottom: 8 }}>{user?.email}</div>
          <LogoutButton />
        </div>
      </div>

      <AdminNav />

      {children}
    </main>
  );
}

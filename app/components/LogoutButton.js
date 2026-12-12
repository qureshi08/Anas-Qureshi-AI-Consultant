'use client';

import { useRouter } from 'next/navigation';
import { createClient } from '../../lib/supabase/client';

export default function LogoutButton() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        const supabase = createClient();
        await supabase.auth.signOut();
        router.push('/login');
        router.refresh();
      }}
      style={{
        background: 'rgba(0,0,0,.05)', border: 0, borderRadius: 980,
        padding: '7px 15px', fontSize: 13, fontWeight: 500,
        cursor: 'pointer', color: 'var(--accent)',
      }}
    >
      Log out
    </button>
  );
}

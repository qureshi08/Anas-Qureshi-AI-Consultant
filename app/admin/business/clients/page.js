// /admin/business/clients — every client, what they are worth and what has landed.
import Link from 'next/link';
import { createAdminClient } from '../../../../lib/supabase/admin';
import Chip from '../Chip';
import { big, day, pkr, S, CURRENCIES } from '../ui';
import Help from '../Help';
import { saveClient } from '../actions';

export const dynamic = 'force-dynamic';

export default async function Clients() {
  const db = createAdminClient();
  const [{ data: clients }, { data: projects }, { data: payments }] = await Promise.all([
    db.from('biz_clients').select('*').order('status').order('created_at'),
    db.from('biz_projects').select('*'),
    db.from('biz_payments').select('*'),
  ]);
  return (
    <div>
      <h2 style={S.h2}>Clients<Help k="clients" /></h2>
      <p style={S.sub}>Everyone who pays, what they signed for and what has actually landed.</p>

      <div style={{ display: 'grid', gap: 12, marginBottom: 24 }}>
        {(clients || []).map(c => {
          const ps = (projects || []).filter(p => p.client_id === c.id);
          const signed = ps.reduce((t, p) => t + Number(p.contract_value || 0), 0);
          const got = (payments || []).filter(p => p.client_id === c.id).reduce((t, p) => t + pkr(p), 0);
          return (
            <Link key={c.id} href={`/admin/business/clients/${c.id}`} style={{ ...S.card, textDecoration: 'none', color: 'var(--ink)', display: 'block' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <b style={{ fontSize: 19, letterSpacing: '-.02em' }}>{c.name}</b><Chip>{c.status}</Chip>
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--ink3)', marginTop: 3 }}>
                    {[c.contact_name, c.country, c.source && `via ${c.source}`, c.started_on && `since ${day(c.started_on)}`].filter(Boolean).join(' · ')}
                  </div>
                  <div style={{ fontSize: 13, marginTop: 8 }}>{ps.map(p => p.name).join(' · ') || 'No project yet'}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 20, fontWeight: 700, color: got ? 'var(--forest)' : 'var(--ink3)' }}>{big(got)}</div>
                  <div style={{ fontSize: 11, color: 'var(--grey)' }}>received</div>
                  <div style={{ fontSize: 13, marginTop: 6 }}>{big(signed)} signed</div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <details style={S.card}>
        <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Add a client</summary>
        <form action={saveClient} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10, marginTop: 14 }}>
          <label><span style={S.label}>Name</span><input name="name" required style={S.input} /></label>
          <label><span style={S.label}>Legal name for invoices<Help k="legal name for invoices" /></span><input name="legal_name" style={S.input} /></label>
          <label><span style={S.label}>Contact</span><input name="contact_name" style={S.input} /></label>
          <label><span style={S.label}>Email</span><input name="contact_email" type="email" style={S.input} /></label>
          <label><span style={S.label}>WhatsApp</span><input name="contact_whatsapp" style={S.input} /></label>
          <label><span style={S.label}>Country</span><input name="country" defaultValue="Pakistan" style={S.input} /></label>
          <label><span style={S.label}>Currency</span><select name="currency" style={S.input}>{CURRENCIES.map(c => <option key={c}>{c}</option>)}</select></label>
          <label><span style={S.label}>How they came</span><input name="source" placeholder="friend, referral, instagram" style={S.input} /></label>
          <label><span style={S.label}>Started on</span><input name="started_on" type="date" style={S.input} /></label>
          <label style={{ gridColumn: '1 / -1' }}><span style={S.label}>Notes</span><textarea name="notes" rows={2} style={S.input} /></label>
          <div style={{ gridColumn: '1 / -1' }}><button className="btn" type="submit">Add client</button></div>
        </form>
      </details>
    </div>
  );
}

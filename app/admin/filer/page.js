// /admin/filer: every /filer intake chat, newest first, with the gathered details,
// the full conversation and the uploaded documents (signed links, valid 1 hour).
// The admin layout + middleware already restrict /admin to allowed admins.
import { createAdminClient } from '../../../lib/supabase/admin';
import { setFilerStatus, deleteFiler, deleteEmptyFilers } from './actions';
import ConfirmButton from './ConfirmButton';

export const dynamic = 'force-dynamic';
const STATUSES = ['in_progress', 'complete', 'filed', 'paid', 'dropped'];
const LABEL = {
  name: 'Name', whatsapp: 'WhatsApp', ig_handle: 'Instagram', city: 'City', case_type: 'Case', employer_or_work: 'Employer / work',
  years_to_file: 'Years to file', filed_before: 'Filed before', has_iris_account: 'IRIS account', income_annual: 'Income (year)',
  tax_already_deducted: 'Tax already cut', other_income: 'Other income', bank_accounts: 'Bank accounts', property: 'Property',
  vehicles: 'Vehicles', gold_cash_investments: 'Gold, cash, investments', loans: 'Loans', household_expense_monthly: 'Household spend (month)',
  dependents: 'Dependents', documents_promised: 'Documents promised', notes: 'Notes',
};

export default async function FilerAdmin() {
  const admin = createAdminClient();
  const { data: intakes } = await admin.from('filer_intakes').select('*').order('updated_at', { ascending: false }).limit(100);
  const all = intakes || [];
  const allIds = all.map(i => i.id);
  const { data: real } = allIds.length
    ? await admin.from('filer_messages').select('intake_id').in('intake_id', allIds).in('role', ['user', 'file'])
    : { data: [] };
  const replied = new Set((real || []).map(r => r.intake_id));
  // Only chats where the person actually typed or attached something. Opens with no reply are counted, not listed.
  const list = all.filter(i => replied.has(i.id));
  const empty = all.length - list.length;
  const ids = list.map(i => i.id);
  const [{ data: msgs }, { data: files }] = ids.length
    ? await Promise.all([
        admin.from('filer_messages').select('*').in('intake_id', ids).order('id'),
        admin.from('filer_files').select('*').in('intake_id', ids).order('id'),
      ])
    : [{ data: [] }, { data: [] }];
  const signed = {};
  for (const f of files || []) {
    const { data } = await admin.storage.from('filer-docs').createSignedUrl(f.path, 3600);
    signed[f.id] = data?.signedUrl;
  }
  const fmt = d => new Date(d).toLocaleString('en-GB', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const show = v => Array.isArray(v) ? v.join('; ') : String(v);
  const wa = n => { const d = String(n || '').replace(/\D/g, '').replace(/^0/, '92'); return d.length >= 11 ? `https://wa.me/${d}` : null; };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, margin: 0 }}>Filer intakes</h2>
        <span className="mono" style={{ fontSize: 12 }}>Link to send: https://anas-qureshi-ai-consultant.vercel.app/filer</span>
      </div>
      {!!empty && (
        <form action={deleteEmptyFilers} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, fontSize: 14, color: 'var(--ink3)' }}>
          <span>{empty} opened the chat but never replied.</span>
          <ConfirmButton className="btn ghost" message={`Delete the ${empty} empty chats?`}>Delete empty</ConfirmButton>
        </form>
      )}
      {!list.length && <p>No intakes yet.</p>}
      <div style={{ display: 'grid', gap: 14 }}>
        {list.map(i => {
          const m = (msgs || []).filter(x => x.intake_id === i.id);
          const fs = (files || []).filter(x => x.intake_id === i.id);
          const link = wa(i.whatsapp);
          return (
            <details key={i.id} className="card" style={{ padding: 14 }} open={i.status === 'complete'}>
              <summary style={{ cursor: 'pointer', listStyle: 'none' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                  <b style={{ fontSize: 18 }}>{i.name || 'No name yet'} {i.case_type ? `· ${i.case_type}` : ''}</b>
                  <span className="mono" style={{ fontSize: 11 }}>{i.status} · {fs.length} files · {m.length} msgs · {fmt(i.updated_at)}</span>
                </div>
              </summary>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '10px 0' }}>
                {link && <a href={link} target="_blank" rel="noreferrer" className="btn">WhatsApp {i.whatsapp}</a>}
                {i.ig_handle
                  ? <a href={`https://instagram.com/${i.ig_handle}`} target="_blank" rel="noreferrer" className="btn ghost">Instagram @{i.ig_handle}</a>
                  : <span className="chip">Instagram not given</span>}
                <form action={setFilerStatus} style={{ display: 'flex', gap: 6 }}>
                  <input type="hidden" name="id" value={i.id} />
                  <select name="status" defaultValue={i.status}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
                  <button className="btn" type="submit">Save</button>
                </form>
                <form action={deleteFiler}>
                  <input type="hidden" name="id" value={i.id} />
                  <ConfirmButton className="btn ghost" message={`Delete ${i.name || 'this chat'} and its documents? This cannot be undone.`}>Delete</ConfirmButton>
                </form>
              </div>
              {i.summary && <p style={{ background: '#e3f5ea', padding: 10, borderRadius: 8, whiteSpace: 'pre-wrap' }}>{i.summary}</p>}
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, marginBottom: 12 }}>
                <tbody>
                  {Object.entries(i.data || {}).map(([k, v]) => (
                    <tr key={k} style={{ borderBottom: '1px solid var(--line)' }}>
                      <td style={{ padding: '5px 8px', fontWeight: 700, width: 200, verticalAlign: 'top' }}>{LABEL[k] || k}</td>
                      <td style={{ padding: '5px 8px' }} dir="auto">{show(v)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!!fs.length && (
                <div style={{ marginBottom: 12 }}>
                  <b>Documents</b>
                  <ul>{fs.map(f => <li key={f.id}><a href={signed[f.id]} target="_blank" rel="noreferrer">{f.file_name}</a> <span className="mono" style={{ fontSize: 11 }}>{f.size ? `${Math.round(f.size / 1024)} KB` : ''} · {fmt(f.created_at)}</span></li>)}</ul>
                </div>
              )}
              <details>
                <summary style={{ cursor: 'pointer' }}>Full conversation</summary>
                <div style={{ display: 'grid', gap: 6, marginTop: 8 }}>
                  {m.map(x => (
                    <div key={x.id} dir="auto" style={{ justifySelf: x.role === 'assistant' ? 'start' : 'end', maxWidth: '80%', background: x.role === 'assistant' ? '#f3f3ee' : x.role === 'file' ? '#e3f5ea' : '#fff3c4', padding: '7px 10px', borderRadius: 10, whiteSpace: 'pre-wrap', fontSize: 14 }}>
                      {x.role === 'file' ? `📎 ${x.content}` : x.content}
                    </div>
                  ))}
                </div>
              </details>
            </details>
          );
        })}
      </div>
    </div>
  );
}

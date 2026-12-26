// /admin/business/money — the books. Money in, money out, and what was kept, month by month.
// Cash basis on purpose: a row counts on the day it moved, which is also what the tax return needs.
import { createAdminClient } from '../../../../lib/supabase/admin';
import { big, day, money, pkr, S, CURRENCIES, METHODS, EXPENSE_CATEGORIES } from '../ui';
import { addPayment, deletePayment, saveExpense, deleteExpense } from '../actions';

export const dynamic = 'force-dynamic';

export default async function Money({ searchParams }) {
  const db = createAdminClient();
  const year = Number(searchParams?.year) || new Date().getFullYear();
  const from = `${year}-01-01`, to = `${year}-12-31`;
  const [{ data: payments }, { data: expenses }, { data: clients }, { data: projects }] = await Promise.all([
    db.from('biz_payments').select('*, biz_clients(name)').gte('paid_on', from).lte('paid_on', to).order('paid_on', { ascending: false }),
    db.from('biz_expenses').select('*, biz_projects(name)').gte('spent_on', from).lte('spent_on', to).order('spent_on', { ascending: false }),
    db.from('biz_clients').select('id, name, currency').order('name'),
    db.from('biz_projects').select('id, name').order('name'),
  ]);
  const pays = payments || [], exps = expenses || [];
  const inTotal = pays.reduce((t, p) => t + pkr(p), 0);
  const outTotal = exps.reduce((t, e) => t + pkr(e), 0);

  const months = Array.from({ length: 12 }, (_, m) => {
    const key = `${year}-${String(m + 1).padStart(2, '0')}`;
    const i = pays.filter(p => p.paid_on.startsWith(key)).reduce((t, p) => t + pkr(p), 0);
    const o = exps.filter(e => e.spent_on.startsWith(key)).reduce((t, e) => t + pkr(e), 0);
    return { name: new Date(year, m, 1).toLocaleDateString('en-GB', { month: 'short' }), in: i, out: o };
  });
  const peak = Math.max(1, ...months.map(m => Math.max(m.in, m.out)));

  const byCategory = {};
  for (const e of exps) byCategory[e.category] = (byCategory[e.category] || 0) + pkr(e);

  return (
    <div>
      <h2 style={S.h2}>Money</h2>
      <p style={S.sub}>{year}: {big(inTotal)} in, {big(outTotal)} out, {big(inTotal - outTotal)} kept.</p>

      {/* Month bars ---------------------------------------------------- */}
      <div style={{ ...S.card, marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', height: 140 }}>
          {months.map(m => (
            <div key={m.name} style={{ flex: 1, textAlign: 'center' }}>
              <div style={{ display: 'flex', gap: 2, alignItems: 'flex-end', justifyContent: 'center', height: 110 }}>
                <div title={`in ${big(m.in)}`} style={{ width: '42%', height: `${(m.in / peak) * 100}%`, background: 'var(--forest)', borderRadius: '4px 4px 0 0', minHeight: m.in ? 3 : 0 }} />
                <div title={`out ${big(m.out)}`} style={{ width: '42%', height: `${(m.out / peak) * 100}%`, background: 'var(--accent)', borderRadius: '4px 4px 0 0', minHeight: m.out ? 3 : 0 }} />
              </div>
              <div style={{ fontSize: 11, color: 'var(--grey)', marginTop: 6 }}>{m.name}</div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--ink3)', marginTop: 10 }}>
          <span><span style={{ display: 'inline-block', width: 9, height: 9, background: 'var(--forest)', borderRadius: 2, marginRight: 5 }} />in</span>
          <span><span style={{ display: 'inline-block', width: 9, height: 9, background: 'var(--accent)', borderRadius: 2, marginRight: 5 }} />out</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 14 }}>
        {/* Money in -------------------------------------------------- */}
        <section style={S.card}>
          <b style={{ fontSize: 16, display: 'block', marginBottom: 10 }}>Money in</b>
          <form action={addPayment} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: 14 }}>
            <label style={{ flex: '2 1 150px' }}><span style={S.label}>Client</span>
              <select name="client_id" style={S.input}><option value="">None</option>{(clients || []).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label style={{ flex: '1 1 110px' }}><span style={S.label}>Amount</span><input name="amount" required style={S.input} /></label>
            <label style={{ flex: '0 1 90px' }}><span style={S.label}>Currency</span><select name="currency" style={S.input}>{CURRENCIES.map(x => <option key={x}>{x}</option>)}</select></label>
            <label style={{ flex: '0 1 100px' }}><span style={S.label}>To PKR</span><input name="fx_to_pkr" defaultValue="1" style={S.input} /></label>
            <label style={{ flex: '1 1 130px' }}><span style={S.label}>Day</span><input name="paid_on" type="date" style={S.input} /></label>
            <label style={{ flex: '1 1 110px' }}><span style={S.label}>How</span><select name="method" style={S.input}>{METHODS.map(x => <option key={x}>{x}</option>)}</select></label>
            <label style={{ flex: '2 1 140px' }}><span style={S.label}>Reference</span><input name="reference" style={S.input} /></label>
            <button className="btn" type="submit">Record</button>
          </form>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              {!pays.length && <tr><td style={{ ...S.td, color: 'var(--ink3)' }}>Nothing recorded for {year}.</td></tr>}
              {pays.map(p => (
                <tr key={p.id}>
                  <td style={S.td}>{day(p.paid_on)}</td>
                  <td style={S.td}>{p.biz_clients?.name || '—'}<div style={{ fontSize: 12, color: 'var(--ink3)' }}>{[p.method, p.reference].filter(Boolean).join(' · ')}</div></td>
                  <td style={{ ...S.td, ...S.num, color: 'var(--forest)', fontWeight: 600 }}>{money(p.amount, p.currency)}</td>
                  <td style={{ ...S.td, ...S.num }}>
                    <form action={deletePayment}><input type="hidden" name="id" value={p.id} />
                      <button type="submit" style={{ border: 0, background: 'none', color: 'var(--grey)', cursor: 'pointer' }}>×</button></form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Money out ------------------------------------------------- */}
        <section style={S.card}>
          <b style={{ fontSize: 16, display: 'block', marginBottom: 10 }}>Money out</b>
          <form action={saveExpense} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: 14 }}>
            <label style={{ flex: '2 1 160px' }}><span style={S.label}>What for</span><input name="description" required style={S.input} /></label>
            <label style={{ flex: '1 1 120px' }}><span style={S.label}>Category</span><select name="category" style={S.input}>{EXPENSE_CATEGORIES.map(x => <option key={x}>{x}</option>)}</select></label>
            <label style={{ flex: '1 1 120px' }}><span style={S.label}>Vendor</span><input name="vendor" style={S.input} /></label>
            <label style={{ flex: '1 1 110px' }}><span style={S.label}>Amount</span><input name="amount" required style={S.input} /></label>
            <label style={{ flex: '0 1 90px' }}><span style={S.label}>Currency</span><select name="currency" style={S.input}>{CURRENCIES.map(x => <option key={x}>{x}</option>)}</select></label>
            <label style={{ flex: '0 1 100px' }}><span style={S.label}>To PKR</span><input name="fx_to_pkr" defaultValue="1" style={S.input} /></label>
            <label style={{ flex: '1 1 130px' }}><span style={S.label}>Day</span><input name="spent_on" type="date" style={S.input} /></label>
            <label style={{ flex: '2 1 150px' }}><span style={S.label}>Project</span>
              <select name="project_id" style={S.input}><option value="">None</option>{(projects || []).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <label style={{ flex: '0 1 110px', fontSize: 13 }}><span style={S.label}>Bill it on</span><br /><input name="billable" type="checkbox" /></label>
            <button className="btn" type="submit">Record</button>
          </form>
          {!!Object.keys(byCategory).length && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              {Object.entries(byCategory).sort((a, b) => b[1] - a[1]).map(([k, v]) => (
                <span key={k} style={{ fontSize: 12, background: 'var(--paper2)', borderRadius: 999, padding: '4px 10px' }}>{k} {big(v)}</span>
              ))}
            </div>
          )}
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              {!exps.length && <tr><td style={{ ...S.td, color: 'var(--ink3)' }}>Nothing recorded for {year}.</td></tr>}
              {exps.map(e => (
                <tr key={e.id}>
                  <td style={S.td}>{day(e.spent_on)}</td>
                  <td style={S.td}>{e.description}<div style={{ fontSize: 12, color: 'var(--ink3)' }}>{[e.category, e.vendor, e.biz_projects?.name, e.billable && 'billable'].filter(Boolean).join(' · ')}</div></td>
                  <td style={{ ...S.td, ...S.num, fontWeight: 600 }}>{money(e.amount, e.currency)}</td>
                  <td style={{ ...S.td, ...S.num }}>
                    <form action={deleteExpense}><input type="hidden" name="id" value={e.id} />
                      <button type="submit" style={{ border: 0, background: 'none', color: 'var(--grey)', cursor: 'pointer' }}>×</button></form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}

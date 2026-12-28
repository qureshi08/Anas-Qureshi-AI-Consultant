// /admin/business/money — the books. Money in, money out, and what was kept, month by month.
// Cash basis on purpose: a row counts on the day it moved, which is also what the tax return needs.
import { createAdminClient } from '../../../../lib/supabase/admin';
import { big, day, money, pkr, S, CURRENCIES, METHODS, EXPENSE_CATEGORIES, SPLIT, DRAW_LABEL } from '../ui';
import Help from '../Help';
import { addPayment, deletePayment, saveExpense, deleteExpense, addDraw, deleteDraw } from '../actions';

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
  // Draws and reserves are counted over all time, not just this year: tax set aside in December is
  // still held for a return filed the next September, so a year window would make it vanish.
  const { data: draws } = await db.from('biz_draws').select('*').order('happened_on', { ascending: false });
  const dr = draws || [];
  const sum = k => dr.filter(d => d.kind === k).reduce((t, d) => t + pkr(d), 0);
  const allIn = (await db.from('biz_payments').select('amount, fx_to_pkr')).data || [];
  const allOut = (await db.from('biz_expenses').select('amount, fx_to_pkr')).data || [];
  const lifetimeIn = allIn.reduce((t, p) => t + pkr(p), 0);
  const lifetimeOut = allOut.reduce((t, e) => t + pkr(e), 0);
  const profit = lifetimeIn - lifetimeOut;
  const taxHeld = sum('tax_reserve') - sum('tax_paid');
  const floatHeld = sum('operating_reserve') - sum('reserve_spent');
  const drawn = sum('draw');
  const taxOwed = Math.round(lifetimeIn * SPLIT.tax);
  const floatTarget = Math.round(lifetimeIn * SPLIT.reserve);
  const yours = profit - taxHeld - floatHeld - drawn;
  const distributable = profit - taxOwed - floatTarget;
  const drawDue = Math.max(0, Math.round(distributable * SPLIT.draw) - drawn);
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
      <h2 style={S.h2}>Money<Help k="money" /></h2>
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
            <label style={{ flex: '0 1 100px' }}><span style={S.label}>To PKR<Help k="rate to pkr" /></span><input name="fx_to_pkr" defaultValue="1" style={S.input} /></label>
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
            <label style={{ flex: '0 1 100px' }}><span style={S.label}>To PKR<Help k="rate to pkr" /></span><input name="fx_to_pkr" defaultValue="1" style={S.input} /></label>
            <label style={{ flex: '1 1 130px' }}><span style={S.label}>Day</span><input name="spent_on" type="date" style={S.input} /></label>
            <label style={{ flex: '2 1 150px' }}><span style={S.label}>Project</span>
              <select name="project_id" style={S.input}><option value="">None</option>{(projects || []).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <label style={{ flex: '0 1 110px', fontSize: 13 }}><span style={S.label}>Bill it on<Help k="bill it on" /></span><br /><input name="billable" type="checkbox" /></label>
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

      {/* Owner and reserves ------------------------------------------- */}
      <section style={{ ...S.card, marginTop: 16 }}>
        <div style={{ ...S.label, marginBottom: 4, display: 'flex', alignItems: 'center' }}>Yours and the business&rsquo;s<Help k={"yours and the business\u2019s"} /></div>
        <p style={{ fontSize: 13, color: 'var(--ink3)', margin: '0 0 14px', maxWidth: 620 }}>
          Every rupee that comes in is split before anybody gets paid: {Math.round(SPLIT.tax * 100)}% held for tax,
          which was never your money, and {Math.round(SPLIT.reserve * 100)}% kept as a float. What is left is profit,
          and your standing rule takes {Math.round(SPLIT.draw * 100)}% of it. A draw comes out of profit, never out of what a client paid.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 16 }}>
          {[
            { k: 'Taken in, all time', v: lifetimeIn },
            { k: 'Profit so far', v: profit },
            { k: 'Held for tax', v: taxHeld, want: taxOwed, c: 'var(--amber)' },
            { k: 'Float held', v: floatHeld, want: floatTarget },
            { k: 'You have drawn', v: drawn },
            { k: 'Due to you', v: drawDue, c: drawDue > 0 ? 'var(--accent)' : 'var(--grey)' },
            { k: 'Yours to draw', v: yours, c: yours > 0 ? 'var(--forest)' : 'var(--grey)' },
          ].map(t => (
            <div key={t.k} style={{ background: 'var(--paper2)', borderRadius: 12, padding: 12 }}>
              <div style={{ fontSize: 11, color: 'var(--grey)', textTransform: 'uppercase', letterSpacing: '.05em', fontWeight: 600, display: 'flex', alignItems: 'center' }}>{t.k}<Help k={t.k} /></div>
              <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-.02em', marginTop: 3, color: t.c || 'var(--ink)' }}>{big(t.v)}</div>
              {t.want != null && t.v < t.want && (
                <div style={{ fontSize: 11, color: 'var(--brick)', marginTop: 2 }}>{big(t.want - t.v)} short of {big(t.want)}</div>
              )}
            </div>
          ))}
        </div>

        <form action={addDraw} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 8, alignItems: 'end', marginBottom: 14 }}>
          <label><span style={S.label}>What</span>
            <select name="kind" style={S.input} defaultValue="tax_reserve">
              {Object.entries(DRAW_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select></label>
          <label><span style={S.label}>Amount</span><input name="amount" type="number" step="0.01" style={S.input} required /></label>
          <label><span style={S.label}>Currency</span>
            <select name="currency" style={S.input} defaultValue="PKR">{CURRENCIES.map(c => <option key={c}>{c}</option>)}</select></label>
          <label><span style={S.label}>Rate to PKR<Help k="rate to pkr" /></span><input name="fx_to_pkr" type="number" step="0.0001" defaultValue="1" style={S.input} /></label>
          <label><span style={S.label}>Date</span><input name="happened_on" type="date" defaultValue={new Date().toISOString().slice(0, 10)} style={S.input} /></label>
          <label style={{ gridColumn: 'span 2' }}><span style={S.label}>Note</span><input name="note" style={S.input} placeholder="moved to the tax account" /></label>
          <button className="btn dark" type="submit">Record</button>
        </form>

        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            {!dr.length && <tr><td style={{ ...S.td, color: 'var(--ink3)' }}>Nothing set aside or drawn yet.</td></tr>}
            {dr.map(d => (
              <tr key={d.id}>
                <td style={S.td}>{day(d.happened_on)}</td>
                <td style={S.td}>{DRAW_LABEL[d.kind] || d.kind}<div style={{ fontSize: 12, color: 'var(--ink3)' }}>{d.note}</div></td>
                <td style={{ ...S.td, ...S.num, fontWeight: 600, color: d.kind === 'draw' ? 'var(--accent)' : 'var(--ink)' }}>{money(d.amount, d.currency)}</td>
                <td style={{ ...S.td, ...S.num }}>
                  <form action={deleteDraw}><input type="hidden" name="id" value={d.id} />
                    <button type="submit" style={{ border: 0, background: 'none', color: 'var(--grey)', cursor: 'pointer' }}>×</button></form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

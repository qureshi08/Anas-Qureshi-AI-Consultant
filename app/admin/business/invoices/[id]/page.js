// One invoice: the document itself, its lines, what has been paid, and the buttons that move it along.
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createAdminClient } from '../../../../../lib/supabase/admin';
import Chip from '../../Chip';
import { day, money, S, INVOICE_STATUS, METHODS, CURRENCIES } from '../../ui';
import Help from '../../Help';
import { addInvoiceLine, deleteInvoiceLine, setInvoiceStatus, updateInvoice, deleteInvoice, addPayment } from '../../actions';

export const dynamic = 'force-dynamic';

export default async function InvoicePage({ params }) {
  const db = createAdminClient();
  const { data: i } = await db.from('biz_invoices')
    .select('*, biz_clients(*), biz_projects(name), biz_invoice_lines(*)')
    .eq('id', params.id).maybeSingle();
  if (!i) notFound();
  const { data: payments } = await db.from('biz_payments').select('*').eq('invoice_id', i.id).order('paid_on');
  const lines = (i.biz_invoice_lines || []).sort((a, b) => a.id - b.id);
  const sub = lines.reduce((t, l) => t + Number(l.qty || 0) * Number(l.unit_price || 0), 0);
  const total = sub + Number(i.tax || 0);
  const paid = (payments || []).reduce((t, p) => t + Number(p.amount || 0), 0);
  const left = total - paid;
  const c = i.biz_clients || {};

  return (
    <div>
      <Link href="/admin/business/invoices" style={{ fontSize: 13, color: 'var(--accent)', textDecoration: 'none' }}>← Invoices</Link>

      {/* The document ------------------------------------------------- */}
      <div style={{ ...S.card, marginTop: 10, padding: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap', marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-.03em' }}>Anas Qureshi</div>
            <div style={{ fontSize: 13, color: 'var(--ink3)' }}>AI systems for finance and operations</div>
            <div style={{ fontSize: 13, color: 'var(--ink3)' }}>Islamabad, Pakistan</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 13, ...S.label }}>Invoice</div>
            <div style={{ fontSize: 22, fontWeight: 700 }}>{i.number}</div>
            <div style={{ fontSize: 13, color: 'var(--ink3)' }}>Issued {day(i.issue_date)}</div>
            {i.due_date && <div style={{ fontSize: 13, color: 'var(--ink3)' }}>Due {day(i.due_date)}</div>}
            <div style={{ marginTop: 6 }}><Chip>{i.status}</Chip></div>
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          <div style={S.label}>Billed to</div>
          <div style={{ fontSize: 15, fontWeight: 600, marginTop: 4 }}>{c.legal_name || c.name}</div>
          <div style={{ fontSize: 13, color: 'var(--ink3)' }}>
            {[c.contact_name, c.contact_email, c.country].filter(Boolean).join(' · ')}
          </div>
          {i.biz_projects?.name && <div style={{ fontSize: 13, color: 'var(--ink3)' }}>Project: {i.biz_projects.name}</div>}
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={S.th}>Description</th><th style={{ ...S.th, ...S.num }}>Qty</th><th style={{ ...S.th, ...S.num }}>Price</th><th style={{ ...S.th, ...S.num }}>Amount</th><th style={S.th}></th></tr></thead>
          <tbody>
            {lines.map(l => (
              <tr key={l.id}>
                <td style={S.td}>{l.description}</td>
                <td style={{ ...S.td, ...S.num }}>{Number(l.qty)}</td>
                <td style={{ ...S.td, ...S.num }}>{money(l.unit_price, i.currency)}</td>
                <td style={{ ...S.td, ...S.num }}>{money(Number(l.qty) * Number(l.unit_price), i.currency)}</td>
                <td style={{ ...S.td, ...S.num }}>
                  <form action={deleteInvoiceLine}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="invoice_id" value={i.id} />
                    <button type="submit" style={{ border: 0, background: 'none', color: 'var(--grey)', cursor: 'pointer', fontSize: 13 }}>×</button></form>
                </td>
              </tr>
            ))}
            <tr><td style={{ ...S.td, ...S.num, fontWeight: 600 }} colSpan={3}>Subtotal</td><td style={{ ...S.td, ...S.num, fontWeight: 600 }}>{money(sub, i.currency)}</td><td style={S.td}></td></tr>
            {!!Number(i.tax) && <tr><td style={{ ...S.td, ...S.num }} colSpan={3}>Tax or withholding</td><td style={{ ...S.td, ...S.num }}>{money(i.tax, i.currency)}</td><td style={S.td}></td></tr>}
            <tr><td style={{ ...S.td, ...S.num, fontSize: 17, fontWeight: 700 }} colSpan={3}>Total</td><td style={{ ...S.td, ...S.num, fontSize: 17, fontWeight: 700 }}>{money(total, i.currency)}</td><td style={S.td}></td></tr>
            {!!paid && <tr><td style={{ ...S.td, ...S.num, color: 'var(--forest)' }} colSpan={3}>Paid</td><td style={{ ...S.td, ...S.num, color: 'var(--forest)' }}>−{money(paid, i.currency)}</td><td style={S.td}></td></tr>}
            {!!paid && <tr><td style={{ ...S.td, ...S.num, fontWeight: 700 }} colSpan={3}>Still due</td><td style={{ ...S.td, ...S.num, fontWeight: 700, color: left > 0 ? 'var(--accent)' : 'var(--forest)' }}>{money(left, i.currency)}</td><td style={S.td}></td></tr>}
          </tbody>
        </table>

        {i.terms && <p style={{ fontSize: 13, color: 'var(--ink3)', marginTop: 20 }}>{i.terms}</p>}
        {i.currency !== 'PKR' && <p style={{ fontSize: 12, color: 'var(--grey)' }}>Booked at {i.fx_to_pkr} PKR per {i.currency}.</p>}
      </div>

      {/* Controls ------------------------------------------------------ */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14, marginTop: 16 }}>
        <section style={S.card}>
          <b style={{ fontSize: 16, display: 'block', marginBottom: 10 }}>Move it along<Help k="move it along" /></b>
          <form action={setInvoiceStatus} style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
            <input type="hidden" name="id" value={i.id} />
            <label style={{ flex: 1 }}><span style={S.label}>Status</span>
              <select name="status" defaultValue={i.status} style={S.input}>{INVOICE_STATUS.map(x => <option key={x}>{x}</option>)}</select></label>
            <button className="btn" type="submit">Set</button>
          </form>
          <form action={addInvoiceLine} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14, alignItems: 'flex-end' }}>
            <input type="hidden" name="invoice_id" value={i.id} />
            <label style={{ flex: '3 1 180px' }}><span style={S.label}>Add a line</span><input name="description" required style={S.input} /></label>
            <label style={{ flex: '0 1 70px' }}><span style={S.label}>Qty</span><input name="qty" defaultValue="1" style={S.input} /></label>
            <label style={{ flex: '1 1 110px' }}><span style={S.label}>Price</span><input name="unit_price" style={S.input} /></label>
            <button className="btn ghost" type="submit">Add</button>
          </form>
          <details style={{ marginTop: 14 }}>
            <summary style={{ cursor: 'pointer', fontSize: 13, color: 'var(--accent)' }}>Edit dates, tax and terms</summary>
            <form action={updateInvoice} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginTop: 12 }}>
              <input type="hidden" name="id" value={i.id} />
              <label><span style={S.label}>Issued</span><input name="issue_date" type="date" defaultValue={i.issue_date} style={S.input} /></label>
              <label><span style={S.label}>Due</span><input name="due_date" type="date" defaultValue={i.due_date || ''} style={S.input} /></label>
              <label><span style={S.label}>Tax</span><input name="tax" defaultValue={i.tax} style={S.input} /></label>
              <label><span style={S.label}>Rate to PKR</span><input name="fx_to_pkr" defaultValue={i.fx_to_pkr} style={S.input} /></label>
              <label style={{ gridColumn: '1 / -1' }}><span style={S.label}>Terms</span><input name="terms" defaultValue={i.terms || ''} style={S.input} /></label>
              <label style={{ gridColumn: '1 / -1' }}><span style={S.label}>Notes</span><textarea name="notes" rows={2} defaultValue={i.notes || ''} style={S.input} /></label>
              <div style={{ gridColumn: '1 / -1' }}><button className="btn" type="submit">Save</button></div>
            </form>
            <form action={deleteInvoice} style={{ marginTop: 12 }}>
              <input type="hidden" name="id" value={i.id} />
              <button className="btn ghost" type="submit" style={{ color: 'var(--red)', boxShadow: 'inset 0 0 0 1px var(--red)' }}>Delete this invoice</button>
            </form>
          </details>
        </section>

        <section style={S.card}>
          <b style={{ fontSize: 16, display: 'block', marginBottom: 10 }}>Payments against it<Help k="payments against it" /></b>
          {!payments?.length && <p style={{ fontSize: 14, color: 'var(--ink3)' }}>Nothing yet.</p>}
          {(payments || []).map(p => (
            <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderTop: '1px solid var(--line)' }}>
              <div style={{ fontSize: 14 }}>{day(p.paid_on)}<div style={{ fontSize: 12, color: 'var(--ink3)' }}>{[p.method, p.reference].filter(Boolean).join(' · ')}</div></div>
              <b style={{ fontSize: 14, color: 'var(--forest)' }}>{money(p.amount, p.currency)}</b>
            </div>
          ))}
          <form action={addPayment} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14, alignItems: 'flex-end' }}>
            <input type="hidden" name="invoice_id" value={i.id} />
            <label style={{ flex: '1 1 110px' }}><span style={S.label}>Amount</span><input name="amount" defaultValue={left > 0 ? left : ''} required style={S.input} /></label>
            <label style={{ flex: '0 1 90px' }}><span style={S.label}>Currency</span><select name="currency" defaultValue={i.currency} style={S.input}>{CURRENCIES.map(x => <option key={x}>{x}</option>)}</select></label>
            <label style={{ flex: '1 1 130px' }}><span style={S.label}>Day</span><input name="paid_on" type="date" style={S.input} /></label>
            <label style={{ flex: '1 1 110px' }}><span style={S.label}>How</span><select name="method" style={S.input}>{METHODS.map(x => <option key={x}>{x}</option>)}</select></label>
            <label style={{ flex: '2 1 140px' }}><span style={S.label}>Reference</span><input name="reference" style={S.input} /></label>
            <button className="btn" type="submit">Record payment</button>
          </form>
        </section>
      </div>
    </div>
  );
}

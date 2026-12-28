// /admin/business/invoices — every invoice, and the form that makes the next one.
// ?client=&project=&milestone= prefills it, so "Invoice" on a milestone lands here ready to go.
import Link from 'next/link';
import { createAdminClient } from '../../../../lib/supabase/admin';
import Chip from '../Chip';
import { big, day, money, S, CURRENCIES, invoiceTotal } from '../ui';
import Help from '../Help';
import { createInvoice } from '../actions';

export const dynamic = 'force-dynamic';

export default async function Invoices({ searchParams }) {
  const db = createAdminClient();
  const [{ data: invoices }, { data: clients }, { data: projects }, { data: milestones }, { data: payments }] = await Promise.all([
    db.from('biz_invoices').select('*, biz_invoice_lines(qty, unit_price), biz_clients(name)').order('issue_date', { ascending: false }),
    db.from('biz_clients').select('id, name, currency').order('name'),
    db.from('biz_projects').select('id, name, client_id'),
    db.from('biz_milestones').select('id, title, amount, currency, project_id'),
    db.from('biz_payments').select('invoice_id, amount'),
  ]);
  const paidBy = {};
  for (const p of payments || []) if (p.invoice_id) paidBy[p.invoice_id] = (paidBy[p.invoice_id] || 0) + Number(p.amount || 0);
  const pre = {
    client: searchParams?.client || '', project: searchParams?.project || '', milestone: searchParams?.milestone || '',
  };
  const m = (milestones || []).find(x => x.id === pre.milestone);
  const outstanding = (invoices || []).filter(i => ['sent', 'partial'].includes(i.status))
    .reduce((t, i) => t + Math.max(0, invoiceTotal(i) - (paidBy[i.id] || 0)) * Number(i.fx_to_pkr || 1), 0);

  return (
    <div>
      <h2 style={S.h2}>Invoices<Help k="invoices" /></h2>
      <p style={S.sub}>{big(outstanding)} still to collect.</p>

      <details style={{ ...S.card, marginBottom: 20 }} open={!!pre.client}>
        <summary style={{ cursor: 'pointer', fontWeight: 600 }}>New invoice</summary>
        <form action={createInvoice} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, marginTop: 14 }}>
          <input type="hidden" name="milestone_id" value={pre.milestone} />
          <label><span style={S.label}>Client</span>
            <select name="client_id" required defaultValue={pre.client} style={S.input}>
              <option value="">Pick one</option>
              {(clients || []).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label><span style={S.label}>Project</span>
            <select name="project_id" defaultValue={pre.project} style={S.input}>
              <option value="">None</option>
              {(projects || []).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label><span style={S.label}>Issue date</span><input name="issue_date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} style={S.input} /></label>
          <label><span style={S.label}>Due date</span><input name="due_date" type="date" style={S.input} /></label>
          <label><span style={S.label}>Currency</span><select name="currency" defaultValue={m?.currency || 'PKR'} style={S.input}>{CURRENCIES.map(x => <option key={x}>{x}</option>)}</select></label>
          <label><span style={S.label}>Rate to PKR<Help k="rate to pkr" /></span><input name="fx_to_pkr" defaultValue="1" style={S.input} /></label>
          <label style={{ gridColumn: '1 / -1' }}><span style={S.label}>First line</span><input name="line_description" defaultValue={m?.title || ''} placeholder="What they are paying for" style={S.input} /></label>
          <label><span style={S.label}>Amount</span><input name="line_amount" defaultValue={m?.amount || ''} style={S.input} /></label>
          <label><span style={S.label}>Tax or withholding<Help k="tax or withholding" /></span><input name="tax" defaultValue="0" style={S.input} /></label>
          <label style={{ gridColumn: '1 / -1' }}><span style={S.label}>Terms</span><input name="terms" defaultValue="Payable within 7 days of this invoice." style={S.input} /></label>
          <div style={{ gridColumn: '1 / -1' }}><button className="btn" type="submit">Create invoice</button></div>
        </form>
      </details>

      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr>
          <th style={S.th}>Number</th><th style={S.th}>Client</th><th style={S.th}>Issued</th><th style={S.th}>Due</th>
          <th style={{ ...S.th, ...S.num }}>Total</th><th style={{ ...S.th, ...S.num }}>Left</th><th style={S.th}>Status</th>
        </tr></thead>
        <tbody>
          {!invoices?.length && <tr><td style={{ ...S.td, color: 'var(--ink3)' }} colSpan={7}>No invoices yet.</td></tr>}
          {(invoices || []).map(i => {
            const total = invoiceTotal(i), left = Math.max(0, total - (paidBy[i.id] || 0));
            return (
              <tr key={i.id}>
                <td style={S.td}><Link href={`/admin/business/invoices/${i.id}`} style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>{i.number}</Link></td>
                <td style={S.td}>{i.biz_clients?.name}</td>
                <td style={{ ...S.td, whiteSpace: 'nowrap' }}>{day(i.issue_date)}</td>
                <td style={{ ...S.td, whiteSpace: 'nowrap' }}>{day(i.due_date)}</td>
                <td style={{ ...S.td, ...S.num }}>{money(total, i.currency)}</td>
                <td style={{ ...S.td, ...S.num, color: left ? 'var(--accent)' : 'var(--forest)' }}>{money(left, i.currency)}</td>
                <td style={S.td}><Chip>{i.status}</Chip></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

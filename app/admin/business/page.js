// /admin/business — the one screen that answers "where does the business stand today".
// Cash basis: money in is what actually landed, money out is what was actually spent.
import Link from 'next/link';
import { createAdminClient } from '../../../lib/supabase/admin';
import Chip from './Chip';
import { big, day, dueDate, shortDay, money, pkr, S, invoiceTotal } from './ui';
import { setTaskStatus } from './actions';

export const dynamic = 'force-dynamic';

function Stat({ label, value, note, tone }) {
  return (
    <div style={{ ...S.card, padding: 18 }}>
      <div style={S.label}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-.035em', marginTop: 6, color: tone || 'var(--ink)' }}>{value}</div>
      {note && <div style={{ fontSize: 12, color: 'var(--ink3)', marginTop: 4 }}>{note}</div>}
    </div>
  );
}

export default async function BusinessHome() {
  const db = createAdminClient();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
  const yearStart = new Date(now.getFullYear(), 0, 1).toISOString().slice(0, 10);
  const todayStr = now.toISOString().slice(0, 10);

  const [{ data: clients }, { data: projects }, { data: payments }, { data: expenses },
         { data: invoices }, { data: deals }, { data: tasks }, { data: milestones }, { data: logs }, { data: leadRows }] = await Promise.all([
    db.from('biz_clients').select('*').order('created_at'),
    db.from('biz_projects').select('*'),
    db.from('biz_payments').select('*').gte('paid_on', yearStart),
    db.from('biz_expenses').select('*').gte('spent_on', yearStart),
    db.from('biz_invoices').select('*, biz_invoice_lines(qty, unit_price)'),
    db.from('biz_deals').select('*').not('stage', 'in', '("won","lost")'),
    db.from('biz_tasks').select('*, biz_clients(name)').eq('status', 'open').order('due_on', { nullsFirst: false }).limit(12),
    db.from('biz_milestones').select('*, biz_projects(name, client_id)').not('status', 'eq', 'paid').order('due_date', { nullsFirst: false }),
    db.from('biz_log').select('*').order('created_at', { ascending: false }).limit(8),
    db.from('biz_leads').select('status, next_call_on'),
  ]);

  const pays = payments || [], exps = expenses || [], invs = invoices || [];
  const inMonth = pays.filter(p => p.paid_on >= monthStart).reduce((t, p) => t + pkr(p), 0);
  const inYear = pays.reduce((t, p) => t + pkr(p), 0);
  const outMonth = exps.filter(e => e.spent_on >= monthStart).reduce((t, e) => t + pkr(e), 0);
  const outYear = exps.reduce((t, e) => t + pkr(e), 0);

  // Outstanding: invoices sent or part paid, minus what came in against them.
  const paidBy = {};
  for (const p of pays) if (p.invoice_id) paidBy[p.invoice_id] = (paidBy[p.invoice_id] || 0) + Number(p.amount || 0);
  const open = invs.filter(i => ['sent', 'partial'].includes(i.status));
  const outstanding = open.reduce((t, i) => t + Math.max(0, invoiceTotal(i) - (paidBy[i.id] || 0)) * Number(i.fx_to_pkr || 1), 0);

  // Signed but not yet billed: contract value of live projects minus everything invoiced against them.
  const live = (projects || []).filter(p => !['closed'].includes(p.status));
  const invoicedBy = {};
  for (const i of invs) if (i.project_id && i.status !== 'void') invoicedBy[i.project_id] = (invoicedBy[i.project_id] || 0) + invoiceTotal(i) * Number(i.fx_to_pkr || 1);
  const booked = live.reduce((t, p) => t + Number(p.contract_value || 0), 0);
  const unbilled = Math.max(0, booked - Object.values(invoicedBy).reduce((a, b) => a + b, 0));

  const pipeline = (deals || []).reduce((t, d) => t + Number(d.value || 0) * (Number(d.confidence || 0) / 100), 0);
  const overdue = (tasks || []).filter(t => t.due_on && t.due_on < todayStr);
  const toCall = (leadRows || []).filter(l => l.status === 'to_call'
    || (['callback', 'no_answer'].includes(l.status) && (!l.next_call_on || l.next_call_on <= todayStr))).length;
  const dueMilestones = (milestones || []).filter(m => m.status !== 'invoiced');
  const clientName = id => (clients || []).find(c => c.id === id)?.name || '';

  return (
    <div>
      <h2 style={S.h2}>Today</h2>
      <p style={S.sub}>{(clients || []).filter(c => c.status === 'active').length} active clients · {live.length} live projects · everything in PKR</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12, marginBottom: 14 }}>
        <Stat label="Money in, this month" value={big(inMonth)} note={`${big(inYear)} this year`} tone="var(--forest)" />
        <Stat label="Money out, this month" value={big(outMonth)} note={`${big(outYear)} this year`} />
        <Stat label="Kept this year" value={big(inYear - outYear)} note="money in minus money out" tone={inYear - outYear >= 0 ? 'var(--forest)' : 'var(--red)'} />
        <Stat label="Waiting to be paid" value={big(outstanding)} note={`${open.length} invoice${open.length === 1 ? '' : 's'} out`} tone={outstanding ? 'var(--accent)' : undefined} />
        <Stat label="Signed, not billed yet" value={big(unbilled)} note={`of ${big(booked)} under contract`} />
        <Stat label="Pipeline, weighted" value={big(pipeline)} note={`${(deals || []).length} open conversations`} />
        <Stat label="Leads to call" value={toCall} note={`${(leadRows || []).length} leads in total`} tone={toCall ? 'var(--accent)' : undefined} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 14 }}>
        <section style={S.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
            <b style={{ fontSize: 16 }}>Next to do</b>
            <Link href="/admin/business/tasks" style={{ fontSize: 13, color: 'var(--accent)' }}>All</Link>
          </div>
          {!tasks?.length && <p style={{ fontSize: 14, color: 'var(--ink3)', margin: 0 }}>Nothing open.</p>}
          {(tasks || []).map(t => (
            <div key={t.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '8px 0', borderTop: '1px solid var(--line)' }}>
              <form action={setTaskStatus}>
                <input type="hidden" name="id" value={t.id} /><input type="hidden" name="status" value="done" />
                <button type="submit" title="Done" style={{ width: 18, height: 18, borderRadius: 5, border: '1.5px solid var(--line)', background: '#fff', cursor: 'pointer', marginTop: 2 }} />
              </form>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: t.priority === 1 ? 600 : 500 }}>{t.title}</div>
                <div style={{ fontSize: 12, color: t.due_on && t.due_on < todayStr ? 'var(--red)' : 'var(--ink3)' }}>
                  {t.biz_clients?.name ? `${t.biz_clients.name} · ` : ''}{t.due_on ? shortDay(t.due_on) : 'no date'}
                </div>
              </div>
            </div>
          ))}
          {!!overdue.length && <div style={{ fontSize: 12, color: 'var(--red)', marginTop: 10 }}>{overdue.length} past its date.</div>}
        </section>

        <section style={S.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
            <b style={{ fontSize: 16 }}>Money to collect</b>
            <Link href="/admin/business/invoices" style={{ fontSize: 13, color: 'var(--accent)' }}>Invoices</Link>
          </div>
          {!open.length && !dueMilestones.length && <p style={{ fontSize: 14, color: 'var(--ink3)', margin: 0 }}>Nothing out and nothing ready to bill.</p>}
          {open.map(i => (
            <div key={i.id} style={{ padding: '8px 0', borderTop: '1px solid var(--line)', display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <Link href={`/admin/business/invoices/${i.id}`} style={{ fontSize: 14, color: 'var(--ink)', textDecoration: 'none' }}>
                {i.number} · {clientName(i.client_id)}
                <div style={{ fontSize: 12, color: 'var(--ink3)' }}>due {dueDate(i.due_date, true)}</div>
              </Link>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{money(invoiceTotal(i) - (paidBy[i.id] || 0), i.currency)}</div>
                <Chip>{i.status}</Chip>
              </div>
            </div>
          ))}
          {dueMilestones.filter(m => m.status === 'delivered').map(m => (
            <div key={m.id} style={{ padding: '8px 0', borderTop: '1px solid var(--line)', display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ fontSize: 14 }}>{m.title}
                <div style={{ fontSize: 12, color: 'var(--forest)' }}>delivered, not invoiced</div>
              </div>
              <b style={{ fontSize: 14 }}>{money(m.amount, m.currency)}</b>
            </div>
          ))}
        </section>

        <section style={S.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
            <b style={{ fontSize: 16 }}>Clients</b>
            <Link href="/admin/business/clients" style={{ fontSize: 13, color: 'var(--accent)' }}>All</Link>
          </div>
          {(clients || []).map(c => {
            const ps = live.filter(p => p.client_id === c.id);
            const got = pays.filter(p => p.client_id === c.id).reduce((t, p) => t + pkr(p), 0);
            return (
              <div key={c.id} style={{ padding: '10px 0', borderTop: '1px solid var(--line)' }}>
                <Link href={`/admin/business/clients/${c.id}`} style={{ color: 'var(--ink)', textDecoration: 'none', display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <div>
                    <b style={{ fontSize: 15 }}>{c.name}</b>
                    <div style={{ fontSize: 12, color: 'var(--ink3)' }}>{ps.map(p => p.name).join(' · ') || 'no live project'}</div>
                  </div>
                  <div style={{ textAlign: 'right', fontSize: 13 }}>
                    <div style={{ fontWeight: 600, color: got ? 'var(--forest)' : 'var(--ink3)' }}>{big(got)}</div>
                    <div style={{ fontSize: 11, color: 'var(--grey)' }}>received</div>
                  </div>
                </Link>
              </div>
            );
          })}
        </section>

        <section style={S.card}>
          <b style={{ fontSize: 16, display: 'block', marginBottom: 10 }}>Latest</b>
          {!logs?.length && <p style={{ fontSize: 14, color: 'var(--ink3)', margin: 0 }}>Nothing logged yet.</p>}
          {(logs || []).map(l => (
            <div key={l.id} style={{ padding: '7px 0', borderTop: '1px solid var(--line)', fontSize: 13 }}>
              {l.summary}
              <span style={{ color: 'var(--grey)', fontSize: 12 }}> · {shortDay(l.created_at)}</span>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}

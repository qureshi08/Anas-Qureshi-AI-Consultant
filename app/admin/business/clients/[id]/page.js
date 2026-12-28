// One client: projects, the milestones that drive billing, invoices, money received, hours and to dos.
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createAdminClient } from '../../../../../lib/supabase/admin';
import Chip from '../../Chip';
import { big, day, dueDate, money, pkr, S, CURRENCIES, PROJECT_STATUS, MILESTONE_STATUS, METHODS, invoiceTotal } from '../../ui';
import Help from '../../Help';
import { saveClient, saveProject, deleteProject, saveMilestone, setMilestoneStatus, deleteMilestone,
         addPayment, saveTask, setTaskStatus, addTime, deleteTime } from '../../actions';

export const dynamic = 'force-dynamic';

export default async function ClientPage({ params }) {
  const db = createAdminClient();
  const { data: c } = await db.from('biz_clients').select('*').eq('id', params.id).maybeSingle();
  if (!c) notFound();
  const [{ data: projects }, { data: invoices }, { data: payments }, { data: tasks }] = await Promise.all([
    db.from('biz_projects').select('*, biz_milestones(*), biz_time(*)').eq('client_id', c.id).order('created_at'),
    db.from('biz_invoices').select('*, biz_invoice_lines(qty, unit_price)').eq('client_id', c.id).order('issue_date', { ascending: false }),
    db.from('biz_payments').select('*').eq('client_id', c.id).order('paid_on', { ascending: false }),
    db.from('biz_tasks').select('*').eq('client_id', c.id).order('status').order('due_on', { nullsFirst: false }),
  ]);
  const ps = projects || [];
  const got = (payments || []).reduce((t, p) => t + pkr(p), 0);
  const signed = ps.reduce((t, p) => t + Number(p.contract_value || 0), 0);

  return (
    <div>
      <Link href="/admin/business/clients" style={{ fontSize: 13, color: 'var(--accent)', textDecoration: 'none' }}>← Clients</Link>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap', margin: '8px 0 4px' }}>
        <div>
          <h2 style={{ ...S.h2, display: 'flex', gap: 10, alignItems: 'center' }}>{c.name} <Chip>{c.status}</Chip></h2>
          <p style={{ ...S.sub, marginBottom: 0 }}>
            {[c.contact_name, c.contact_whatsapp, c.contact_email, c.country, c.source && `via ${c.source}`].filter(Boolean).join(' · ')}
          </p>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 26, fontWeight: 700, color: got ? 'var(--forest)' : 'var(--ink3)' }}>{big(got)}</div>
          <div style={{ fontSize: 12, color: 'var(--grey)' }}>received of {big(signed)} signed</div>
        </div>
      </div>
      {c.notes && <p style={{ fontSize: 14, color: 'var(--ink3)', background: 'var(--paper2)', padding: 12, borderRadius: 12, margin: '14px 0' }}>{c.notes}</p>}

      {/* Projects ------------------------------------------------------- */}
      <h3 style={{ fontSize: 18, fontWeight: 650, margin: '26px 0 10px' }}>Projects</h3>
      <div style={{ display: 'grid', gap: 14 }}>
        {ps.map(p => {
          const ms = (p.biz_milestones || []).sort((a, b) => (a.sort || 0) - (b.sort || 0));
          const hours = (p.biz_time || []).reduce((t, x) => t + Number(x.hours || 0), 0);
          return (
            <div key={p.id} style={S.card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><b style={{ fontSize: 17 }}>{p.name}</b><Chip>{p.status}</Chip></div>
                  {p.summary && <div style={{ fontSize: 14, color: 'var(--ink3)', marginTop: 4, maxWidth: 620 }}>{p.summary}</div>}
                </div>
                <div style={{ textAlign: 'right', fontSize: 13 }}>
                  <b style={{ fontSize: 17 }}>{money(p.contract_value, p.currency)}</b>
                  <div style={{ color: 'var(--grey)', fontSize: 12 }}>{p.model}{p.due_date ? ` · due ${dueDate(p.due_date, p.date_confirmed)}` : ''}</div>
                  {!!hours && <div style={{ color: 'var(--grey)', fontSize: 12 }}>{hours} h logged</div>}
                </div>
              </div>
              {p.scope && <div style={{ fontSize: 13, marginTop: 10, padding: 10, background: 'var(--paper2)', borderRadius: 10 }}><span style={S.label}>Scope</span><div style={{ marginTop: 4 }}>{p.scope}</div></div>}

              {!!ms.length && (
                <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 14 }}>
                  <thead><tr><th style={S.th}>Milestone</th><th style={S.th}>Due</th><th style={{ ...S.th, ...S.num }}>Amount</th><th style={S.th}>Status</th><th style={S.th}></th></tr></thead>
                  <tbody>
                    {ms.map(m => (
                      <tr key={m.id}>
                        <td style={S.td}>{m.title}</td>
                        <td style={{ ...S.td, whiteSpace: 'nowrap', color: m.due_date && !m.date_confirmed ? 'var(--grey)' : 'var(--ink)' }}>{dueDate(m.due_date, m.date_confirmed)}</td>
                        <td style={{ ...S.td, ...S.num }}>{money(m.amount, m.currency)}</td>
                        <td style={S.td}>
                          <form action={setMilestoneStatus} style={{ display: 'flex', gap: 6 }}>
                            <input type="hidden" name="id" value={m.id} /><input type="hidden" name="client_id" value={c.id} />
                            <select name="status" defaultValue={m.status} style={{ ...S.input, width: 'auto', padding: '4px 6px', fontSize: 12 }}>
                              {MILESTONE_STATUS.map(x => <option key={x} value={x}>{x.replace(/_/g, ' ')}</option>)}
                            </select>
                            <button className="btn ghost" style={{ padding: '4px 10px', fontSize: 12 }} type="submit">Set</button>
                          </form>
                        </td>
                        <td style={{ ...S.td, ...S.num }}>
                          {['delivered', 'in_progress', 'pending'].includes(m.status) && (
                            <Link href={`/admin/business/invoices?client=${c.id}&project=${p.id}&milestone=${m.id}`} className="btn" style={{ padding: '4px 10px', fontSize: 12, textDecoration: 'none' }}>Invoice</Link>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              <details style={{ marginTop: 12 }}>
                <summary style={{ cursor: 'pointer', fontSize: 13, color: 'var(--accent)' }}>Add a milestone, log hours, or edit this project</summary>
                <form action={saveMilestone} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12, alignItems: 'flex-end' }}>
                  <input type="hidden" name="project_id" value={p.id} /><input type="hidden" name="client_id" value={c.id} />
                  <label style={{ flex: '2 1 220px' }}><span style={S.label}>Milestone</span><input name="title" required style={S.input} /></label>
                  <label style={{ flex: '1 1 110px' }}><span style={S.label}>Amount</span><input name="amount" style={S.input} /></label>
                  <label style={{ flex: '0 1 90px' }}><span style={S.label}>Currency</span><select name="currency" defaultValue={p.currency} style={S.input}>{CURRENCIES.map(x => <option key={x}>{x}</option>)}</select></label>
                  <label style={{ flex: '1 1 140px' }}><span style={S.label}>Due</span><input name="due_date" type="date" style={S.input} /></label>
                  <button className="btn" type="submit">Add</button>
                </form>
                <form action={addTime} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10, alignItems: 'flex-end' }}>
                  <input type="hidden" name="project_id" value={p.id} /><input type="hidden" name="client_id" value={c.id} />
                  <label style={{ flex: '0 1 100px' }}><span style={S.label}>Hours</span><input name="hours" required style={S.input} /></label>
                  <label style={{ flex: '1 1 140px' }}><span style={S.label}>Day</span><input name="worked_on" type="date" style={S.input} /></label>
                  <label style={{ flex: '2 1 200px' }}><span style={S.label}>What for</span><input name="note" style={S.input} /></label>
                  <button className="btn ghost" type="submit">Log hours</button>
                </form>
                <form action={saveProject} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--line)' }}>
                  <input type="hidden" name="id" value={p.id} /><input type="hidden" name="client_id" value={c.id} />
                  <label><span style={S.label}>Name</span><input name="name" defaultValue={p.name} style={S.input} /></label>
                  <label><span style={S.label}>Status</span><select name="status" defaultValue={p.status} style={S.input}>{PROJECT_STATUS.map(x => <option key={x}>{x}</option>)}</select></label>
                  <label><span style={S.label}>Model</span><select name="model" defaultValue={p.model} style={S.input}>{['fixed', 'milestone', 'retainer', 'hourly'].map(x => <option key={x}>{x}</option>)}</select></label>
                  <label><span style={S.label}>Contract value</span><input name="contract_value" defaultValue={p.contract_value} style={S.input} /></label>
                  <label><span style={S.label}>Currency</span><select name="currency" defaultValue={p.currency} style={S.input}>{CURRENCIES.map(x => <option key={x}>{x}</option>)}</select></label>
                  <label><span style={S.label}>Rate</span><input name="rate" defaultValue={p.rate || ''} style={S.input} /></label>
                  <label><span style={S.label}>Start</span><input name="start_date" type="date" defaultValue={p.start_date || ''} style={S.input} /></label>
                  <label><span style={S.label}>Due</span><input name="due_date" type="date" defaultValue={p.due_date || ''} style={S.input} /></label>
                  <label style={{ fontSize: 13 }}><span style={S.label}>Date agreed with them?</span><br />
                    <input name="date_confirmed" type="checkbox" defaultChecked={p.date_confirmed} /> confirmed in writing</label>
                  <label style={{ gridColumn: '1 / -1' }}><span style={S.label}>One line</span><input name="summary" defaultValue={p.summary || ''} style={S.input} /></label>
                  <label style={{ gridColumn: '1 / -1' }}><span style={S.label}>Scope: what is in, what is out</span><textarea name="scope" rows={3} defaultValue={p.scope || ''} style={S.input} /></label>
                  <label style={{ gridColumn: '1 / -1' }}><span style={S.label}>Notes</span><textarea name="notes" rows={2} defaultValue={p.notes || ''} style={S.input} /></label>
                  <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 10 }}><button className="btn" type="submit">Save project</button></div>
                </form>
              </details>
            </div>
          );
        })}
      </div>

      <details style={{ ...S.card, marginTop: 14 }}>
        <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Add a project</summary>
        <form action={saveProject} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, marginTop: 14 }}>
          <input type="hidden" name="client_id" value={c.id} />
          <label><span style={S.label}>Name</span><input name="name" required style={S.input} /></label>
          <label><span style={S.label}>Status</span><select name="status" defaultValue="discovery" style={S.input}>{PROJECT_STATUS.map(x => <option key={x}>{x}</option>)}</select></label>
          <label><span style={S.label}>Model</span><select name="model" style={S.input}>{['fixed', 'milestone', 'retainer', 'hourly'].map(x => <option key={x}>{x}</option>)}</select></label>
          <label><span style={S.label}>Contract value</span><input name="contract_value" style={S.input} /></label>
          <label><span style={S.label}>Currency</span><select name="currency" defaultValue={c.currency} style={S.input}>{CURRENCIES.map(x => <option key={x}>{x}</option>)}</select></label>
          <label><span style={S.label}>Due</span><input name="due_date" type="date" style={S.input} /></label>
          <label style={{ gridColumn: '1 / -1' }}><span style={S.label}>One line</span><input name="summary" style={S.input} /></label>
          <label style={{ gridColumn: '1 / -1' }}><span style={S.label}>Scope</span><textarea name="scope" rows={2} style={S.input} /></label>
          <div style={{ gridColumn: '1 / -1' }}><button className="btn" type="submit">Add project</button></div>
        </form>
      </details>

      {/* Invoices and money ---------------------------------------------- */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14, marginTop: 26 }}>
        <section style={S.card}>
          <b style={{ fontSize: 16, display: 'block', marginBottom: 8 }}>Invoices<Help k="invoices" /></b>
          {!invoices?.length && <p style={{ fontSize: 14, color: 'var(--ink3)' }}>None yet.</p>}
          {(invoices || []).map(i => (
            <Link key={i.id} href={`/admin/business/invoices/${i.id}`} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '8px 0', borderTop: '1px solid var(--line)', color: 'var(--ink)', textDecoration: 'none' }}>
              <div><b style={{ fontSize: 14 }}>{i.number}</b><div style={{ fontSize: 12, color: 'var(--ink3)' }}>{day(i.issue_date)}</div></div>
              <div style={{ textAlign: 'right' }}><div style={{ fontSize: 14 }}>{money(invoiceTotal(i), i.currency)}</div><Chip>{i.status}</Chip></div>
            </Link>
          ))}
          <Link href={`/admin/business/invoices?client=${c.id}`} className="btn ghost" style={{ marginTop: 12, textDecoration: 'none', display: 'inline-block' }}>New invoice</Link>
        </section>

        <section style={S.card}>
          <b style={{ fontSize: 16, display: 'block', marginBottom: 8 }}>Money received<Help k="money received" /></b>
          {!payments?.length && <p style={{ fontSize: 14, color: 'var(--ink3)' }}>Nothing has landed yet.</p>}
          {(payments || []).map(p => (
            <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '8px 0', borderTop: '1px solid var(--line)' }}>
              <div style={{ fontSize: 14 }}>{day(p.paid_on)}<div style={{ fontSize: 12, color: 'var(--ink3)' }}>{[p.method, p.reference].filter(Boolean).join(' · ')}</div></div>
              <b style={{ fontSize: 14, color: 'var(--forest)' }}>{money(p.amount, p.currency)}</b>
            </div>
          ))}
          <form action={addPayment} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14, alignItems: 'flex-end' }}>
            <input type="hidden" name="client_id" value={c.id} />
            <label style={{ flex: '1 1 110px' }}><span style={S.label}>Amount</span><input name="amount" required style={S.input} /></label>
            <label style={{ flex: '0 1 90px' }}><span style={S.label}>Currency</span><select name="currency" defaultValue={c.currency} style={S.input}>{CURRENCIES.map(x => <option key={x}>{x}</option>)}</select></label>
            <label style={{ flex: '1 1 130px' }}><span style={S.label}>Day</span><input name="paid_on" type="date" style={S.input} /></label>
            <label style={{ flex: '1 1 110px' }}><span style={S.label}>How</span><select name="method" style={S.input}>{METHODS.map(x => <option key={x}>{x}</option>)}</select></label>
            <button className="btn" type="submit">Record</button>
          </form>
        </section>
      </div>

      {/* Tasks ------------------------------------------------------------ */}
      <h3 style={{ fontSize: 18, fontWeight: 650, margin: '26px 0 10px' }}>To do for this client</h3>
      <div style={S.card}>
        {(tasks || []).filter(t => t.status !== 'done').map(t => (
          <div key={t.id} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 0', borderTop: '1px solid var(--line)' }}>
            <form action={setTaskStatus}><input type="hidden" name="id" value={t.id} /><input type="hidden" name="status" value="done" /><input type="hidden" name="client_id" value={c.id} />
              <button type="submit" style={{ width: 18, height: 18, borderRadius: 5, border: '1.5px solid var(--line)', background: '#fff', cursor: 'pointer' }} /></form>
            <div style={{ flex: 1, fontSize: 14, fontWeight: t.priority === 1 ? 600 : 500 }}>{t.title}</div>
            <div style={{ fontSize: 12, color: 'var(--ink3)' }}>{day(t.due_on)}</div>
          </div>
        ))}
        <form action={saveTask} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12, alignItems: 'flex-end' }}>
          <input type="hidden" name="client_id" value={c.id} />
          <label style={{ flex: '3 1 240px' }}><span style={S.label}>New task</span><input name="title" required style={S.input} /></label>
          <label style={{ flex: '1 1 140px' }}><span style={S.label}>Due</span><input name="due_on" type="date" style={S.input} /></label>
          <label style={{ flex: '0 1 110px' }}><span style={S.label}>Priority</span><select name="priority" defaultValue="2" style={S.input}><option value="1">High</option><option value="2">Normal</option><option value="3">Low</option></select></label>
          <button className="btn ghost" type="submit">Add</button>
        </form>
      </div>

      {/* Edit the client --------------------------------------------------- */}
      <details style={{ ...S.card, marginTop: 20 }}>
        <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Edit client details</summary>
        <form action={saveClient} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginTop: 14 }}>
          <input type="hidden" name="id" value={c.id} />
          <label><span style={S.label}>Name</span><input name="name" defaultValue={c.name} style={S.input} /></label>
          <label><span style={S.label}>Legal name</span><input name="legal_name" defaultValue={c.legal_name || ''} style={S.input} /></label>
          <label><span style={S.label}>Contact</span><input name="contact_name" defaultValue={c.contact_name || ''} style={S.input} /></label>
          <label><span style={S.label}>Email</span><input name="contact_email" defaultValue={c.contact_email || ''} style={S.input} /></label>
          <label><span style={S.label}>WhatsApp</span><input name="contact_whatsapp" defaultValue={c.contact_whatsapp || ''} style={S.input} /></label>
          <label><span style={S.label}>Country</span><input name="country" defaultValue={c.country || ''} style={S.input} /></label>
          <label><span style={S.label}>Currency</span><select name="currency" defaultValue={c.currency} style={S.input}>{CURRENCIES.map(x => <option key={x}>{x}</option>)}</select></label>
          <label><span style={S.label}>Status</span><select name="status" defaultValue={c.status} style={S.input}>{['active', 'paused', 'ended'].map(x => <option key={x}>{x}</option>)}</select></label>
          <label><span style={S.label}>Source</span><input name="source" defaultValue={c.source || ''} style={S.input} /></label>
          <label><span style={S.label}>Started on</span><input name="started_on" type="date" defaultValue={c.started_on || ''} style={S.input} /></label>
          <label style={{ gridColumn: '1 / -1' }}><span style={S.label}>Notes</span><textarea name="notes" rows={3} defaultValue={c.notes || ''} style={S.input} /></label>
          <div style={{ gridColumn: '1 / -1' }}><button className="btn" type="submit">Save</button></div>
        </form>
      </details>
    </div>
  );
}

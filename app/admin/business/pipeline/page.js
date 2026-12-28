// /admin/business/pipeline — the CRM. Every conversation that could become money, by stage,
// with the one next action and the date it is due. A won deal becomes a client with one click.
import Link from 'next/link';
import { createAdminClient } from '../../../../lib/supabase/admin';
import Chip from '../Chip';
import { big, day, money, S, STAGES, CURRENCIES } from '../ui';
import Help from '../Help';
import { saveDeal, setDealStage, dealToClient, deleteDeal } from '../actions';

export const dynamic = 'force-dynamic';
const OPEN = ['new', 'talking', 'scoping', 'proposal', 'negotiation'];

export default async function Pipeline() {
  const db = createAdminClient();
  const { data: deals } = await db.from('biz_deals').select('*').order('stage').order('next_action_on', { nullsFirst: false });
  const all = deals || [];
  const open = all.filter(d => OPEN.includes(d.stage));
  const weighted = open.reduce((t, d) => t + Number(d.value || 0) * (Number(d.confidence || 0) / 100), 0);
  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div>
      <h2 style={S.h2}>Pipeline<Help k="pipeline" /></h2>
      <p style={S.sub}>{open.length} open · {big(open.reduce((t, d) => t + Number(d.value || 0), 0))} on the table · {big(weighted)} weighted by confidence.</p>

      <details style={{ ...S.card, marginBottom: 20 }}>
        <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Add a conversation</summary>
        <form action={saveDeal} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, marginTop: 14 }}>
          <label style={{ gridColumn: '1 / -1' }}><span style={S.label}>What they would buy</span><input name="title" required placeholder="Accounting system for their shop" style={S.input} /></label>
          <label><span style={S.label}>Company</span><input name="company" style={S.input} /></label>
          <label><span style={S.label}>Person</span><input name="contact_name" style={S.input} /></label>
          <label><span style={S.label}>Channel</span><select name="contact_channel" style={S.input}>{['whatsapp', 'linkedin', 'email', 'instagram', 'in person', 'phone'].map(x => <option key={x}>{x}</option>)}</select></label>
          <label><span style={S.label}>Handle or number</span><input name="contact_handle" style={S.input} /></label>
          <label><span style={S.label}>How they came</span><input name="source" style={S.input} /></label>
          <label><span style={S.label}>Stage</span><select name="stage" style={S.input}>{STAGES.map(x => <option key={x}>{x}</option>)}</select></label>
          <label><span style={S.label}>Value</span><input name="value" style={S.input} /></label>
          <label><span style={S.label}>Currency</span><select name="currency" style={S.input}>{CURRENCIES.map(x => <option key={x}>{x}</option>)}</select></label>
          <label><span style={S.label}>Confidence %<Help k="confidence %" /></span><input name="confidence" defaultValue="30" style={S.input} /></label>
          <label style={{ gridColumn: '1 / -1' }}><span style={S.label}>Next action</span><input name="next_action" placeholder="Send the scope and the price" style={S.input} /></label>
          <label><span style={S.label}>By when</span><input name="next_action_on" type="date" style={S.input} /></label>
          <label style={{ gridColumn: '1 / -1' }}><span style={S.label}>Notes</span><textarea name="notes" rows={2} style={S.input} /></label>
          <div style={{ gridColumn: '1 / -1' }}><button className="btn" type="submit">Add</button></div>
        </form>
      </details>

      {STAGES.map(stage => {
        const list = all.filter(d => d.stage === stage);
        if (!list.length) return null;
        return (
          <section key={stage} style={{ marginBottom: 22 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'baseline', marginBottom: 8 }}>
              <h3 style={{ fontSize: 15, fontWeight: 650, margin: 0, textTransform: 'capitalize' }}>{stage}</h3>
              <span style={{ fontSize: 12, color: 'var(--grey)' }}>{list.length} · {big(list.reduce((t, d) => t + Number(d.value || 0), 0))}</span>
            </div>
            <div style={{ display: 'grid', gap: 10 }}>
              {list.map(d => (
                <div key={d.id} style={S.card}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                    <div style={{ flex: '1 1 240px' }}>
                      <b style={{ fontSize: 16 }}>{d.title}</b>
                      <div style={{ fontSize: 13, color: 'var(--ink3)', marginTop: 2 }}>
                        {[d.company, d.contact_name, d.contact_handle, d.source && `via ${d.source}`].filter(Boolean).join(' · ')}
                      </div>
                      {d.next_action && (
                        <div style={{ fontSize: 13, marginTop: 8 }}>
                          <span style={S.label}>Next</span>{' '}
                          <span style={{ color: d.next_action_on && d.next_action_on < todayStr ? 'var(--red)' : 'var(--ink)' }}>
                            {d.next_action}{d.next_action_on ? ` · ${day(d.next_action_on)}` : ''}
                          </span>
                        </div>
                      )}
                      {d.notes && <div style={{ fontSize: 13, color: 'var(--ink3)', marginTop: 6 }}>{d.notes}</div>}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 18, fontWeight: 700 }}>{money(d.value, d.currency)}</div>
                      <div style={{ fontSize: 12, color: 'var(--grey)' }}>{d.confidence}% confident</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12, alignItems: 'center' }}>
                    <form action={setDealStage} style={{ display: 'flex', gap: 6 }}>
                      <input type="hidden" name="id" value={d.id} />
                      <select name="stage" defaultValue={d.stage} style={{ ...S.input, width: 'auto', padding: '5px 8px', fontSize: 13 }}>{STAGES.map(x => <option key={x}>{x}</option>)}</select>
                      <button className="btn ghost" style={{ padding: '5px 12px', fontSize: 13 }} type="submit">Move</button>
                    </form>
                    {!d.client_id && (
                      <form action={dealToClient}><input type="hidden" name="id" value={d.id} />
                        <button className="btn" style={{ padding: '5px 12px', fontSize: 13 }} type="submit">Won, make it a client</button></form>
                    )}
                    {d.client_id && <Link href={`/admin/business/clients/${d.client_id}`} style={{ fontSize: 13, color: 'var(--accent)' }}>Open client</Link>}
                    <details style={{ marginLeft: 'auto' }}>
                      <summary style={{ cursor: 'pointer', fontSize: 13, color: 'var(--grey)' }}>Edit</summary>
                      <form action={saveDeal} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginTop: 10 }}>
                        <input type="hidden" name="id" value={d.id} />
                        <label style={{ gridColumn: '1 / -1' }}><span style={S.label}>Title</span><input name="title" defaultValue={d.title} style={S.input} /></label>
                        <label><span style={S.label}>Company</span><input name="company" defaultValue={d.company || ''} style={S.input} /></label>
                        <label><span style={S.label}>Person</span><input name="contact_name" defaultValue={d.contact_name || ''} style={S.input} /></label>
                        <label><span style={S.label}>Handle</span><input name="contact_handle" defaultValue={d.contact_handle || ''} style={S.input} /></label>
                        <label><span style={S.label}>Value</span><input name="value" defaultValue={d.value || ''} style={S.input} /></label>
                        <label><span style={S.label}>Currency</span><select name="currency" defaultValue={d.currency} style={S.input}>{CURRENCIES.map(x => <option key={x}>{x}</option>)}</select></label>
                        <label><span style={S.label}>Confidence</span><input name="confidence" defaultValue={d.confidence} style={S.input} /></label>
                        <label><span style={S.label}>Stage</span><select name="stage" defaultValue={d.stage} style={S.input}>{STAGES.map(x => <option key={x}>{x}</option>)}</select></label>
                        <label style={{ gridColumn: '1 / -1' }}><span style={S.label}>Next action</span><input name="next_action" defaultValue={d.next_action || ''} style={S.input} /></label>
                        <label><span style={S.label}>By when</span><input name="next_action_on" type="date" defaultValue={d.next_action_on || ''} style={S.input} /></label>
                        <label><span style={S.label}>Lost because</span><input name="lost_reason" defaultValue={d.lost_reason || ''} style={S.input} /></label>
                        <label style={{ gridColumn: '1 / -1' }}><span style={S.label}>Notes</span><textarea name="notes" rows={2} defaultValue={d.notes || ''} style={S.input} /></label>
                        <div style={{ gridColumn: '1 / -1' }}><button className="btn" type="submit">Save</button></div>
                      </form>
                      <form action={deleteDeal} style={{ marginTop: 8 }}><input type="hidden" name="id" value={d.id} />
                        <button type="submit" style={{ border: 0, background: 'none', color: 'var(--red)', cursor: 'pointer', fontSize: 13 }}>Delete</button></form>
                    </details>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}
      {!all.length && <p style={{ color: 'var(--ink3)' }}>Nothing in the pipeline yet.</p>}
    </div>
  );
}

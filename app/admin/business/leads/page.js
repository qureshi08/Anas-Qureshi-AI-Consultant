// /admin/business/leads — the top of the funnel, built as a call list.
// The one method that has actually paid: Claude finds the person, Anas calls them, work follows.
// So every lead carries a reason to call and an opening line, and every call is logged with what
// they said, which is how the opener gets better instead of being guessed at again.
import Link from 'next/link';
import { createAdminClient } from '../../../../lib/supabase/admin';
import Chip from '../Chip';
import { day, S } from '../ui';
import Help from '../Help';
import { saveLead, logCall, leadToDeal, deleteLead } from '../actions';

export const dynamic = 'force-dynamic';

const STATUS = ['to_call', 'called', 'no_answer', 'callback', 'talking', 'dead', 'won'];
const OUTCOMES = [
  ['no_answer', 'No answer'], ['not_interested', 'Not interested'], ['interested', 'Interested'],
  ['callback', 'Call back later'], ['meeting', 'Meeting agreed'], ['won', 'Gave work'],
];
const ROLES = ['CA', 'Tax consultant', 'Accountant', 'Finance manager', 'Shop owner', 'Distributor', 'Software house', 'Other'];
const SOURCES = ['claude search', 'google maps', 'referral', 'instagram', 'linkedin', 'walk in', 'other'];

const digits = v => String(v || '').replace(/\D/g, '').replace(/^0/, '92');
const waLink = v => { const d = digits(v); return d.length >= 11 ? `https://wa.me/${d}` : null; };

export default async function Leads() {
  const db = createAdminClient();
  const [{ data: leads }, { data: calls }] = await Promise.all([
    db.from('biz_leads').select('*').order('updated_at', { ascending: false }),
    db.from('biz_lead_calls').select('*').order('called_on', { ascending: false }),
  ]);
  const all = leads || [];
  const todayStr = new Date().toISOString().slice(0, 10);

  const toCall = all.filter(l => l.status === 'to_call');
  const dueBack = all.filter(l => ['callback', 'no_answer'].includes(l.status) && (!l.next_call_on || l.next_call_on <= todayStr));
  const talking = all.filter(l => l.status === 'talking');
  const won = all.filter(l => l.status === 'won');
  const rest = all.filter(l => !toCall.includes(l) && !dueBack.includes(l) && !talking.includes(l) && !won.includes(l));
  const callList = [...toCall, ...dueBack];

  const Card = l => {
    const wa = waLink(l.whatsapp || l.phone);
    const history = (calls || []).filter(c => c.lead_id === l.id);
    return (
      <div key={l.id} style={S.card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 260px' }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <b style={{ fontSize: 17 }}>{l.business || l.name}</b>
              <Chip>{l.status}</Chip>
              {l.found_by === 'claude' && <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 999, background: 'var(--forest-fill)', color: 'var(--forest)' }}>found for you</span>}
            </div>
            <div style={{ fontSize: 13, color: 'var(--ink3)', marginTop: 3 }}>
              {[l.business ? l.name : null, l.role, l.city, l.source].filter(Boolean).join(' · ')}
            </div>
            {l.why && <div style={{ fontSize: 14, marginTop: 8 }}><span style={S.label}>Why call</span><div>{l.why}</div></div>}
            {l.opener && (
              <div style={{ fontSize: 14, marginTop: 10, padding: 12, background: 'var(--paper2)', borderRadius: 10 }}>
                <span style={S.label}>Say this first</span>
                <div style={{ marginTop: 4 }}>{l.opener}</div>
              </div>
            )}
            {l.notes && <div style={{ fontSize: 13, color: 'var(--ink3)', marginTop: 8 }}>{l.notes}</div>}
          </div>
          <div style={{ textAlign: 'right', fontSize: 13 }}>
            {l.phone && <div><a href={`tel:${l.phone}`} style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600, fontSize: 15 }}>{l.phone}</a></div>}
            {wa && <div style={{ marginTop: 4 }}><a href={wa} target="_blank" rel="noreferrer" style={{ color: 'var(--forest)', textDecoration: 'none' }}>WhatsApp</a></div>}
            {l.website && <div style={{ marginTop: 4 }}><a href={l.website.startsWith('http') ? l.website : `https://${l.website}`} target="_blank" rel="noreferrer" style={{ color: 'var(--ink3)', textDecoration: 'none' }}>Site</a></div>}
            <div style={{ color: 'var(--grey)', fontSize: 12, marginTop: 6 }}>
              {l.call_count ? `${l.call_count} call${l.call_count === 1 ? '' : 's'}` : 'never called'}
              {l.last_called_on ? `, last ${day(l.last_called_on)}` : ''}
            </div>
            {l.next_call_on && <div style={{ fontSize: 12, color: l.next_call_on <= todayStr ? 'var(--red)' : 'var(--ink3)' }}>call back {day(l.next_call_on)}</div>}
          </div>
        </div>

        <form action={logCall} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end', marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--line)' }}>
          <input type="hidden" name="lead_id" value={l.id} />
          <label style={{ flex: '0 1 130px' }}><span style={S.label}>What happened<Help k="what happened" /></span>
            <select name="outcome" style={S.input}>{OUTCOMES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
          <label style={{ flex: '0 1 110px' }}><span style={S.label}>How</span>
            <select name="channel" style={S.input}>{['call', 'whatsapp', 'email', 'in person'].map(x => <option key={x}>{x}</option>)}</select></label>
          <label style={{ flex: '3 1 220px' }}><span style={S.label}>What they said</span><input name="what_they_said" style={S.input} /></label>
          <label style={{ flex: '0 1 140px' }}><span style={S.label}>Call again on</span><input name="next_call_on" type="date" style={S.input} /></label>
          <button className="btn" type="submit">Log it</button>
        </form>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginTop: 10 }}>
          {!l.deal_id && ['talking', 'won', 'callback'].includes(l.status) && (
            <form action={leadToDeal}><input type="hidden" name="id" value={l.id} />
              <button className="btn ghost" style={{ padding: '5px 12px', fontSize: 13 }} type="submit">Put it in the pipeline</button></form>
          )}
          {l.deal_id && <Link href="/admin/business/pipeline" style={{ fontSize: 13, color: 'var(--accent)' }}>In the pipeline</Link>}
          {l.client_id && <Link href={`/admin/business/clients/${l.client_id}`} style={{ fontSize: 13, color: 'var(--forest)', fontWeight: 600 }}>Paying client</Link>}
          <details style={{ marginLeft: 'auto' }}>
            <summary style={{ cursor: 'pointer', fontSize: 13, color: 'var(--grey)' }}>
              Edit{history.length ? ` · ${history.length} logged` : ''}
            </summary>
            {!!history.length && (
              <div style={{ marginTop: 10, marginBottom: 10 }}>
                {history.map(h => (
                  <div key={h.id} style={{ fontSize: 13, padding: '6px 0', borderTop: '1px solid var(--line)' }}>
                    <b>{day(h.called_on)}</b> · {h.channel} · {h.outcome.replace(/_/g, ' ')}
                    {h.what_they_said && <div style={{ color: 'var(--ink3)' }}>{h.what_they_said}</div>}
                  </div>
                ))}
              </div>
            )}
            <form action={saveLead} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginTop: 10 }}>
              <input type="hidden" name="id" value={l.id} />
              <label><span style={S.label}>Person</span><input name="name" defaultValue={l.name || ''} style={S.input} /></label>
              <label><span style={S.label}>Business</span><input name="business" defaultValue={l.business || ''} style={S.input} /></label>
              <label><span style={S.label}>Role</span><input name="role" defaultValue={l.role || ''} style={S.input} /></label>
              <label><span style={S.label}>City</span><input name="city" defaultValue={l.city || ''} style={S.input} /></label>
              <label><span style={S.label}>Phone</span><input name="phone" defaultValue={l.phone || ''} style={S.input} /></label>
              <label><span style={S.label}>WhatsApp</span><input name="whatsapp" defaultValue={l.whatsapp || ''} style={S.input} /></label>
              <label><span style={S.label}>Email</span><input name="email" defaultValue={l.email || ''} style={S.input} /></label>
              <label><span style={S.label}>Website</span><input name="website" defaultValue={l.website || ''} style={S.input} /></label>
              <label><span style={S.label}>Status</span><select name="status" defaultValue={l.status} style={S.input}>{STATUS.map(x => <option key={x} value={x}>{x.replace(/_/g, ' ')}</option>)}</select></label>
              <label><span style={S.label}>Call again on</span><input name="next_call_on" type="date" defaultValue={l.next_call_on || ''} style={S.input} /></label>
              <label style={{ gridColumn: '1 / -1' }}><span style={S.label}>Why call</span><input name="why" defaultValue={l.why || ''} style={S.input} /></label>
              <label style={{ gridColumn: '1 / -1' }}><span style={S.label}>Opening line<Help k="opening line" /></span><textarea name="opener" rows={2} defaultValue={l.opener || ''} style={S.input} /></label>
              <label style={{ gridColumn: '1 / -1' }}><span style={S.label}>Notes</span><textarea name="notes" rows={2} defaultValue={l.notes || ''} style={S.input} /></label>
              <input type="hidden" name="found_by" value={l.found_by} />
              <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 12, alignItems: 'center' }}>
                <button className="btn" type="submit">Save</button>
              </div>
            </form>
            <form action={deleteLead} style={{ marginTop: 8 }}><input type="hidden" name="id" value={l.id} />
              <button type="submit" style={{ border: 0, background: 'none', color: 'var(--red)', cursor: 'pointer', fontSize: 13 }}>Delete this lead</button></form>
          </details>
        </div>
      </div>
    );
  };

  return (
    <div>
      <h2 style={S.h2}>Leads<Help k="leads" /></h2>
      <p style={S.sub}>
        {callList.length} to call now · {talking.length} talking · {won.length} gave work · {all.length} in total.
      </p>

      <div style={{ ...S.card, marginBottom: 20, background: 'var(--paper2)' }}>
        <b style={{ fontSize: 15 }}>The method that has actually paid</b>
        <p style={{ fontSize: 14, color: 'var(--ink3)', margin: '6px 0 0' }}>
          Claude finds the person, you cold call them, work follows. That is how Adeel came in.
          So every lead here carries a reason to call and a line to open with, and every call gets logged
          with what they said, because that is the only thing that makes the next opener better.
        </p>
      </div>

      <details style={{ ...S.card, marginBottom: 20 }}>
        <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Add a lead</summary>
        <form action={saveLead} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, marginTop: 14 }}>
          <input type="hidden" name="found_by" value="anas" />
          <label><span style={S.label}>Person</span><input name="name" style={S.input} /></label>
          <label><span style={S.label}>Business</span><input name="business" style={S.input} /></label>
          <label><span style={S.label}>Role</span><input name="role" list="roles" style={S.input} /><datalist id="roles">{ROLES.map(r => <option key={r} value={r} />)}</datalist></label>
          <label><span style={S.label}>City</span><input name="city" defaultValue="Islamabad" style={S.input} /></label>
          <label><span style={S.label}>Phone</span><input name="phone" style={S.input} /></label>
          <label><span style={S.label}>WhatsApp</span><input name="whatsapp" placeholder="same as phone if blank" style={S.input} /></label>
          <label><span style={S.label}>Email</span><input name="email" style={S.input} /></label>
          <label><span style={S.label}>Website</span><input name="website" style={S.input} /></label>
          <label><span style={S.label}>How you found them</span><input name="source" list="sources" style={S.input} /><datalist id="sources">{SOURCES.map(r => <option key={r} value={r} />)}</datalist></label>
          <label><span style={S.label}>Call on</span><input name="next_call_on" type="date" style={S.input} /></label>
          <label style={{ gridColumn: '1 / -1' }}><span style={S.label}>Why they are worth a call<Help k="why call" /></span><input name="why" placeholder="One line. What they probably do by hand today." style={S.input} /></label>
          <label style={{ gridColumn: '1 / -1' }}><span style={S.label}>Opening line<Help k="opening line" /></span><textarea name="opener" rows={2} placeholder="Leave it blank and I will write one." style={S.input} /></label>
          <div style={{ gridColumn: '1 / -1' }}><button className="btn" type="submit">Add lead</button></div>
        </form>
      </details>

      {!!callList.length && (
        <section style={{ marginBottom: 26 }}>
          <h3 style={{ fontSize: 16, fontWeight: 650, margin: '0 0 10px' }}>Call these</h3>
          <div style={{ display: 'grid', gap: 12 }}>{callList.map(Card)}</div>
        </section>
      )}

      {!!talking.length && (
        <section style={{ marginBottom: 26 }}>
          <h3 style={{ fontSize: 16, fontWeight: 650, margin: '0 0 10px' }}>Talking</h3>
          <div style={{ display: 'grid', gap: 12 }}>{talking.map(Card)}</div>
        </section>
      )}

      {!!won.length && (
        <section style={{ marginBottom: 26 }}>
          <h3 style={{ fontSize: 16, fontWeight: 650, margin: '0 0 10px' }}>Gave work</h3>
          <div style={{ display: 'grid', gap: 12 }}>{won.map(Card)}</div>
        </section>
      )}

      {!!rest.length && (
        <details>
          <summary style={{ cursor: 'pointer', fontWeight: 600, marginBottom: 10 }}>Everything else ({rest.length})</summary>
          <div style={{ display: 'grid', gap: 12 }}>{rest.map(Card)}</div>
        </details>
      )}

      {!all.length && <p style={{ color: 'var(--ink3)' }}>No leads yet. Add one above, or ask me in the chat to go and find some.</p>}
    </div>
  );
}

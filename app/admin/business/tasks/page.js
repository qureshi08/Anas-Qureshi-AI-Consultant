// /admin/business/tasks — every delivery to do across clients, overdue first.
import Link from 'next/link';
import { createAdminClient } from '../../../../lib/supabase/admin';
import { day, S } from '../ui';
import Help from '../Help';
import { saveTask, setTaskStatus, deleteTask } from '../actions';

export const dynamic = 'force-dynamic';
const PRIORITY = { 1: 'High', 2: 'Normal', 3: 'Low' };

export default async function Tasks() {
  const db = createAdminClient();
  const [{ data: tasks }, { data: clients }, { data: projects }] = await Promise.all([
    db.from('biz_tasks').select('*, biz_clients(id, name), biz_projects(name)').order('due_on', { nullsFirst: false }),
    db.from('biz_clients').select('id, name').order('name'),
    db.from('biz_projects').select('id, name, client_id').order('name'),
  ]);
  const all = tasks || [];
  const todayStr = new Date().toISOString().slice(0, 10);
  const open = all.filter(t => ['open', 'doing'].includes(t.status))
    .sort((a, b) => (a.priority - b.priority) || String(a.due_on || '9999').localeCompare(String(b.due_on || '9999')));
  const done = all.filter(t => t.status === 'done').slice(0, 20);

  const Row = t => (
    <div key={t.id} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '10px 0', borderTop: '1px solid var(--line)' }}>
      <form action={setTaskStatus}>
        <input type="hidden" name="id" value={t.id} /><input type="hidden" name="status" value={t.status === 'done' ? 'open' : 'done'} />
        <button type="submit" title={t.status === 'done' ? 'Reopen' : 'Done'} style={{
          width: 18, height: 18, borderRadius: 5, marginTop: 3, cursor: 'pointer',
          border: '1.5px solid ' + (t.status === 'done' ? 'var(--forest)' : 'var(--line)'),
          background: t.status === 'done' ? 'var(--forest)' : '#fff',
        }} />
      </form>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 15, fontWeight: t.priority === 1 ? 600 : 500, textDecoration: t.status === 'done' ? 'line-through' : 'none', color: t.status === 'done' ? 'var(--grey)' : 'var(--ink)' }}>{t.title}</div>
        <div style={{ fontSize: 12, color: 'var(--ink3)', marginTop: 2 }}>
          {t.biz_clients?.name && <Link href={`/admin/business/clients/${t.biz_clients.id}`} style={{ color: 'var(--accent)', textDecoration: 'none' }}>{t.biz_clients.name}</Link>}
          {t.biz_projects?.name ? ` · ${t.biz_projects.name}` : ''}
          {t.priority === 1 ? ' · high' : ''}
        </div>
      </div>
      <div style={{ fontSize: 12, color: t.due_on && t.due_on < todayStr && t.status !== 'done' ? 'var(--red)' : 'var(--ink3)', whiteSpace: 'nowrap', marginTop: 3 }}>{day(t.due_on) || '—'}</div>
      <form action={deleteTask}><input type="hidden" name="id" value={t.id} />
        <button type="submit" style={{ border: 0, background: 'none', color: 'var(--grey)', cursor: 'pointer' }}>×</button></form>
    </div>
  );

  return (
    <div>
      <h2 style={S.h2}>To do<Help k="to do" /></h2>
      <p style={S.sub}>{open.length} open · {open.filter(t => t.due_on && t.due_on < todayStr).length} past its date.</p>

      <div style={{ ...S.card, marginBottom: 20 }}>
        <form action={saveTask} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <label style={{ flex: '3 1 240px' }}><span style={S.label}>Task</span><input name="title" required style={S.input} /></label>
          <label style={{ flex: '1 1 150px' }}><span style={S.label}>Client</span>
            <select name="client_id" style={S.input}><option value="">None</option>{(clients || []).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label style={{ flex: '1 1 150px' }}><span style={S.label}>Project</span>
            <select name="project_id" style={S.input}><option value="">None</option>{(projects || []).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label style={{ flex: '1 1 140px' }}><span style={S.label}>Due</span><input name="due_on" type="date" style={S.input} /></label>
          <label style={{ flex: '0 1 110px' }}><span style={S.label}>Priority</span>
            <select name="priority" defaultValue="2" style={S.input}>{Object.entries(PRIORITY).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <button className="btn" type="submit">Add</button>
        </form>
      </div>

      <div style={S.card}>
        {!open.length && <p style={{ fontSize: 14, color: 'var(--ink3)', margin: 0 }}>Nothing open.</p>}
        {open.map(Row)}
      </div>

      {!!done.length && (
        <details style={{ ...S.card, marginTop: 14 }}>
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Done ({done.length})</summary>
          <div style={{ marginTop: 8 }}>{done.map(Row)}</div>
        </details>
      )}
    </div>
  );
}

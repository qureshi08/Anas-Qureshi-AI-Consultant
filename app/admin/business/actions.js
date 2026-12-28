'use server';
// Every write in the Business section. One guard, one place.
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createAdminClient } from '../../../lib/supabase/admin';
import { getAdminUser } from '../../../lib/requireAdmin';

const db = () => createAdminClient();
const s = (f, k) => { const v = f.get(k); const t = v == null ? '' : String(v).trim(); return t === '' ? null : t; };
const n = (f, k, d = 0) => { const v = s(f, k); if (v == null) return d; const x = Number(v.replace(/,/g, '')); return Number.isFinite(x) ? x : d; };
const uuid = v => (/^[0-9a-f-]{36}$/i.test(String(v || '')) ? String(v) : null);

async function guard() { if (!(await getAdminUser())) throw new Error('not allowed'); }
async function log(kind, summary, client_id = null, meta = {}) {
  await db().from('biz_log').insert({ kind, summary, client_id: uuid(client_id), meta });
}
function refresh(paths = []) {
  for (const p of ['/admin/business', '/admin/business/clients', '/admin/business/invoices', '/admin/business/money', '/admin/business/pipeline', '/admin/business/tasks', ...paths]) revalidatePath(p);
}

/* Clients ------------------------------------------------------------------ */
export async function saveClient(f) {
  await guard();
  const id = uuid(f.get('id'));
  const row = {
    name: s(f, 'name'), legal_name: s(f, 'legal_name'), contact_name: s(f, 'contact_name'),
    contact_email: s(f, 'contact_email'), contact_whatsapp: s(f, 'contact_whatsapp'),
    country: s(f, 'country'), currency: s(f, 'currency') || 'PKR', status: s(f, 'status') || 'active',
    source: s(f, 'source'), started_on: s(f, 'started_on'), notes: s(f, 'notes'),
  };
  if (!row.name) return;
  if (id) { await db().from('biz_clients').update(row).eq('id', id); }
  else {
    const { data } = await db().from('biz_clients').insert(row).select('id').single();
    await log('client', `Client added: ${row.name}`, data?.id);
  }
  refresh([`/admin/business/clients/${id}`]);
}
export async function deleteClient(f) {
  await guard();
  const id = uuid(f.get('id')); if (!id) return;
  await db().from('biz_clients').delete().eq('id', id);
  refresh(); redirect('/admin/business/clients');
}

/* Projects ----------------------------------------------------------------- */
export async function saveProject(f) {
  await guard();
  const id = uuid(f.get('id'));
  const client_id = uuid(f.get('client_id'));
  const row = {
    name: s(f, 'name'), summary: s(f, 'summary'), scope: s(f, 'scope'),
    model: s(f, 'model') || 'fixed', contract_value: n(f, 'contract_value'),
    currency: s(f, 'currency') || 'PKR', rate: s(f, 'rate') ? n(f, 'rate') : null,
    status: s(f, 'status') || 'building', start_date: s(f, 'start_date'),
    due_date: s(f, 'due_date'), notes: s(f, 'notes'),
    date_confirmed: f.get('date_confirmed') === 'on',
  };
  if (!row.name) return;
  if (id) await db().from('biz_projects').update(row).eq('id', id);
  else if (client_id) {
    await db().from('biz_projects').insert({ ...row, client_id });
    await log('project', `Project added: ${row.name}`, client_id);
  }
  refresh([`/admin/business/clients/${client_id}`]);
}
export async function deleteProject(f) {
  await guard();
  const id = uuid(f.get('id')); if (!id) return;
  await db().from('biz_projects').delete().eq('id', id);
  refresh([`/admin/business/clients/${uuid(f.get('client_id'))}`]);
}

/* Milestones ---------------------------------------------------------------- */
export async function saveMilestone(f) {
  await guard();
  const id = uuid(f.get('id'));
  const project_id = uuid(f.get('project_id'));
  const row = {
    title: s(f, 'title'), amount: n(f, 'amount'), currency: s(f, 'currency') || 'PKR',
    due_date: s(f, 'due_date'), status: s(f, 'status') || 'pending', notes: s(f, 'notes'),
    delivered_at: s(f, 'status') === 'delivered' ? (s(f, 'delivered_at') || new Date().toISOString().slice(0, 10)) : s(f, 'delivered_at'),
  };
  if (!row.title) return;
  if (id) await db().from('biz_milestones').update(row).eq('id', id);
  else if (project_id) await db().from('biz_milestones').insert({ ...row, project_id });
  refresh([`/admin/business/clients/${uuid(f.get('client_id'))}`]);
}
export async function setMilestoneStatus(f) {
  await guard();
  const id = uuid(f.get('id')), status = s(f, 'status'); if (!id || !status) return;
  const patch = { status };
  if (status === 'delivered') patch.delivered_at = new Date().toISOString().slice(0, 10);
  await db().from('biz_milestones').update(patch).eq('id', id);
  refresh([`/admin/business/clients/${uuid(f.get('client_id'))}`]);
}
export async function deleteMilestone(f) {
  await guard();
  const id = uuid(f.get('id')); if (!id) return;
  await db().from('biz_milestones').delete().eq('id', id);
  refresh([`/admin/business/clients/${uuid(f.get('client_id'))}`]);
}

/* Invoices ------------------------------------------------------------------ */
async function nextNumber() {
  const year = new Date().getFullYear();
  const { data } = await db().from('biz_invoices').select('number').like('number', `AQ-${year}-%`).order('number', { ascending: false }).limit(1);
  const last = data?.[0]?.number ? Number(String(data[0].number).split('-').pop()) : 0;
  return `AQ-${year}-${String(last + 1).padStart(3, '0')}`;
}
export async function createInvoice(f) {
  await guard();
  const client_id = uuid(f.get('client_id')); if (!client_id) return;
  const project_id = uuid(f.get('project_id'));
  const currency = s(f, 'currency') || 'PKR';
  const row = {
    number: s(f, 'number') || await nextNumber(), client_id, project_id,
    issue_date: s(f, 'issue_date') || new Date().toISOString().slice(0, 10),
    due_date: s(f, 'due_date'), currency, fx_to_pkr: n(f, 'fx_to_pkr', 1) || 1,
    tax: n(f, 'tax'), status: 'draft', terms: s(f, 'terms'), notes: s(f, 'notes'),
  };
  const { data, error } = await db().from('biz_invoices').insert(row).select('id').single();
  if (error) throw new Error(error.message);
  const desc = s(f, 'line_description'), price = n(f, 'line_amount');
  if (desc) await db().from('biz_invoice_lines').insert({ invoice_id: data.id, description: desc, qty: 1, unit_price: price, milestone_id: uuid(f.get('milestone_id')) });
  await log('invoice', `Invoice ${row.number} created`, client_id);
  refresh(); redirect(`/admin/business/invoices/${data.id}`);
}
export async function addInvoiceLine(f) {
  await guard();
  const invoice_id = uuid(f.get('invoice_id')); if (!invoice_id) return;
  const description = s(f, 'description'); if (!description) return;
  await db().from('biz_invoice_lines').insert({ invoice_id, description, qty: n(f, 'qty', 1) || 1, unit_price: n(f, 'unit_price') });
  refresh([`/admin/business/invoices/${invoice_id}`]);
}
export async function deleteInvoiceLine(f) {
  await guard();
  const id = Number(f.get('id')); const invoice_id = uuid(f.get('invoice_id'));
  if (!id) return;
  await db().from('biz_invoice_lines').delete().eq('id', id);
  refresh([`/admin/business/invoices/${invoice_id}`]);
}
export async function setInvoiceStatus(f) {
  await guard();
  const id = uuid(f.get('id')), status = s(f, 'status'); if (!id || !status) return;
  const patch = { status };
  if (status === 'sent') patch.sent_at = new Date().toISOString();
  await db().from('biz_invoices').update(patch).eq('id', id);
  const { data } = await db().from('biz_invoices').select('number, client_id').eq('id', id).single();
  await log('invoice', `Invoice ${data?.number} marked ${status}`, data?.client_id);
  refresh([`/admin/business/invoices/${id}`]);
}
export async function updateInvoice(f) {
  await guard();
  const id = uuid(f.get('id')); if (!id) return;
  await db().from('biz_invoices').update({
    issue_date: s(f, 'issue_date'), due_date: s(f, 'due_date'), tax: n(f, 'tax'),
    fx_to_pkr: n(f, 'fx_to_pkr', 1) || 1, terms: s(f, 'terms'), notes: s(f, 'notes'),
  }).eq('id', id);
  refresh([`/admin/business/invoices/${id}`]);
}
export async function deleteInvoice(f) {
  await guard();
  const id = uuid(f.get('id')); if (!id) return;
  await db().from('biz_invoices').delete().eq('id', id);
  refresh(); redirect('/admin/business/invoices');
}

/* Payments ------------------------------------------------------------------- */
export async function addPayment(f) {
  await guard();
  const amount = n(f, 'amount'); if (!amount) return;
  const invoice_id = uuid(f.get('invoice_id'));
  let client_id = uuid(f.get('client_id')), project_id = uuid(f.get('project_id'));
  if (invoice_id && !client_id) {
    const { data } = await db().from('biz_invoices').select('client_id, project_id').eq('id', invoice_id).single();
    client_id = data?.client_id || null; project_id = project_id || data?.project_id || null;
  }
  await db().from('biz_payments').insert({
    client_id, invoice_id, project_id, amount, currency: s(f, 'currency') || 'PKR',
    fx_to_pkr: n(f, 'fx_to_pkr', 1) || 1, paid_on: s(f, 'paid_on') || new Date().toISOString().slice(0, 10),
    method: s(f, 'method'), reference: s(f, 'reference'), notes: s(f, 'notes'),
  });
  // Cash basis: once an invoice is fully covered it is paid, otherwise partial.
  if (invoice_id) {
    const [{ data: inv }, { data: lines }, { data: pays }] = await Promise.all([
      db().from('biz_invoices').select('tax, number, client_id').eq('id', invoice_id).single(),
      db().from('biz_invoice_lines').select('qty, unit_price').eq('invoice_id', invoice_id),
      db().from('biz_payments').select('amount').eq('invoice_id', invoice_id),
    ]);
    const total = (lines || []).reduce((t, l) => t + Number(l.qty || 0) * Number(l.unit_price || 0), 0) + Number(inv?.tax || 0);
    const got = (pays || []).reduce((t, p) => t + Number(p.amount || 0), 0);
    await db().from('biz_invoices').update({ status: got + 0.01 >= total ? 'paid' : 'partial' }).eq('id', invoice_id);
  }
  await log('payment', `Payment received: ${s(f, 'currency') || 'PKR'} ${amount.toLocaleString('en-US')}`, client_id, { method: s(f, 'method') });
  refresh([`/admin/business/invoices/${invoice_id}`, `/admin/business/clients/${client_id}`]);
}
export async function deletePayment(f) {
  await guard();
  const id = uuid(f.get('id')); if (!id) return;
  await db().from('biz_payments').delete().eq('id', id);
  refresh();
}

/* Expenses -------------------------------------------------------------------- */
export async function saveExpense(f) {
  await guard();
  const id = uuid(f.get('id'));
  const amount = n(f, 'amount'); if (!amount && !id) return;
  const row = {
    spent_on: s(f, 'spent_on') || new Date().toISOString().slice(0, 10),
    category: s(f, 'category') || 'tools', vendor: s(f, 'vendor'), description: s(f, 'description'),
    amount, currency: s(f, 'currency') || 'PKR', fx_to_pkr: n(f, 'fx_to_pkr', 1) || 1,
    project_id: uuid(f.get('project_id')), billable: f.get('billable') === 'on',
    recurring: s(f, 'recurring'), notes: s(f, 'notes'),
  };
  if (id) await db().from('biz_expenses').update(row).eq('id', id);
  else await db().from('biz_expenses').insert(row);
  refresh();
}
export async function deleteExpense(f) {
  await guard();
  const id = uuid(f.get('id')); if (!id) return;
  await db().from('biz_expenses').delete().eq('id', id);
  refresh();
}

/* Pipeline --------------------------------------------------------------------- */
export async function saveDeal(f) {
  await guard();
  const id = uuid(f.get('id'));
  const row = {
    title: s(f, 'title'), company: s(f, 'company'), contact_name: s(f, 'contact_name'),
    contact_channel: s(f, 'contact_channel'), contact_handle: s(f, 'contact_handle'),
    source: s(f, 'source'), stage: s(f, 'stage') || 'new', value: n(f, 'value'),
    currency: s(f, 'currency') || 'PKR', confidence: Math.max(0, Math.min(100, n(f, 'confidence', 30))),
    next_action: s(f, 'next_action'), next_action_on: s(f, 'next_action_on'),
    lost_reason: s(f, 'lost_reason'), notes: s(f, 'notes'), updated_at: new Date().toISOString(),
  };
  if (!row.title) return;
  if (id) await db().from('biz_deals').update(row).eq('id', id);
  else await db().from('biz_deals').insert(row);
  refresh();
}
export async function setDealStage(f) {
  await guard();
  const id = uuid(f.get('id')), stage = s(f, 'stage'); if (!id || !stage) return;
  await db().from('biz_deals').update({ stage, updated_at: new Date().toISOString() }).eq('id', id);
  const { data } = await db().from('biz_deals').select('title').eq('id', id).single();
  await log('deal', `${data?.title}: moved to ${stage}`);
  refresh();
}
// A won deal becomes a real client, so the books pick it up from here on.
export async function dealToClient(f) {
  await guard();
  const id = uuid(f.get('id')); if (!id) return;
  const { data: d } = await db().from('biz_deals').select('*').eq('id', id).single();
  if (!d) return;
  if (d.client_id) redirect(`/admin/business/clients/${d.client_id}`);
  const { data: c } = await db().from('biz_clients').insert({
    name: d.company || d.title, contact_name: d.contact_name, contact_whatsapp: d.contact_channel === 'whatsapp' ? d.contact_handle : null,
    contact_email: d.contact_channel === 'email' ? d.contact_handle : null, currency: d.currency || 'PKR',
    source: d.source, started_on: new Date().toISOString().slice(0, 10), notes: d.notes,
  }).select('id').single();
  await db().from('biz_projects').insert({
    client_id: c.id, name: d.title, model: 'fixed', contract_value: d.value || 0,
    currency: d.currency || 'PKR', status: 'discovery', start_date: new Date().toISOString().slice(0, 10),
  });
  await db().from('biz_deals').update({ stage: 'won', client_id: c.id, updated_at: new Date().toISOString() }).eq('id', id);
  await log('deal', `Won: ${d.title}`, c.id);
  refresh(); redirect(`/admin/business/clients/${c.id}`);
}
export async function deleteDeal(f) {
  await guard();
  const id = uuid(f.get('id')); if (!id) return;
  await db().from('biz_deals').delete().eq('id', id);
  refresh();
}

/* Tasks ---------------------------------------------------------------------- */
export async function saveTask(f) {
  await guard();
  const id = uuid(f.get('id'));
  const row = {
    title: s(f, 'title'), client_id: uuid(f.get('client_id')), project_id: uuid(f.get('project_id')),
    deal_id: uuid(f.get('deal_id')), due_on: s(f, 'due_on'), priority: n(f, 'priority', 2) || 2,
    status: s(f, 'status') || 'open', notes: s(f, 'notes'),
  };
  if (!row.title) return;
  if (id) await db().from('biz_tasks').update(row).eq('id', id);
  else await db().from('biz_tasks').insert(row);
  refresh([`/admin/business/clients/${row.client_id}`]);
}
export async function setTaskStatus(f) {
  await guard();
  const id = uuid(f.get('id')), status = s(f, 'status') || 'done'; if (!id) return;
  await db().from('biz_tasks').update({ status, done_at: status === 'done' ? new Date().toISOString() : null }).eq('id', id);
  refresh([`/admin/business/clients/${uuid(f.get('client_id'))}`]);
}
export async function deleteTask(f) {
  await guard();
  const id = uuid(f.get('id')); if (!id) return;
  await db().from('biz_tasks').delete().eq('id', id);
  refresh([`/admin/business/clients/${uuid(f.get('client_id'))}`]);
}

/* Hours ----------------------------------------------------------------------- */
export async function addTime(f) {
  await guard();
  const project_id = uuid(f.get('project_id')), hours = n(f, 'hours');
  if (!project_id || !hours) return;
  await db().from('biz_time').insert({ project_id, hours, worked_on: s(f, 'worked_on') || new Date().toISOString().slice(0, 10), note: s(f, 'note') });
  refresh([`/admin/business/clients/${uuid(f.get('client_id'))}`]);
}
export async function deleteTime(f) {
  await guard();
  const id = Number(f.get('id')); if (!id) return;
  await db().from('biz_time').delete().eq('id', id);
  refresh([`/admin/business/clients/${uuid(f.get('client_id'))}`]);
}

/* Leads ------------------------------------------------------------------- */
const LEAD_STATUS = ['to_call', 'called', 'no_answer', 'callback', 'talking', 'dead', 'won'];

export async function saveLead(f) {
  await guard();
  const id = uuid(f.get('id'));
  const row = {
    name: s(f, 'name'), business: s(f, 'business'), role: s(f, 'role'), city: s(f, 'city'),
    phone: s(f, 'phone'), whatsapp: s(f, 'whatsapp') || s(f, 'phone'), email: s(f, 'email'),
    website: s(f, 'website'), source: s(f, 'source'), found_by: s(f, 'found_by') || 'anas',
    why: s(f, 'why'), opener: s(f, 'opener'), notes: s(f, 'notes'),
    next_call_on: s(f, 'next_call_on'), updated_at: new Date().toISOString(),
  };
  if (LEAD_STATUS.includes(s(f, 'status'))) row.status = s(f, 'status');
  if (!row.name && !row.business) return;
  if (id) await db().from('biz_leads').update(row).eq('id', id);
  else {
    await db().from('biz_leads').insert(row);
    await log('lead', `Lead added: ${row.business || row.name}`);
  }
  refresh(['/admin/business/leads']);
}

// One call logged: it moves the lead, counts the attempt and keeps what they actually said.
export async function logCall(f) {
  await guard();
  const lead_id = uuid(f.get('lead_id')); const outcome = s(f, 'outcome');
  if (!lead_id || !outcome) return;
  const called_on = s(f, 'called_on') || new Date().toISOString().slice(0, 10);
  await db().from('biz_lead_calls').insert({
    lead_id, called_on, channel: s(f, 'channel') || 'call', outcome, what_they_said: s(f, 'what_they_said'),
  });
  const { data: lead } = await db().from('biz_leads').select('call_count, business, name').eq('id', lead_id).single();
  const map = { no_answer: 'no_answer', not_interested: 'dead', interested: 'talking', callback: 'callback', meeting: 'talking', won: 'won' };
  const patch = {
    status: map[outcome] || 'called',
    call_count: Number(lead?.call_count || 0) + 1,
    last_called_on: called_on,
    next_call_on: s(f, 'next_call_on'),
    updated_at: new Date().toISOString(),
  };
  if (outcome === 'not_interested') patch.dead_reason = s(f, 'what_they_said');
  await db().from('biz_leads').update(patch).eq('id', lead_id);
  await log('lead', `${lead?.business || lead?.name}: ${outcome.replace(/_/g, ' ')}`);
  refresh(['/admin/business/leads']);
}

// A lead that is talking belongs in the pipeline, where it gets a value and a next action.
export async function leadToDeal(f) {
  await guard();
  const id = uuid(f.get('id')); if (!id) return;
  const { data: l } = await db().from('biz_leads').select('*').eq('id', id).single();
  if (!l) return;
  if (l.deal_id) { refresh(['/admin/business/pipeline']); redirect('/admin/business/pipeline'); }
  const { data: d } = await db().from('biz_deals').insert({
    title: `Work for ${l.business || l.name}`, company: l.business, contact_name: l.name,
    contact_channel: l.whatsapp ? 'whatsapp' : 'phone', contact_handle: l.whatsapp || l.phone,
    source: l.source, stage: 'talking', currency: 'PKR', confidence: 30,
    next_action: 'Agree what they need and put a price on it', notes: [l.why, l.notes].filter(Boolean).join('\n'),
  }).select('id').single();
  await db().from('biz_leads').update({ deal_id: d.id, status: 'talking', updated_at: new Date().toISOString() }).eq('id', id);
  await log('deal', `From a call: ${l.business || l.name} is in the pipeline`);
  refresh(['/admin/business/leads', '/admin/business/pipeline']);
  redirect('/admin/business/pipeline');
}

export async function deleteLead(f) {
  await guard();
  const id = uuid(f.get('id')); if (!id) return;
  await db().from('biz_leads').delete().eq('id', id);
  refresh(['/admin/business/leads']);
}

// Owner draws and reserves. A draw is not an expense, it is equity going out, so it lives in its
// own table and never touches the profit and loss.
export async function addDraw(f) {
  await guard();
  const kind = s(f, 'kind') || 'draw';
  const amount = n(f, 'amount');
  if (!amount) return;
  await db().from('biz_draws').insert({
    happened_on: s(f, 'happened_on') || new Date().toISOString().slice(0, 10),
    kind, amount, currency: s(f, 'currency') || 'PKR', fx_to_pkr: n(f, 'fx_to_pkr', 1) || 1,
    note: s(f, 'note'),
  });
  await log('money', `${kind.replace(/_/g, ' ')}: ${amount.toLocaleString()}`);
  refresh(['/admin/business/money', '/admin/business']);
}

export async function deleteDraw(f) {
  await guard();
  const id = uuid(f.get('id')); if (!id) return;
  await db().from('biz_draws').delete().eq('id', id);
  refresh(['/admin/business/money', '/admin/business']);
}

// /filer intake assistant: start a chat, resume it, or send a message.
// The server keeps the full history in Supabase; the browser only holds the intake id.
import { createAdminClient } from '../../../../lib/supabase/admin';
import { FILER_SYSTEM, FILER_EXTRACT, FILER_WELCOME } from '../../../../lib/filer/prompt';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function notify(subject, text) {
  const k = process.env.RESEND_API_KEY;
  if (!k) return;
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${k}` },
      body: JSON.stringify({ from: 'Filer intake <onboarding@resend.dev>', to: [process.env.NOTIFY_EMAIL || 'muhammadanasq@gmail.com'], subject, text }),
    });
  } catch (e) { console.error('notify failed:', e?.message); }
}

const STEPS = ['name', 'whatsapp', 'case_type', 'filed_before', 'income_annual', 'bank_accounts', 'property'];
function progressOf(d) { return Math.round(100 * STEPS.filter(k => d && d[k]).length / STEPS.length); }

// Passwords, PINs and OTPs are never stored, even if someone types one.
function hideSecrets(t) {
  return t.replace(/((?:password|passwd|pass ?word|pin|otp|پاس ?ورڈ)\s*(?:is|hai|ہے|:|=)?\s*)(\S+)/gi, '$1[hidden]');
}

function mergeData(old, add) {
  const out = { ...(old || {}) };
  for (const [k, v] of Object.entries(add || {})) {
    if (v === null || v === undefined || v === '' || (Array.isArray(v) && !v.length)) continue;
    // Only a full Pakistani mobile number counts (it also triggers the lead email).
    if (k === 'whatsapp' && String(v).replace(/\D/g, '').replace(/^92/, '0').length !== 11) continue;
    // A model sometimes echoes a template or a confused reply back as a value; keep those out.
    if (typeof v === 'string' && (/^<.*>$/.test(v.trim()) || /^(maslan|matlab|kya|what|\?+|unknown username)$/i.test(v.trim()))) continue;
    out[k] = typeof v === 'object' && !Array.isArray(v) ? JSON.stringify(v) : v;
  }
  return out;
}

// Each Groq model has its own free per minute limit, so a busy minute on one falls through to the next.
const REPLY_MODELS = ['qwen/qwen3.8-27b', 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'];
const FACT_MODELS = ['openai/gpt-oss-20b', 'openai/gpt-oss-120b', 'qwen/qwen3.8-27b'];
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Decided in code, not left to the model: the script of the person's latest message.
function scriptOf(text) {
  const ar = (text.match(/[\u0600-\u06FF]/g) || []).length, la = (text.match(/[A-Za-z]/g) || []).length;
  if (ar > la) return 'URDU SCRIPT: write your whole reply in Urdu script (اردو), everyday spoken Urdu. No Roman letters except brand names.';
  if (/\b(hai|hain|hoon|hun|nahi|nahin|kya|mera|meri|mere|mein|ka|ki|ke|aap|ap|saal|kar|tha|thi|ghar|kitna|kitne|bhi|aur|haan|ji|acha|theek|maslan|matlab|chahiye|kia|kay|ky|dakho|dekho|liye|liay|sakti|sakta|hy|ha|bta|bata|wala|wali|hazar|hazaar|mahine|mahina|lakh|bhej|dunga|dungi|nai|koi)\b/i.test(text)) return 'ROMAN URDU: write your whole reply in Roman Urdu (Urdu in English letters), like a WhatsApp message.';
  return 'ENGLISH: write your whole reply in simple English. Do not use any Urdu or Roman Urdu words.';
}

async function groq(models, messages, json) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error('GROQ_API_KEY missing');
  let last = '';
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const body = { model, messages, temperature: json ? 0.1 : 0.5, max_completion_tokens: 1500 };
      if (model.startsWith('openai/')) body.reasoning_effort = 'low';
      if (json) body.response_format = { type: 'json_object' };
      const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify(body),
      });
      const j = await r.json().catch(() => ({}));
      if (r.status === 429) {
        last = j?.error?.message || 'rate limited';
        const wait = parseFloat((last.match(/try again in ([\d.]+)s/) || [])[1]);
        if (wait && wait <= 14) { await sleep(wait * 1000 + 300); continue; }  // free tier: a short wait beats a failed reply
        break; // long wait: move to the next model
      }
      const txt = (j?.choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
      last = j?.error?.message || txt.slice(0, 200);
      if (!txt) continue;
      if (!json) return txt;
      try { return JSON.parse((txt.match(/\{[\s\S]*\}/) || [txt])[0]); } catch {}
    }
  }
  throw new Error('no usable answer: ' + last);
}

const asText = m => m.role === 'file' ? `[I attached a file: ${m.content}]` : m.content;

// Call 1: the chat reply, plain text, in the person's language.
// The summary is built from the saved fields, never written by a model: a model once named Anas as the taxpayer.
const SUMMARY_LABELS = [['case_type', 'Case'], ['employer_or_work', 'Work'], ['city', 'City'], ['income_annual', 'Income'], ['filed_before', 'Filed before'], ['years_to_file', 'Years to file'], ['bank_accounts', 'Banks'], ['property', 'Property'], ['vehicles', 'Vehicles'], ['loans', 'Loans'], ['documents_promised', 'Documents promised']];
function summaryOf(d) {
  const lines = [`Name: ${d.name || '?'}`];
  for (const [k, label] of SUMMARY_LABELS) if (d[k]) lines.push(`${label}: ${d[k]}`);
  return lines.join('\n').slice(0, 2000);
}

async function askReply(history, data) {
  const known = Object.keys(data || {}).length ? JSON.stringify(data) : 'nothing yet';
  const users = history.filter(m => m.role === 'user').map(m => m.content || '');
  const lastUser = users[users.length - 1] || '';
  // One word answers ("Salaried", "M.Hassan") say nothing about the script, so use their last real sentence.
  const scriptText = [...users].reverse().find(t => t.trim().split(/\s+/).length >= 3) || lastUser;
  const lastAsk = [...history].reverse().find(m => m.role === 'assistant')?.content || '';
  // Worked out in code so no item gets skipped: what is still missing, in the order to ask.
  const d = data || {};
  const order = ['name', 'whatsapp', 'case_type', ...(/salar|naukri|job/i.test((d.case_type || '') + ' ' + lastUser) ? ['employer_or_work'] : []), 'filed_before', 'income_annual', 'bank_accounts', 'property', 'ig_handle', 'documents_promised'];
  const missing = order.filter(k => !d[k] && !(k === 'property' && d.vehicles));
  const reply = await groq(REPLY_MODELS, [
    { role: 'system', content: FILER_SYSTEM + `\n\n== ALREADY GATHERED BEFORE THEIR LATEST MESSAGE (never ask these again) ==\n${known}` },
    ...history.slice(-30).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: asText(m) })),
    { role: 'system', content: `Your last question was: "${lastAsk.slice(-220)}". Their latest message "${lastUser.slice(0, 200)}" is most likely the answer to it. If it is a real answer, accept it in two or three words and ask the NEXT missing item; never ask the same item again. Still missing before their latest message, in order: ${missing.join(', ') || 'nothing, wrap up'} (documents_promised = ask them to attach documents or send them on WhatsApp). If it is a question, answer it first. If you do not clearly understand it or it does not fit the question, do not accept it: say you did not understand and ask the same question again, simpler, with an example. Language for THIS reply: ${scriptOf(scriptText)} Write only the message.` },
  ], false);
  return reply.replace(/^\s*(reply|assistant)\s*:\s*/i, '').replace(/^"|"$/g, '')
    .replace(/\bmisal(\s+ke\s+taur\s+(pe|par))?\s*:?/gi, 'jaise ').replace(/\bchaliye\b/gi, 'chalain').replace(/\s+[\u2013\u2014]\s+/g, ', ').replace(/[\u2011\u2013\u2014]/g, ' ');  // no dashes in what the person reads
}

// Call 2: the facts in the latest message, as JSON. Runs at the same time as call 1.
async function askFacts(history, data, fileCount) {
  const lastUser = [...history].reverse().find(m => m.role !== 'assistant');
  const idx = history.lastIndexOf(lastUser);
  const q = [...history.slice(0, idx)].reverse().find(m => m.role === 'assistant')?.content || '';
  try {
    const o = await groq(FACT_MODELS, [
      { role: 'system', content: FILER_EXTRACT },
      { role: 'user', content: `Data so far: ${JSON.stringify(data || {})}\nFiles attached so far: ${fileCount}\n\nAssistant asked: ${q}\nUser's latest message: ${lastUser ? asText(lastUser) : ''}` },
    ], true);
    return { data: o?.data && typeof o.data === 'object' ? o.data : {}, complete: o?.complete === true, summary: o?.summary || '' };
  } catch (e) { console.error('filer facts error', e?.message); return { data: {}, complete: false, summary: '' }; }
}

export async function POST(req) {
  let body = {};
  try { body = await req.json(); } catch {}
  const admin = createAdminClient();
  const action = body.action;

  if (action === 'start') {
    // One link goes to everyone, so the Instagram handle is asked in the chat, never read from the link.
    const { data, error } = await admin.from('filer_intakes').insert({ data: {} }).select('id').single();
    if (error) return Response.json({ error: 'could not start' }, { status: 500 });
    await admin.from('filer_messages').insert({ intake_id: data.id, role: 'assistant', content: FILER_WELCOME });
    return Response.json({ id: data.id, messages: [{ role: 'assistant', content: FILER_WELCOME }] });
  }

  const id = body.id;
  if (!UUID.test(id || '')) return Response.json({ error: 'bad id' }, { status: 400 });
  const { data: intake } = await admin.from('filer_intakes').select('*').eq('id', id).maybeSingle();
  if (!intake) return Response.json({ error: 'not found' }, { status: 404 });

  if (action === 'history') {
    const { data: msgs } = await admin.from('filer_messages').select('role,content,created_at').eq('intake_id', id).order('id');
    return Response.json({ messages: msgs || [], progress: progressOf(intake.data), complete: intake.status !== 'in_progress' });
  }

  if (action === 'message') {
    const text = typeof body.text === 'string' ? body.text.trim().slice(0, 2000) : '';
    const afterFile = body.afterFile === true;
    if (!text && !afterFile) return Response.json({ error: 'empty' }, { status: 400 });
    const { count } = await admin.from('filer_messages').select('id', { count: 'exact', head: true }).eq('intake_id', id).in('role', ['user', 'file']);
    if ((count || 0) >= 150) return Response.json({ reply: 'Thank you! Anas will continue with you on WhatsApp.' });
    if (text) await admin.from('filer_messages').insert({ intake_id: id, role: 'user', content: hideSecrets(text) });
    const { data: hist } = await admin.from('filer_messages').select('role,content').eq('intake_id', id).order('id');
    const { count: fileCount } = await admin.from('filer_files').select('id', { count: 'exact', head: true }).eq('intake_id', id);
    let out;
    try {
      const [reply, facts] = await Promise.all([askReply(hist || [], intake.data), askFacts(hist || [], intake.data, fileCount || 0)]);
      out = { reply, ...facts };
    }
    catch (e) {
      console.error('filer model error', e?.message);
      return Response.json({ reply: 'Sorry, a small technical problem. Please send your message again in a minute. / معذرت، ایک منٹ بعد دوبارہ بھیجیں۔' });
    }
    const data = mergeData(intake.data, out.data);
    const update = { data, updated_at: new Date().toISOString() };
    for (const k of ['name', 'whatsapp', 'ig_handle', 'case_type']) if (data[k] && typeof data[k] === 'string') update[k] = data[k].slice(0, 120);
    if (out.complete === true && intake.status === 'in_progress') { update.status = 'complete'; update.summary = summaryOf(data); }
    await admin.from('filer_intakes').update(update).eq('id', id);
    await admin.from('filer_messages').insert({ intake_id: id, role: 'assistant', content: out.reply.slice(0, 4000) });
    const link = 'https://anas-qureshi-ai-consultant.vercel.app/admin/filer';
    if (update.status === 'complete') {
      await notify(`Filer intake complete: ${data.name || 'no name'}`, `${update.summary || ''}\n\nWhatsApp: ${data.whatsapp || '?'}\nInstagram: ${data.ig_handle || '?'}\n\n${link}`);
    } else if (data.whatsapp && !intake.notified) {
      await admin.from('filer_intakes').update({ notified: true }).eq('id', id);
      await notify(`New filer lead: ${data.name || 'no name'}`, `WhatsApp: ${data.whatsapp}\nInstagram: ${data.ig_handle || '?'}\nCase: ${data.case_type || '?'}\n\nThey are still in the chat. ${link}`);
    }
    return Response.json({ reply: out.reply, progress: progressOf(data), complete: update.status === 'complete' || intake.status !== 'in_progress' });
  }

  return Response.json({ error: 'unknown action' }, { status: 400 });
}

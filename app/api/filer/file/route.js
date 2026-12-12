// /filer documents. Step 1 (action "url"): the server hands out a one time signed upload URL
// into the private filer-docs bucket, so big PDFs go straight to Supabase and skip Vercel's body limit.
// Step 2 (action "done"): the server checks the object exists and records it against the intake.
import { createAdminClient } from '../../../../lib/supabase/admin';

export const dynamic = 'force-dynamic';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const OK_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
const MAX = 10 * 1024 * 1024;

export async function POST(req) {
  let b = {};
  try { b = await req.json(); } catch {}
  if (!UUID.test(b.id || '')) return Response.json({ error: 'bad id' }, { status: 400 });
  const admin = createAdminClient();
  const { data: intake } = await admin.from('filer_intakes').select('id').eq('id', b.id).maybeSingle();
  if (!intake) return Response.json({ error: 'not found' }, { status: 404 });

  if (b.action === 'url') {
    const mime = String(b.mime || '').toLowerCase();
    if (!OK_TYPES.includes(mime)) return Response.json({ error: 'Only PDF or photos (JPG, PNG) please.' }, { status: 400 });
    if (!(b.size > 0) || b.size > MAX) return Response.json({ error: 'File must be under 10 MB.' }, { status: 400 });
    const { count } = await admin.from('filer_files').select('id', { count: 'exact', head: true }).eq('intake_id', b.id);
    if ((count || 0) >= 40) return Response.json({ error: 'Too many files here; please send the rest on WhatsApp.' }, { status: 400 });
    const safe = String(b.name || 'file').replace(/[^\w.\-]+/g, '_').slice(-80);
    const path = `${b.id}/${Date.now()}_${safe}`;
    const { data, error } = await admin.storage.from('filer-docs').createSignedUploadUrl(path);
    if (error) return Response.json({ error: 'upload not available' }, { status: 500 });
    return Response.json({ path, token: data.token });
  }

  if (b.action === 'done') {
    const path = String(b.path || '');
    if (!path.startsWith(`${b.id}/`) || path.includes('..')) return Response.json({ error: 'bad path' }, { status: 400 });
    const folder = path.slice(0, path.lastIndexOf('/')), base = path.slice(path.lastIndexOf('/') + 1);
    const { data: found } = await admin.storage.from('filer-docs').list(folder, { search: base });
    const obj = (found || []).find(o => o.name === base);
    if (!obj) return Response.json({ error: 'file not found' }, { status: 400 });
    const name = String(b.name || base).slice(0, 120);
    await admin.from('filer_files').insert({ intake_id: b.id, path, file_name: name, mime: obj.metadata?.mimetype || null, size: obj.metadata?.size || null });
    await admin.from('filer_messages').insert({ intake_id: b.id, role: 'file', content: name });
    await admin.from('filer_intakes').update({ updated_at: new Date().toISOString() }).eq('id', b.id);
    return Response.json({ ok: true });
  }

  return Response.json({ error: 'unknown action' }, { status: 400 });
}

'use server';
import { revalidatePath } from 'next/cache';
import { createAdminClient } from '../../../lib/supabase/admin';
import { getAdminUser } from '../../../lib/requireAdmin';

const OK = ['in_progress', 'complete', 'filed', 'paid', 'dropped'];

export async function setFilerStatus(formData) {
  if (!(await getAdminUser())) throw new Error('not allowed');
  const id = String(formData.get('id') || ''), status = String(formData.get('status') || '');
  if (!OK.includes(status)) return;
  await createAdminClient().from('filer_intakes').update({ status, updated_at: new Date().toISOString() }).eq('id', id);
  revalidatePath('/admin/filer');
}

// Delete intakes with everything they hold: messages, file rows and the stored documents.
async function wipe(admin, ids) {
  if (!ids.length) return;
  const { data: files } = await admin.from('filer_files').select('path').in('intake_id', ids);
  const paths = (files || []).map(f => f.path).filter(Boolean);
  if (paths.length) await admin.storage.from('filer-docs').remove(paths);
  await admin.from('filer_files').delete().in('intake_id', ids);
  await admin.from('filer_messages').delete().in('intake_id', ids);
  await admin.from('filer_intakes').delete().in('id', ids);
}

export async function deleteFiler(formData) {
  if (!(await getAdminUser())) throw new Error('not allowed');
  const id = String(formData.get('id') || '');
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  await wipe(createAdminClient(), [id]);
  revalidatePath('/admin/filer');
}

// Intakes where the person never typed or attached anything (only the welcome message).
export async function deleteEmptyFilers() {
  if (!(await getAdminUser())) throw new Error('not allowed');
  const admin = createAdminClient();
  const { data: intakes } = await admin.from('filer_intakes').select('id');
  const { data: real } = await admin.from('filer_messages').select('intake_id').in('role', ['user', 'file']);
  const keep = new Set((real || []).map(r => r.intake_id));
  await wipe(admin, (intakes || []).map(i => i.id).filter(id => !keep.has(id)));
  revalidatePath('/admin/filer');
}

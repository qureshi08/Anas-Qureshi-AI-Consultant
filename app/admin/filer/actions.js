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

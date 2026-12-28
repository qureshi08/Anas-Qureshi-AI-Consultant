// Shared bits for the Business section. Money is stored in its own currency with an fx rate to
// PKR on every row, so every total here adds up in PKR and old rows never move when the rate does.
export const CURRENCIES = ['PKR', 'USD', 'AED', 'SAR', 'EUR', 'GBP'];
export const pkr = row => Number(row.amount || 0) * Number(row.fx_to_pkr || 1);

export function money(amount, currency = 'PKR') {
  const n = Number(amount || 0);
  const s = n.toLocaleString('en-US', { maximumFractionDigits: 0 });
  return `${currency === 'PKR' ? 'PKR' : currency} ${s}`;
}
export const big = n => `PKR ${Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
export const day = d => d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
export const shortDay = d => d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '';
export const today = () => new Date().toISOString().slice(0, 10);
// A date nobody has agreed with the client is marked, so it never gets read as a promise.
export const dueDate = (d, confirmed) => !d ? 'no date' : confirmed ? day(d) : `${day(d)} (est)`;

export const invoiceTotal = inv =>
  (inv.biz_invoice_lines || []).reduce((s, l) => s + Number(l.qty || 0) * Number(l.unit_price || 0), 0) + Number(inv.tax || 0);

export const STAGES = ['new', 'talking', 'scoping', 'proposal', 'negotiation', 'won', 'lost'];
export const PROJECT_STATUS = ['discovery', 'building', 'delivered', 'maintenance', 'closed'];
export const MILESTONE_STATUS = ['pending', 'in_progress', 'delivered', 'invoiced', 'paid'];
export const INVOICE_STATUS = ['draft', 'sent', 'partial', 'paid', 'void'];
export const EXPENSE_CATEGORIES = ['tools', 'api', 'hosting', 'hardware', 'internet', 'travel', 'fees', 'tax', 'other'];
export const METHODS = ['bank', 'wise', 'payoneer', 'jazzcash', 'easypaisa', 'cash', 'crypto', 'other'];

// Styles, kept here so every page in the section looks like one thing.
export const S = {
  h2: { fontSize: 26, fontWeight: 700, letterSpacing: '-.03em', margin: '0 0 2px' },
  sub: { fontSize: 14, color: 'var(--ink3)', margin: '0 0 20px' },
  card: { background: 'var(--paper)', border: '1px solid var(--line)', borderRadius: 16, padding: 16 },
  label: { fontSize: 11, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--grey)', fontWeight: 600 },
  input: { width: '100%', padding: '8px 10px', border: '1px solid var(--line)', borderRadius: 9, fontSize: 14, background: '#fff', fontFamily: 'inherit', color: 'var(--ink)' },
  th: { textAlign: 'left', fontSize: 11, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--grey)', fontWeight: 600, padding: '0 10px 8px', whiteSpace: 'nowrap' },
  td: { padding: '10px', borderTop: '1px solid var(--line)', fontSize: 14, verticalAlign: 'top' },
  num: { textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' },
};
export const chipColor = s => {
  if (['paid', 'won', 'delivered', 'active', 'done'].includes(s)) return { background: 'var(--forest-fill)', color: 'var(--forest)' };
  if (['lost', 'void', 'dropped', 'ended'].includes(s)) return { background: 'rgba(0,0,0,.06)', color: 'var(--grey)' };
  if (['sent', 'invoiced', 'negotiation', 'partial'].includes(s)) return { background: 'var(--amber-fill)', color: 'var(--amber)' };
  return { background: 'var(--brick-fill)', color: 'var(--brick)' };
};

// How every rupee that comes in is split, before anybody gets paid. Tax first because it was never
// the business's money; then a small float so a dead laptop or an API bill never has to come out of
// the salary. What is left is profit, and the owner draws from profit, never from revenue.
export const SPLIT = { tax: 0.30, reserve: 0.10 };
export const DRAW_KINDS = ['draw', 'tax_reserve', 'operating_reserve', 'tax_paid', 'reserve_spent'];
export const DRAW_LABEL = {
  draw: 'Owner draw', tax_reserve: 'Set aside for tax', operating_reserve: 'Set aside as float',
  tax_paid: 'Tax actually paid', reserve_spent: 'Float spent',
};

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
// draw: Anas's standing rule, set 2026-12-29. He takes 10% of distributable profit, which is what
// is left after tax and float, for personal use. It is counted off the targets rather than off what
// has actually been moved, so the number owed to him does not swing with whether he has shifted the
// tax money to another account yet.
export const SPLIT = { tax: 0.30, reserve: 0.10, draw: 0.10 };
export const DRAW_KINDS = ['draw', 'tax_reserve', 'operating_reserve', 'tax_paid', 'reserve_spent'];
export const DRAW_LABEL = {
  draw: 'Owner draw', tax_reserve: 'Set aside for tax', operating_reserve: 'Set aside as float',
  tax_paid: 'Tax actually paid', reserve_spent: 'Float spent',
};

// Plain English for every heading in this section, shown on hover. Keyed by the heading's own words
// in lower case, so a heading and its explanation can never drift apart.
export const GLOSSARY = {
  // Today
  'today': 'Where the business stands right now. Everything here is cash basis, which means a rupee counts on the day it actually moved, not the day somebody agreed to it.',
  'money in, this month': 'Revenue, also called turnover. Money that actually landed in your hands this month. Not what is agreed, not what is invoiced.',
  'money out, this month': 'Expenses. Money actually spent running the business: tools, hosting, an API bill, fees.',
  'kept this year': 'Profit. Money in minus money out. It says whether the work was worth doing, not what you can spend.',
  'waiting to be paid': 'Accounts receivable. Work you have already invoiced where the cash has not arrived. You have earned it, you just do not have it.',
  'signed, not billed yet': 'Backlog. Work a client has committed to that you have not even invoiced for yet. Real, but furthest from your account.',
  'pipeline, weighted': 'Expected value. Each open conversation multiplied by how likely you think it is, so a 200,000 deal at 30 percent shows as 60,000.',
  'leads to call': 'People worth a cold call who have not been called yet, plus anyone due a second try today.',
  'whose money is it': 'Every rupee that comes in is split before anybody gets paid: 30 percent held for tax, 10 percent kept as a float. What is left is profit, and a draw comes out of profit, never out of what a client paid.',
  'taken in, all time': 'Revenue since the business started. Only money that actually arrived, which is why it is far below what you have signed.',
  'held for tax': 'A reserve. Money still in the business but already spoken for. Business income stacks on top of your salary, so it is taxed at your top slab, not from zero. It becomes an expense only the day you actually pay the FBR.',
  'float held': 'An operating reserve, also called working capital. The cushion that absorbs a surprise, like an API bill a client will not take or a dead laptop, so it never comes out of your salary.',
  'you have drawn': 'Owner draws. Money taken out for personal use. It is equity leaving the business, not an expense, so it never reduces profit. Recording it as an expense would make you pay tax on a wrong number.',
  'yours to draw': 'Retained profit. What is left after tax and float, and the only pool a draw is allowed to come out of. Your standing rule takes 10 percent of it for personal use; the rest stays in the business.',
  'due to you': 'Your standing 10 percent of distributable profit, less anything already drawn. Record it on the Money page to clear it.',
  'profit so far': 'Everything taken in, minus everything spent, since the business started.',
  'next to do': 'Open tasks, soonest first. Anything past its date is red.',
  'money to collect': 'Milestones that are finished or in progress and not yet invoiced. This is work that should turn into an invoice.',
  'clients': 'Everyone paying you. Signed is what was agreed, received is what has actually landed.',
  'latest log': 'A running record of what changed in the books: payments, replies, leads, delivered work.',
  // Pages
  'invoices': 'A numbered demand for payment. An invoice is not money; it becomes money when a payment is recorded against it.',
  'money': 'The books. Everything in, everything out, and the split between what is yours and what the business is holding.',
  'pipeline': 'Conversations that have not become clients yet, grouped by how far along they are.',
  'to do': 'Everything you owe somebody or owe yourself, across every client.',
  'leads': 'People worth cold calling. Claude finds them and writes the reason and the opener, you make the call.',
  'money in': 'Every payment that landed this year, newest first.',
  'money out': 'Every expense this year, newest first, grouped by what kind of spend it was.',
  'yours and the business\u2019s': 'The split between money the business is holding for tax and float, and money that is genuinely yours to take.',
  'invoices': 'A numbered demand for payment. An invoice is not money; it becomes money when a payment is recorded against it.',
  'money received': 'Payments that actually landed from this client, newest first. This is the only figure that counts as earned.',
  'move it along': 'An invoice goes draft, then sent, then paid. Draft means it has not gone to the client, so nothing is owed yet.',
  'payments against it': 'Money received toward this one invoice. Record each payment here and the invoice marks itself partly or fully paid.',
  'projects': 'A piece of work with its own price, milestones and dates. One client can have several.',
  'milestones': 'The pieces a project is paid in. A milestone becomes an invoice once it is delivered.',
  'hours': 'Time logged against the project. On a fixed price job it tells you what you really earned an hour.',
  // Fields worth a word
  'legal name for invoices': 'The registered name of the company that pays you, which can differ from what you call them day to day. This is the name that goes on the invoice.',
  'rate to pkr': 'What one unit of that currency was worth in rupees on the day it moved. Stored on the row itself, so old entries never change when the rate does.',
  'tax or withholding': 'Tax added to the invoice, or tax the client deducts before paying you. Pakistani companies commonly withhold a percentage and pay it to the FBR on your behalf.',
  'confidence %': 'Your honest guess at the chance this closes. It is what makes the weighted pipeline figure mean anything, so guessing high only fools you.',
  'bill it on': 'Mark it when the client is paying this cost back. An expense billed on is not really your cost.',
  'what happened': 'The outcome of the call. It moves the lead to the right status by itself.',
  'why call': 'Something true and specific about this one business that would not apply to the next twenty. If it would, the call is a template and it will fail.',
  'opening line': 'The first thing you say. It ends in a question about their work, not a pitch, so even a no gives you something.',
};

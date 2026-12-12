'use client';
/* Qist Book demo (2026-12-09). A working installment ledger for qist dealers, the product promised in the
   anas_qureshi.fin qist reel. Everything lives in this browser (localStorage), no backend.
   What is real: customers, due dates, late days, mark paid, the call list, and a WhatsApp reminder that opens
   WhatsApp with the message ready. What is not in the demo: sending automatically (needs the WhatsApp Business API). */
import { useEffect, useMemo, useState } from 'react';

const KEY = 'qistbook_v1';
const IG = 'https://ig.me/m/anas_qureshi.fin';
const SHOP_DEFAULT = 'Ali Motors';

const AVC = ['linear-gradient(180deg,#ff9f0a,#ff7a00)', 'linear-gradient(180deg,#409cff,#0a6cff)', 'linear-gradient(180deg,#5ad08a,#2fb35a)', 'linear-gradient(180deg,#bf6bf0,#9b3fd6)', 'linear-gradient(180deg,#ff5a7a,#ff2d55)', 'linear-gradient(180deg,#5ac8e0,#2fa8c7)'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function seed() {
  const rows = [
    ['Imran Ali', 'Honda CD 70', 8500, 12, 6, 10], ['Bilal Ahmed', 'Honda 125', 11000, 12, 3, 5],
    ['Asif Khan', 'Samsung A15', 4500, 6, 2, 1], ['Sana Bibi', 'Orient AC 1 ton', 9000, 10, 4, 15],
    ['Kamran Shah', 'Yamaha YB125Z', 12500, 18, 9, 20], ['Nadia Hussain', 'Haier fridge', 6000, 12, 7, 3],
    ['Usman Tariq', 'Honda CD 70', 8500, 12, 11, 25], ['Zara Malik', 'Vivo Y28', 5000, 6, 1, 12],
    ['Faisal Iqbal', 'Suzuki GD 110', 10500, 12, 5, 8], ['Tariq Mehmood', 'Dawlance AC 1.5 ton', 11500, 12, 2, 2],
  ];
  const now = new Date();
  return rows.map(([name, item, amt, total, paid, day], i) => {
    // a few customers have already paid this month
    const paidThisMonth = i % 4 === 0 && day < now.getDate();
    return {
      id: 'c' + i, sample: true, name, phone: '0300 XXXXXX' + i, item,
      engine: item.includes('Honda') || item.includes('Yamaha') || item.includes('Suzuki') ? 'ENG ' + (4410000 + i * 377) : '',
      amount: amt, total, paid: paidThisMonth ? paid + 1 : paid, day,
      lastPaid: paidThisMonth ? monthKey(now) : '', photo: '', added: now.toISOString(),
    };
  });
}

const monthKey = (d) => d.getFullYear() + '-' + d.getMonth();
const ord = (d) => d + ([, 'st', 'nd', 'rd'][(d % 100 >> 3 ^ 1 && d % 10)] || 'th');
const telOf = (c) => (c.sample ? undefined : 'tel:' + c.phone.replace(/\s/g, ''));
const rs = (n) => 'Rs ' + Number(n).toLocaleString('en-PK');

/* where this customer stands today */
function statusOf(c, today = new Date()) {
  if (c.paid >= c.total) return { kind: 'Done', label: 'All paid', days: 0 };
  if (c.lastPaid === monthKey(today)) return { kind: 'Paid', label: 'Paid this month', days: 0 };
  const due = new Date(today.getFullYear(), today.getMonth(), Math.min(c.day, 28));
  const diff = Math.round((today.setHours(0, 0, 0, 0) - due) / 86400000);
  if (diff > 0) return { kind: 'Late', label: diff + (diff === 1 ? ' day late' : ' days late'), days: diff, due };
  if (diff >= -3) return { kind: 'Soon', label: diff === 0 ? 'Due today' : 'Due in ' + -diff + (diff === -1 ? ' day' : ' days'), days: diff, due };
  return { kind: 'Due', label: 'Due ' + due.getDate() + ' ' + MONTHS[due.getMonth()], days: diff, due };
}

function waLink(c, shop, lang) {
  const st = statusOf(c);
  const due = st.due || new Date();
  const date = due.getDate() + ' ' + MONTHS[due.getMonth()];
  const n = Math.min(c.paid + 1, c.total);
  const first = c.name.split(' ')[0];
  let msg;
  if (lang === 'ur') {
    msg = st.kind === 'Late'
      ? `${first} صاحب، آپ کی ${c.total} میں سے ${n} نمبر قسط، ${rs(c.amount)}، ${date} کو تھی۔ جب ہو سکے ادا کر دیں۔ شکریہ، ${shop}`
      : `${first} صاحب، آپ کی ${c.total} میں سے ${n} نمبر قسط، ${rs(c.amount)}، ${date} کو ہے۔ شکریہ، ${shop}`;
  } else {
    msg = st.kind === 'Late'
      ? `Hi ${first}, your qist ${n} of ${c.total} of ${rs(c.amount)} was due on ${date}. Please pay when you can. Thank you, ${shop}`
      : `Hi ${first}, your qist ${n} of ${c.total} is due on ${date}. Amount: ${rs(c.amount)}. Thank you, ${shop}`;
  }
  // sample customers carry made up numbers: never send those to a real WhatsApp number, let the user pick a chat
  if (c.sample) return 'https://wa.me/?text=' + encodeURIComponent(msg);
  const num = c.phone.replace(/\D/g, '').replace(/^0/, '92');
  return 'https://wa.me/' + num + '?text=' + encodeURIComponent(msg);
}

function Avatar({ c, size = 40 }) {
  const i = parseInt(c.id.replace(/\D/g, '') || '0', 10);
  if (c.photo) return <img src={c.photo} alt="" style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flex: 'none' }} />;
  return <div style={{ width: size, height: size, borderRadius: '50%', background: AVC[i % 6], color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: size * .42, flex: 'none' }}>{c.name[0]}</div>;
}

function Pill({ kind, children }) {
  return <span className={'qb-pill qb-' + kind}>{children}</span>;
}

export default function QistBook() {
  const [cs, setCs] = useState(null);
  const [shop, setShop] = useState(SHOP_DEFAULT);
  const [tab, setTab] = useState('home');
  const [filter, setFilter] = useState('All');
  const [open, setOpen] = useState(null);
  const [lang, setLang] = useState('en');
  const [toast, setToast] = useState('');
  const [q, setQ] = useState('');

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && s.cs) { setCs(s.cs); setShop(s.shop || SHOP_DEFAULT); return; }
    } catch (e) { /* fall through to the sample data */ }
    setCs(seed());
  }, []);
  useEffect(() => { if (cs) localStorage.setItem(KEY, JSON.stringify({ cs, shop })); }, [cs, shop]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2200); return () => clearTimeout(t); }, [toast]);

  const withSt = useMemo(() => (cs || []).map((c) => ({ ...c, st: statusOf(c) })), [cs]);
  const counts = useMemo(() => {
    const k = { Late: 0, Soon: 0, Paid: 0, owed: 0 };
    withSt.forEach((c) => { if (c.st.kind === 'Late') { k.Late++; k.owed += c.amount; } if (c.st.kind === 'Soon') k.Soon++; if (c.st.kind === 'Paid') k.Paid++; });
    return k;
  }, [withSt]);

  if (!cs) return <div className="qb-root"><Style /></div>;

  const order = { Late: 0, Soon: 1, Due: 2, Paid: 3, Done: 4 };
  const list = withSt
    .filter((c) => filter === 'All' || (filter === 'Due soon' ? c.st.kind === 'Soon' : c.st.kind === filter))
    .filter((c) => !q || (c.name + c.item + c.phone).toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => order[a.st.kind] - order[b.st.kind] || b.st.days - a.st.days);
  const calls = withSt.filter((c) => c.st.kind === 'Late').sort((a, b) => b.st.days - a.st.days);
  const reminders = withSt.filter((c) => c.st.kind === 'Soon');
  const cur = open && withSt.find((c) => c.id === open);

  const markPaid = (id) => {
    setCs(cs.map((c) => (c.id === id ? { ...c, paid: Math.min(c.paid + 1, c.total), lastPaid: monthKey(new Date()) } : c)));
    setToast('Marked paid. Reminders stopped for this month.');
  };
  const undoPaid = (id) => {
    setCs(cs.map((c) => (c.id === id ? { ...c, paid: Math.max(c.paid - 1, 0), lastPaid: '' } : c)));
    setToast('Undone.');
  };
  const remove = (id) => { setCs(cs.filter((c) => c.id !== id)); setOpen(null); setToast('Customer removed.'); };
  const addCustomer = (c) => { setCs([{ ...c, id: 'n' + Date.now() }, ...cs]); setTab('home'); setFilter('All'); setToast('Customer saved.'); };
  const reset = () => { if (confirm('Clear your changes and load the sample customers again?')) { setCs(seed()); setShop(SHOP_DEFAULT); setToast('Sample data loaded.'); } };

  const today = new Date();

  return (
    <div className="qb-root">
      <Style />
      <div className="qb-app">
        <header className="qb-top">
          <div className="qb-row">
            <div>
              <div className="qb-title">Qist Book</div>
              <div className="qb-sub">{shop} · {cs.length} customers · {today.getDate()} {MONTHS[today.getMonth()]}</div>
            </div>
            <span className="qb-demo">DEMO</span>
          </div>
        </header>

        {tab === 'home' && (
          <main className="qb-main">
            <div className="qb-stats">
              <button className="qb-stat" onClick={() => setFilter('Late')}><b className="c-late">{counts.Late}</b><span>Late</span></button>
              <button className="qb-stat" onClick={() => setFilter('Due soon')}><b className="c-soon">{counts.Soon}</b><span>Due in 3 days</span></button>
              <button className="qb-stat" onClick={() => setFilter('Paid')}><b className="c-paid">{counts.Paid}</b><span>Paid this month</span></button>
            </div>
            {counts.Late > 0 && <div className="qb-owed">{rs(counts.owed)} is late right now.</div>}

            {reminders.length > 0 && (
              <section className="qb-card">
                <div className="qb-h">WhatsApp reminders for today</div>
                <p className="qb-note">These customers are due in 3 days or less. Tap Send to open WhatsApp with the message ready. In the full version these go out on their own.</p>
                {reminders.map((c) => (
                  <div className="qb-mini" key={c.id}>
                    <Avatar c={c} size={32} /><div className="qb-grow"><b>{c.name}</b><small>{c.st.label} · {rs(c.amount)}</small></div>
                    <a className="qb-wa" href={waLink(c, shop, lang)} target="_blank" rel="noreferrer">Send</a>
                  </div>
                ))}
              </section>
            )}

            <input className="qb-search" placeholder="Search name, item or phone" value={q} onChange={(e) => setQ(e.target.value)} />
            <div className="qb-chips">
              {['All', 'Late', 'Due soon', 'Paid'].map((f) => <button key={f} className={'qb-chip' + (filter === f ? ' on' : '')} onClick={() => setFilter(f)}>{f}</button>)}
            </div>
            {list.map((c) => (
              <button className="qb-item" key={c.id} onClick={() => setOpen(c.id)}>
                <Avatar c={c} />
                <div className="qb-grow">
                  <b>{c.name}</b>
                  <small>{c.item} · Qist {Math.min(c.paid + (c.st.kind === 'Paid' ? 0 : 1), c.total)} of {c.total}</small>
                </div>
                <div className="qb-right">
                  <b>{rs(c.amount)}</b>
                  <Pill kind={c.st.kind}>{c.st.label}</Pill>
                </div>
              </button>
            ))}
            {list.length === 0 && <p className="qb-empty">Nobody here.</p>}
          </main>
        )}

        {tab === 'calls' && (
          <main className="qb-main">
            <section className="qb-card">
              <div className="qb-h">Call these customers today</div>
              <p className="qb-note">Everyone who is past their date, most late first. Polite WhatsApp reminders keep going; these people need a call.</p>
              {calls.length === 0 && <p className="qb-empty">Nobody is late. Good month.</p>}
              {calls.map((c) => (
                <div className="qb-mini" key={c.id}>
                  <Avatar c={c} size={36} />
                  <div className="qb-grow" onClick={() => setOpen(c.id)}><b>{c.name}</b><small className="c-late">{c.st.label} · {rs(c.amount)}</small></div>
                  <a className="qb-call" href={telOf(c)} onClick={() => c.sample && setToast('Sample customer: add your own to call them.')} aria-label={'Call ' + c.name}>Call</a>
                  <a className="qb-wa" href={waLink(c, shop, lang)} target="_blank" rel="noreferrer">WhatsApp</a>
                </div>
              ))}
            </section>
          </main>
        )}

        {tab === 'add' && <AddForm onSave={addCustomer} />}

        {tab === 'settings' && (
          <main className="qb-main">
            <section className="qb-card">
              <div className="qb-h">Shop</div>
              <label className="qb-lab">Shop name (signs every WhatsApp message)<input value={shop} onChange={(e) => setShop(e.target.value)} /></label>
              <div className="qb-lab">Reminder language</div>
              <div className="qb-chips">
                <button className={'qb-chip' + (lang === 'en' ? ' on' : '')} onClick={() => setLang('en')}>English</button>
                <button className={'qb-chip' + (lang === 'ur' ? ' on' : '')} onClick={() => setLang('ur')}>اردو</button>
              </div>
            </section>
            <section className="qb-card">
              <div className="qb-h">About this demo</div>
              <p className="qb-note">Everything you add stays on this phone only. Nothing is sent anywhere. In the full version your customers are saved online, reminders go out on WhatsApp automatically 3 days before each date, and the call list is ready every morning.</p>
              <button className="qb-btn ghost" onClick={reset}>Load sample customers again</button>
            </section>
          </main>
        )}

        <a className="qb-cta" href={IG} target="_blank" rel="noreferrer">Want this for your shop? Message me on Instagram</a>

        <nav className="qb-nav">
          {[['home', 'Customers'], ['calls', 'Calls' + (calls.length ? ' (' + calls.length + ')' : '')], ['add', '+ Add'], ['settings', 'Settings']].map(([k, l]) => (
            <button key={k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); setOpen(null); }}>{l}</button>
          ))}
        </nav>

        {cur && (
          <div className="qb-sheet-bg" onClick={() => setOpen(null)}>
            <div className="qb-sheet" onClick={(e) => e.stopPropagation()}>
              <div className="qb-row" style={{ gap: 12 }}>
                <Avatar c={cur} size={56} />
                <div className="qb-grow"><div className="qb-name">{cur.name}</div><small>{cur.phone}</small></div>
                <button className="qb-x" onClick={() => setOpen(null)} aria-label="Close">×</button>
              </div>
              <div className="qb-fields">
                <div><small>Item</small><b>{cur.item}</b></div>
                {cur.engine && <div><small>Engine / chassis no.</small><b>{cur.engine}</b></div>}
                <div><small>Qist</small><b>{rs(cur.amount)} × {cur.total}</b></div>
                <div><small>Due date</small><b>{ord(cur.day)} of every month</b></div>
                <div><small>Paid so far</small><b>{cur.paid} of {cur.total} · {rs(cur.paid * cur.amount)}</b></div>
                <div><small>Left</small><b>{rs((cur.total - cur.paid) * cur.amount)}</b></div>
              </div>
              <div className="qb-bar"><i style={{ width: (100 * cur.paid / cur.total) + '%' }} /></div>
              <div className="qb-row" style={{ justifyContent: 'space-between', margin: '10px 0' }}>
                <Pill kind={cur.st.kind}>{cur.st.label}</Pill>
                <small>WhatsApp reminders: <b className={cur.st.kind === 'Paid' || cur.st.kind === 'Done' ? 'c-late' : 'c-paid'}>{cur.st.kind === 'Paid' || cur.st.kind === 'Done' ? 'Off this month' : 'On'}</b></small>
              </div>
              {cur.st.kind !== 'Paid' && cur.st.kind !== 'Done'
                ? <button className="qb-btn" onClick={() => markPaid(cur.id)}>Mark qist {cur.paid + 1} as paid</button>
                : <button className="qb-btn ghost" onClick={() => undoPaid(cur.id)}>Undo last payment</button>}
              {cur.st.kind !== 'Paid' && cur.st.kind !== 'Done' && <a className="qb-btn wa" href={waLink(cur, shop, lang)} target="_blank" rel="noreferrer">Send WhatsApp reminder</a>}
              <a className="qb-btn ghost" href={telOf(cur)} onClick={() => cur.sample && setToast('Sample customer: add your own to call them.')}>Call {cur.name.split(' ')[0]}</a>
              <button className="qb-del" onClick={() => remove(cur.id)}>Remove customer</button>
            </div>
          </div>
        )}
        {toast && <div className="qb-toast">{toast}</div>}
      </div>
    </div>
  );
}

function AddForm({ onSave }) {
  const [f, setF] = useState({ name: '', phone: '', item: '', engine: '', amount: '', total: '12', paid: '0', day: '10', photo: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const photo = (e) => {
    const file = e.target.files && e.target.files[0]; if (!file) return;
    const img = new Image(); const r = new FileReader();
    r.onload = () => { img.onload = () => { const s = 160, cv = document.createElement('canvas'); cv.width = cv.height = s; const m = Math.min(img.width, img.height);
      cv.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, s, s); setF((p) => ({ ...p, photo: cv.toDataURL('image/jpeg', .8) })); }; img.src = r.result; };
    r.readAsDataURL(file);
  };
  const ok = f.name.trim() && f.phone.replace(/\D/g, '').length >= 10 && Number(f.amount) > 0 && Number(f.total) > 0;
  const save = (e) => {
    e.preventDefault(); if (!ok) return;
    onSave({ name: f.name.trim(), phone: f.phone.trim(), item: f.item.trim() || 'Item', engine: f.engine.trim(), amount: Number(f.amount), total: Number(f.total),
      paid: Math.min(Number(f.paid) || 0, Number(f.total)), day: Math.min(Math.max(Number(f.day) || 1, 1), 28), lastPaid: '', photo: f.photo, added: new Date().toISOString() });
  };
  return (
    <main className="qb-main">
      <form className="qb-card" onSubmit={save}>
        <div className="qb-h">New customer</div>
        <label className="qb-photo">
          {f.photo ? <img src={f.photo} alt="" /> : <span>Add photo</span>}
          <input type="file" accept="image/*" capture="user" onChange={photo} hidden />
        </label>
        <label className="qb-lab">Name<input value={f.name} onChange={set('name')} placeholder="Imran Ali" /></label>
        <label className="qb-lab">Mobile number<input value={f.phone} onChange={set('phone')} inputMode="tel" placeholder="0300 1234567" /></label>
        <label className="qb-lab">Item<input value={f.item} onChange={set('item')} placeholder="Honda CD 70" /></label>
        <label className="qb-lab">Engine / chassis no. (optional)<input value={f.engine} onChange={set('engine')} /></label>
        <div className="qb-two">
          <label className="qb-lab">Qist amount (Rs)<input value={f.amount} onChange={set('amount')} inputMode="numeric" placeholder="8500" /></label>
          <label className="qb-lab">Number of qists<input value={f.total} onChange={set('total')} inputMode="numeric" /></label>
        </div>
        <div className="qb-two">
          <label className="qb-lab">Already paid<input value={f.paid} onChange={set('paid')} inputMode="numeric" /></label>
          <label className="qb-lab">Due day each month<input value={f.day} onChange={set('day')} inputMode="numeric" /></label>
        </div>
        <button className="qb-btn" disabled={!ok}>Save customer</button>
        {!ok && <p className="qb-note">Name, a mobile number and the qist amount are needed.</p>}
      </form>
    </main>
  );
}

function Style() {
  return (
    <style dangerouslySetInnerHTML={{ __html: `
@import url('https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@500&display=swap');
/* Apple / iOS feel (2026-12-12): system type, #f2f2f7 grouped ground, frosted bars, inset grouped cards. */
body { background: #f2f2f7 !important; background-image: none !important; }
.qb-root { min-height: 100vh; font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, system-ui, sans-serif; letter-spacing: -.022em; color: #1d1d1f; display: flex; justify-content: center; -webkit-font-smoothing: antialiased; }
.qb-app { width: 100%; max-width: 480px; min-height: 100vh; background: #f2f2f7; position: relative; padding-bottom: 140px; }
@media (min-width: 520px) { .qb-app { box-shadow: 0 0 0 1px rgba(0,0,0,.04), 0 30px 80px rgba(0,0,0,.08); } }
.qb-top { background: rgba(242,242,247,.82); -webkit-backdrop-filter: saturate(180%) blur(20px); backdrop-filter: saturate(180%) blur(20px); color: #1d1d1f; padding: 22px 18px 12px; position: sticky; top: 0; z-index: 5; border-bottom: 1px solid rgba(0,0,0,.06); }
.qb-row { display: flex; align-items: flex-end; justify-content: space-between; }
.qb-title { font-size: 32px; font-weight: 700; letter-spacing: -.035em; line-height: 1.1; }
.qb-sub { font-size: 14px; color: #86868b; margin-top: 3px; }
.qb-demo { font-size: 11px; font-weight: 600; letter-spacing: .02em; background: #e5e5ea; color: #6e6e73; padding: 4px 9px; border-radius: 980px; margin-bottom: 6px; }
.qb-main { padding: 16px 14px; display: flex; flex-direction: column; gap: 12px; }
.qb-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.qb-stat { background: #fff; border: 0; border-radius: 16px; padding: 14px 6px 12px; display: flex; flex-direction: column; align-items: center; gap: 2px; font: inherit; cursor: pointer; transition: transform .2s; }
.qb-stat:active { transform: scale(.97); }
.qb-stat b { font-size: 30px; font-weight: 700; letter-spacing: -.04em; } .qb-stat span { font-size: 12px; color: #86868b; font-weight: 500; text-align: center; }
.c-late { color: #ff3b30 !important; } .c-soon { color: #c77700 !important; } .c-paid { color: #248a3d !important; }
.qb-owed { background: #fff; color: #ff3b30; font-weight: 600; font-size: 15px; padding: 12px 16px; border-radius: 14px; }
.qb-card { background: #fff; border-radius: 16px; padding: 16px; display: flex; flex-direction: column; gap: 10px; }
.qb-h { font-weight: 600; font-size: 20px; letter-spacing: -.03em; }
.qb-note { font-size: 14px; color: #86868b; line-height: 1.4; }
.qb-mini { display: flex; align-items: center; gap: 12px; padding: 10px 0 2px; border-top: 1px solid #e5e5ea; }
.qb-grow { flex: 1; min-width: 0; display: flex; flex-direction: column; text-align: left; }
.qb-grow b { font-size: 16px; font-weight: 600; } .qb-grow small, .qb-mini small { font-size: 13px; color: #86868b; }
.qb-wa, .qb-call { text-decoration: none; font-size: 14px; font-weight: 600; padding: 7px 14px; border-radius: 980px; color: #fff; background: #34c759; white-space: nowrap; }
.qb-call { background: #0071e3; }
.qb-search { border: 0; background: #e3e3e8; border-radius: 12px; padding: 10px 14px; font: inherit; font-size: 17px; }
.qb-search:focus { box-shadow: none; background: #dcdce1; }
.qb-chips { display: flex; gap: 2px; background: #e3e3e8; border-radius: 10px; padding: 2px; }
.qb-chip { flex: 1; border: 0; background: transparent; border-radius: 8px; padding: 7px 6px; font: inherit; font-size: 13px; font-weight: 500; color: #1d1d1f; cursor: pointer; transition: background .2s, box-shadow .2s; }
.qb-chip.on { background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.12); font-weight: 600; }
.qb-item { display: flex; align-items: center; gap: 12px; background: #fff; border: 0; border-radius: 16px; padding: 12px 14px; font: inherit; color: inherit; cursor: pointer; text-align: left; transition: transform .2s; }
.qb-item:active { transform: scale(.985); }
.qb-right { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; } .qb-right b { font-size: 15px; font-weight: 600; }
.qb-pill { font-size: 12px; font-weight: 600; padding: 3px 9px; border-radius: 980px; white-space: nowrap; }
.qb-Late { background: #ffe5e3; color: #ff3b30; } .qb-Soon { background: #fff3dc; color: #c77700; } .qb-Due { background: #f2f2f7; color: #6e6e73; }
.qb-Paid, .qb-Done { background: #e4f6e9; color: #248a3d; }
.qb-empty { text-align: center; color: #86868b; padding: 20px; }
.qb-cta { position: fixed; bottom: 74px; left: 50%; transform: translateX(-50%); width: calc(min(480px, 100%) - 28px); text-align: center; background: #1d1d1f; color: #fff; text-decoration: none; font-size: 15px; font-weight: 600; padding: 14px; border-radius: 980px; z-index: 6; box-shadow: 0 10px 30px rgba(0,0,0,.2); }
.qb-nav { position: fixed; bottom: 0; left: 50%; transform: translateX(-50%); width: min(480px, 100%); display: grid; grid-template-columns: repeat(4, 1fr); background: rgba(249,249,249,.85); -webkit-backdrop-filter: saturate(180%) blur(20px); backdrop-filter: saturate(180%) blur(20px); border-top: 1px solid rgba(0,0,0,.08); z-index: 6; padding-bottom: env(safe-area-inset-bottom); }
.qb-nav button { border: 0; background: none; padding: 15px 4px 14px; font: inherit; font-size: 12px; font-weight: 500; color: #8e8e93; cursor: pointer; }
.qb-nav button.on { color: #0071e3; }
.qb-sheet-bg { position: fixed; inset: 0; background: rgba(0,0,0,.32); z-index: 10; display: flex; align-items: flex-end; justify-content: center; animation: qbfade .25s ease both; }
.qb-sheet { width: min(480px, 100%); background: #fff; border-radius: 16px 16px 0 0; padding: 22px 18px 30px; display: flex; flex-direction: column; gap: 10px; max-height: 92vh; overflow: auto; position: relative; animation: qbup .35s cubic-bezier(.25,.1,.25,1) both; }
.qb-sheet::before { content: ''; position: absolute; top: 7px; left: 50%; transform: translateX(-50%); width: 36px; height: 5px; border-radius: 3px; background: #d1d1d6; }
@keyframes qbfade { from { opacity: 0; } } @keyframes qbup { from { transform: translateY(40px); opacity: .6; } }
.qb-name { font-size: 24px; font-weight: 700; letter-spacing: -.03em; }
.qb-x { border: 0; background: #e5e5ea; color: #6e6e73; width: 30px; height: 30px; border-radius: 50%; font-size: 18px; cursor: pointer; }
.qb-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 6px; }
.qb-fields div { background: #f2f2f7; border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; gap: 2px; }
.qb-fields small { font-size: 12px; color: #86868b; font-weight: 500; } .qb-fields b { font-size: 15px; font-weight: 600; }
.qb-bar { height: 6px; background: #e5e5ea; border-radius: 3px; overflow: hidden; } .qb-bar i { display: block; height: 100%; background: #34c759; border-radius: 3px; }
.qb-btn { display: block; text-align: center; text-decoration: none; border: 0; border-radius: 14px; padding: 15px; font: inherit; font-size: 17px; font-weight: 600; background: #0071e3; color: #fff; cursor: pointer; transition: transform .15s, opacity .2s; }
.qb-btn:active { transform: scale(.98); }
.qb-btn:disabled { opacity: .4; } .qb-btn.wa { background: #34c759; } .qb-btn.ghost { background: #f2f2f7; color: #0071e3; }
.qb-del { border: 0; background: none; color: #ff3b30; font: inherit; font-size: 15px; padding: 10px; cursor: pointer; }
.qb-lab { display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 500; color: #6e6e73; }
.qb-lab input { border: 0; background: #f2f2f7; border-radius: 12px; padding: 12px 14px; font: inherit; font-size: 17px; color: #1d1d1f; }
.qb-two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.qb-photo { width: 96px; height: 96px; border-radius: 18px; background: #f2f2f7; display: grid; place-items: center; overflow: hidden; cursor: pointer; font-size: 13px; color: #0071e3; font-weight: 500; }
.qb-photo img { width: 100%; height: 100%; object-fit: cover; }
.qb-toast { position: fixed; top: 96px; left: 50%; transform: translateX(-50%); background: rgba(29,29,31,.92); -webkit-backdrop-filter: blur(20px); backdrop-filter: blur(20px); color: #fff; font-size: 15px; font-weight: 500; padding: 12px 18px; border-radius: 980px; z-index: 20; max-width: 90%; }
` }} />
  );
}

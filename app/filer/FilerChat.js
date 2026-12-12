'use client';
// /filer: the intake chat in the anas_qureshi.fin look. The green glow world with halftone dots
// and yellow ink title lives in the header only; messages sit on a calm cream sheet so long
// chats stay easy to read. History lives in Supabase; this browser only keeps the intake id.
import { useEffect, useRef, useState } from 'react';
import { createClient } from '../../lib/supabase/client';

const KEY = 'filer_intake_id';
const isUrdu = t => (t.match(/[؀-ۿ]/g) || []).length > (t.match(/[A-Za-z]/g) || []).length;

async function api(path, body) {
  const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return r.json();
}

function Bubble({ m }) {
  if (m.role === 'file') return <div className="row me"><div className="b file"><span className="fi">📄</span>{m.content}<span className="ok">✓ Sent</span></div></div>;
  const me = m.role === 'user';
  const ur = isUrdu(m.content);
  return (
    <div className={`row ${me ? 'me' : 'bot'}`}>
      {!me && <img src="/fin-dp.jpg" alt="" className="av" />}
      <div className={`b ${me ? 'meb' : 'botb'} ${ur ? 'ur' : ''}`} dir={ur ? 'rtl' : 'ltr'}>{m.content}</div>
    </div>
  );
}

export default function FilerChat({ ig }) {
  const [id, setId] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [upl, setUpl] = useState('');
  const [done, setDone] = useState(false);
  const [progress, setProgress] = useState(0);
  const endRef = useRef(null);
  const fileRef = useRef(null);
  const taRef = useRef(null);

  useEffect(() => {
    (async () => {
      let saved = null;
      try { saved = localStorage.getItem(KEY); } catch {}
      if (saved) {
        const h = await api('/api/filer/chat', { action: 'history', id: saved }).catch(() => ({}));
        if (h && Array.isArray(h.messages)) { setId(saved); setMsgs(h.messages); setDone(!!h.complete); setProgress(h.progress || 0); return; }
      }
      const s = await api('/api/filer/chat', { action: 'start', ig }).catch(() => ({}));
      if (s.id) { try { localStorage.setItem(KEY, s.id); } catch {} setId(s.id); setMsgs(s.messages || []); }
    })();
  }, [ig]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [msgs, busy, upl]);

  // Grow the text box with what is typed, up to about five lines.
  useEffect(() => {
    const t = taRef.current; if (!t) return;
    t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 130) + 'px';
  }, [text]);

  function took(r) {
    setMsgs(m => [...m, { role: 'assistant', content: r.reply || 'Sorry, please send that again. / دوبارہ بھیجیں۔' }]);
    if (typeof r.progress === 'number') setProgress(r.progress);
    if (r.complete) { setDone(true); setProgress(100); }
  }

  async function send(e) {
    e?.preventDefault();
    const t = text.trim();
    if (!t || !id || busy) return;
    setText('');
    setMsgs(m => [...m, { role: 'user', content: t }]);
    setBusy(true);
    const r = await api('/api/filer/chat', { action: 'message', id, text: t }).catch(() => ({}));
    setBusy(false);
    took(r);
  }

  async function onFiles(ev) {
    const files = Array.from(ev.target.files || []);
    ev.target.value = '';
    if (!files.length || !id) return;
    const sb = createClient();
    let any = false;
    for (const f of files) {
      setUpl(f.name);
      const u = await api('/api/filer/file', { action: 'url', id, name: f.name, mime: f.type, size: f.size }).catch(() => ({}));
      if (!u.token) { setMsgs(m => [...m, { role: 'assistant', content: u.error || `Could not upload ${f.name}.` }]); continue; }
      const { error } = await sb.storage.from('filer-docs').uploadToSignedUrl(u.path, u.token, f, { contentType: f.type });
      if (error) { setMsgs(m => [...m, { role: 'assistant', content: `Could not upload ${f.name}. Please try again.` }]); continue; }
      const d = await api('/api/filer/file', { action: 'done', id, path: u.path, name: f.name }).catch(() => ({}));
      if (d.ok) { any = true; setMsgs(m => [...m, { role: 'file', content: f.name }]); }
    }
    setUpl('');
    if (any) {
      setBusy(true);
      const r = await api('/api/filer/chat', { action: 'message', id, afterFile: true }).catch(() => ({}));
      setBusy(false);
      if (r.reply) took(r);
    }
  }

  function startOver() {
    if (!confirm('Start a new chat? / نئی چیٹ شروع کریں؟')) return;
    try { localStorage.removeItem(KEY); } catch {}
    location.reload();
  }

  return (
    <div className="app">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <header className="hero">
        <div className="dots" />
        <span className="puff p1" /><span className="puff p2" />
        <div className="top">
          <img src="/fin-dp.jpg" alt="Anas Qureshi" className="dp" />
          <div className="who">
            <h1>Become a Filer</h1>
            <div className="sub">with Anas Qureshi · <b>anas_qureshi.fin</b></div>
          </div>
          <button className="new" onClick={startOver} title="Start a new chat">↺</button>
        </div>
        <div className="chips">
          <span>👤 Anas reads every chat</span>
          <span>🔒 Documents stay private</span>
        </div>
        <div className="prog" aria-label={`Details ${progress}% done`}>
          <div className="bar"><i style={{ width: `${Math.max(progress, 4)}%` }} /></div>
          <span>{done ? 'All done ✓' : `${progress}% done`}</span>
        </div>
      </header>

      <main className="sheet">
        <div className="day">Your answers are saved as you go. You can close this page and come back.</div>
        {msgs.map((m, i) => <Bubble key={i} m={m} />)}
        {upl && <div className="row me"><div className="b file"><span className="fi">⏳</span>Uploading {upl}...</div></div>}
        {busy && <div className="row bot"><img src="/fin-dp.jpg" alt="" className="av" /><div className="b botb typing"><i /><i /><i /></div></div>}
        {done && <div className="donecard">✓ Details saved. Anas will message you on WhatsApp within 24 hours.<span dir="rtl">آپ کی تفصیلات محفوظ ہو گئی ہیں۔ انس 24 گھنٹے میں واٹس ایپ پر رابطہ کریں گے۔</span></div>}
        <div ref={endRef} style={{ height: 4 }} />
      </main>

      <footer className="dock">
        <button type="button" className="attach" onClick={() => fileRef.current?.click()} disabled={!id || !!upl}>
          <span>📎</span> Attach CNIC, salary slip or bank statement <small>PDF or photo</small>
        </button>
        <input ref={fileRef} type="file" multiple accept="application/pdf,image/*" hidden onChange={onFiles} />
        <form className="bar" onSubmit={send}>
          <textarea ref={taRef} dir="auto" rows={1} value={text} placeholder={id ? 'Type your answer... / جواب لکھیں' : 'Loading...'}
            onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) send(e); }} disabled={!id} />
          <button type="submit" className="send" disabled={!id || busy || !text.trim()} aria-label="Send">➤</button>
        </form>
      </footer>
    </div>
  );
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Nastaliq+Urdu:wght@400;600&display=swap');
html,body{margin:0;background:#063d22}
.app,.app *{box-sizing:border-box}
.app{position:fixed;inset:0;display:flex;flex-direction:column;max-width:600px;margin:0 auto;font-family:Inter,system-ui,sans-serif;color:#14281c;background:#fffaf0;box-shadow:0 0 60px rgba(0,0,0,.35)}

.hero{position:relative;overflow:hidden;padding:14px 16px;color:#fff;
  background:radial-gradient(ellipse at 30% 0%,#9af0be 0%,#3dbb74 28%,#13804a 62%,#0b5a32 100%)}
.dots{position:absolute;inset:0;opacity:.16;background-image:radial-gradient(#063d22 1.2px,transparent 1.6px);background-size:9px 9px;pointer-events:none}
.puff{position:absolute;border-radius:50%;border:3px solid #14281c;pointer-events:none}
.p1{width:90px;height:90px;right:-24px;top:-30px;background:radial-gradient(circle at 35% 30%,#ffd66b,#d99a1e)}
.p2{width:60px;height:60px;right:46px;top:-26px;background:radial-gradient(circle at 35% 30%,#ffd66b,#d99a1e)}
.p3{width:54px;height:54px;right:-14px;bottom:-26px;background:radial-gradient(circle at 35% 30%,#a8ecc6,#4fb985)}
.top{position:relative;display:flex;align-items:center;gap:12px}
.dp{width:54px;height:54px;border-radius:50%;border:3px solid #14281c;background:#fff;object-fit:cover;box-shadow:0 3px 0 #14281c;flex:none}
.who{flex:1;min-width:0}
.who h1{margin:0;font-size:26px;font-weight:800;letter-spacing:-.01em;color:#ffd93b;-webkit-text-stroke:1.2px #14281c;paint-order:stroke fill;text-shadow:0 3px 0 #14281c;line-height:1.1}
.sub{font-size:13px;color:#eafff2;margin-top:4px}
.new{position:relative;z-index:1;width:36px;height:36px;border-radius:50%;border:2px solid #14281c;background:#fffaf0;color:#14281c;font-size:18px;cursor:pointer;flex:none}
.chips{position:relative;display:flex;gap:6px;flex-wrap:nowrap;margin-top:12px}
.chips span{background:rgba(255,250,240,.95);color:#14281c;border:2px solid #14281c;border-radius:999px;padding:4px 10px;font-size:12px;font-weight:600;white-space:nowrap}
.prog{position:relative;display:flex;align-items:center;gap:10px;margin-top:12px;font-size:12px;font-weight:700;color:#fff}
.prog .bar{flex:1;height:10px;border-radius:99px;background:rgba(6,61,34,.55);border:2px solid #14281c;overflow:hidden}
.prog .bar i{display:block;height:100%;background:#ffd93b;border-radius:99px;transition:width .6s ease}

.sheet{flex:1;overflow-y:auto;padding:16px 14px 10px;display:flex;flex-direction:column;gap:12px;-webkit-overflow-scrolling:touch}
.day{align-self:center;text-align:center;font-size:12px;color:#5b6b60;background:#f1ead9;border-radius:10px;padding:6px 12px;max-width:90%}
.row{display:flex;align-items:flex-end;gap:8px}
.row.me{justify-content:flex-end}
.av{width:30px;height:30px;border-radius:50%;border:2px solid #14281c;object-fit:cover;flex:none;background:#fff}
.b{max-width:80%;padding:12px 15px;border-radius:20px;font-size:16.5px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere}
.botb{background:#fff;border:1.5px solid #e7dcc6;border-bottom-left-radius:6px;box-shadow:0 2px 6px rgba(20,40,28,.06)}
.meb{background:#2e8b57;color:#fff;border-bottom-right-radius:6px}
.b.ur{font-family:'Noto Nastaliq Urdu',serif;font-size:17px;line-height:2.15;padding:8px 15px 10px}
.file{display:flex;align-items:center;gap:8px;background:#e3f5ea;border:1.5px solid #9fd9b6;font-size:14px;font-weight:600;border-bottom-right-radius:6px}
.fi{font-size:18px}.ok{margin-left:6px;color:#2e8b57;font-size:12px;font-weight:700;white-space:nowrap}
.typing{display:flex;gap:5px;padding:16px 18px}
.typing i{width:8px;height:8px;border-radius:50%;background:#2e8b57;animation:bl 1s infinite}
.typing i:nth-child(2){animation-delay:.15s}.typing i:nth-child(3){animation-delay:.3s}
@keyframes bl{0%,100%{opacity:.25;transform:translateY(0)}50%{opacity:1;transform:translateY(-3px)}}
.donecard{align-self:stretch;background:#2e8b57;color:#fff;border:2.5px solid #14281c;border-radius:16px;padding:14px;font-weight:600;line-height:1.6;text-align:center;box-shadow:0 3px 0 #14281c}
.donecard span{display:block;font-family:'Noto Nastaliq Urdu',serif;font-weight:400;line-height:2.1;margin-top:4px}

.dock{padding:8px 12px calc(10px + env(safe-area-inset-bottom));background:#fffaf0;border-top:1.5px solid #e7dcc6}
.attach{width:100%;display:flex;align-items:center;gap:8px;background:#fff6d0;border:1.5px dashed #d4ad45;color:#14281c;border-radius:12px;padding:8px 12px;font:inherit;font-size:13px;font-weight:600;cursor:pointer;margin-bottom:8px;text-align:left}
.attach span{font-size:17px}.attach small{margin-left:auto;color:#8a7a4a;font-weight:500;white-space:nowrap}
.attach:disabled{opacity:.5}
.bar{display:flex;align-items:flex-end;gap:8px;background:#fff;border:2px solid #14281c;border-radius:24px;padding:5px 5px 5px 14px}
.bar textarea{flex:1;border:0;outline:0;resize:none;font:inherit;font-size:16px;line-height:1.45;padding:8px 0;background:transparent;color:#14281c;max-height:130px}
.send{flex:none;width:42px;height:42px;border-radius:50%;border:0;background:#2e8b57;color:#fff;font-size:18px;cursor:pointer}
.send:disabled{background:#b9d3c3;cursor:default}
`;

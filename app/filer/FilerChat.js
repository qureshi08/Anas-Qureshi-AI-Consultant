'use client';
// /filer: the tax filing intake chat. Apple product feel (2026-12-12): frosted glass bars, a white sheet,
// iMessage style bubbles, a calm intro, one accent (anas_qureshi.fin green). History lives in Supabase;
// this browser only keeps the intake id so the person can close the page and come back.
import { useEffect, useRef, useState } from 'react';
import { createClient } from '../../lib/supabase/client';
import { FILER_WELCOME as WELCOME } from '../../lib/filer/prompt';

const KEY = 'filer_intake_id';
const isUrdu = t => (t.match(/[؀-ۿ]/g) || []).length > (t.match(/[A-Za-z]/g) || []).length;

async function api(path, body) {
  const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return r.json();
}

const Icon = {
  lock: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="10" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>,
  chat: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z" /></svg>,
  person: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>,
  doc: <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /></svg>,
  plus: <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>,
  up: <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M6 11l6-6 6 6" /></svg>,
  again: <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></svg>,
  check: <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>,
};

function Bubble({ m, first }) {
  if (m.role === 'file') {
    return (
      <div className="row me">
        <div className="filecard">
          <span className="fic">{Icon.doc}</span>
          <span className="fname">{m.content}</span>
          <span className="fok">Sent</span>
        </div>
      </div>
    );
  }
  const me = m.role === 'user';
  const ur = isUrdu(m.content);
  return (
    <div className={`row ${me ? 'me' : 'bot'} ${first ? 'first' : ''}`}>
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
      // Nothing is saved until they type or attach something, so an open with no reply leaves no row.
      setMsgs([{ role: 'assistant', content: WELCOME }]);
    })();
  }, [ig]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [msgs, busy, upl]);

  // Grow the text box with what is typed, up to about five lines.
  useEffect(() => {
    const t = taRef.current; if (!t) return;
    t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 132) + 'px';
  }, [text]);

  function took(r) {
    setMsgs(m => [...m, { role: 'assistant', content: r.reply || 'Sorry, please send that again. / دوبارہ بھیجیں۔' }]);
    if (typeof r.progress === 'number') setProgress(r.progress);
    if (r.complete) { setDone(true); setProgress(100); }
  }

  // Create the intake on the first real message or file, not on page open.
  async function ensureId() {
    if (id) return id;
    const s = await api('/api/filer/chat', { action: 'start', ig }).catch(() => ({}));
    if (!s.id) return null;
    try { localStorage.setItem(KEY, s.id); } catch {}
    setId(s.id);
    return s.id;
  }

  async function send(e) {
    e?.preventDefault();
    const t = text.trim();
    if (!t || busy) return;
    setText('');
    setMsgs(m => [...m, { role: 'user', content: t }]);
    setBusy(true);
    const cid = await ensureId();
    const r = cid ? await api('/api/filer/chat', { action: 'message', id: cid, text: t }).catch(() => ({})) : {};
    setBusy(false);
    took(r);
  }

  async function onFiles(ev) {
    const files = Array.from(ev.target.files || []);
    ev.target.value = '';
    if (!files.length) return;
    const id = await ensureId();
    if (!id) return;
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

      <header className="bar glass">
        <img src="/fin-dp.jpg" alt="" className="mini" />
        <div className="ttl">
          <b>Anas Qureshi</b>
          <span>{done ? 'Details received' : busy ? 'Typing…' : 'Tax filing assistant'}</span>
        </div>
        <button className="icon" onClick={startOver} aria-label="Start a new chat" title="Start a new chat">{Icon.again}</button>
        <div className="track"><i style={{ width: `${done ? 100 : Math.max(progress, 3)}%` }} /></div>
      </header>

      <main className="sheet">
        <section className="intro">
          <img src="/fin-dp.jpg" alt="Anas Qureshi" className="hero" />
          <h1>Become a filer.</h1>
          <p>Answer a few simple questions and add your documents. Anas prepares your return and wealth statement and files it with FBR.</p>
          <ul>
            <li><span>{Icon.chat}</span>Urdu, Roman Urdu or English</li>
            <li><span>{Icon.lock}</span>Documents stay private</li>
            <li><span>{Icon.person}</span>Anas reads every chat</li>
          </ul>
        </section>

        <div className="stamp-time">Saved as you go. Close anytime and come back.</div>

        {msgs.map((m, i) => <Bubble key={i} m={m} first={i === 0 || msgs[i - 1].role !== m.role} />)}
        {upl && <div className="row me"><div className="filecard up"><span className="fic">{Icon.doc}</span><span className="fname">{upl}</span><span className="spin" /></div></div>}
        {busy && <div className="row bot first"><div className="b botb typing"><i /><i /><i /></div></div>}
        {done && (
          <div className="done">
            <div className="ring">{Icon.check}</div>
            <h2>All set.</h2>
            <p>Anas will message you on WhatsApp within 24 hours.</p>
            <p className="ur" dir="rtl">انس 24 گھنٹے میں واٹس ایپ پر رابطہ کریں گے۔</p>
          </div>
        )}
        <div ref={endRef} style={{ height: 6 }} />
      </main>

      <footer className="dock glass">
        <input ref={fileRef} type="file" multiple accept="application/pdf,image/*" hidden onChange={onFiles} />
        <button type="button" className="attach" onClick={() => fileRef.current?.click()} disabled={!!upl}>
          {Icon.plus}<span>Add CNIC, salary slip or bank statement</span>
        </button>
        <form className="composer" onSubmit={send}>
          <textarea ref={taRef} dir="auto" rows={1} value={text} placeholder={'Message'}
            onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) send(e); }} />
          <button type="submit" className={`send ${text.trim() ? 'on' : ''}`} disabled={busy || !text.trim()} aria-label="Send">{Icon.up}</button>
        </form>
      </footer>
    </div>
  );
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;600&display=swap');
:root{--g:#13804a;--g2:#e6f3ec}
html,body{background:#fff}
.app{position:fixed;inset:0;display:flex;flex-direction:column;max-width:720px;margin:0 auto;background:#fff;color:#1A1205}
@media(min-width:760px){.app{inset:24px auto;left:0;right:0;border-radius:28px;box-shadow:0 30px 80px rgba(0,0,0,.12),0 0 0 1px rgba(0,0,0,.04);overflow:hidden}html,body{background:#F6F1E4}}

.bar{position:relative;z-index:5;display:flex;align-items:center;gap:10px;padding:10px 14px 12px;border-bottom:1px solid rgba(0,0,0,.06)}
.mini{width:36px;height:36px;border-radius:50%;object-fit:cover;background:#F6F1E4}
.ttl{flex:1;display:flex;flex-direction:column;line-height:1.2}
.ttl b{font-size:16px;font-weight:600;letter-spacing:-.02em}
.ttl span{font-size:12.5px;color:#8A8272;letter-spacing:-.01em}
.icon{width:34px;height:34px;border-radius:50%;border:0;background:#F3EEE2;color:#1A1205;display:grid;place-items:center;cursor:pointer;transition:background .2s}
.icon:hover{background:#ECE5D3}
.track{position:absolute;left:0;right:0;bottom:-1px;height:2px;background:transparent}
.track i{display:block;height:100%;background:var(--g);border-radius:0 2px 2px 0;transition:width .8s cubic-bezier(.25,.1,.25,1)}

.sheet{flex:1;overflow-y:auto;padding:8px 16px 12px;display:flex;flex-direction:column;-webkit-overflow-scrolling:touch}
.intro{text-align:center;padding:34px 8px 22px;animation:rise .9s cubic-bezier(.25,.1,.25,1) both}
.hero{width:84px;height:84px;border-radius:50%;object-fit:cover;box-shadow:0 10px 30px rgba(31,138,76,.25);margin-bottom:18px}
.intro h1{font-size:clamp(34px,8vw,48px);font-weight:700;letter-spacing:-.035em;line-height:1.05;margin-bottom:10px}
.intro p{font-size:17px;color:#6B6355;max-width:440px;margin:0 auto 22px;line-height:1.47}
.intro ul{list-style:none;display:flex;justify-content:center;gap:4px}
.intro li{display:flex;flex-direction:column;align-items:center;gap:8px;flex:0 1 112px;font-size:13px;color:#1A1205;line-height:1.3;font-weight:500}
.intro li span{width:46px;height:46px;border-radius:14px;background:#F6F1E4;display:grid;place-items:center;color:var(--g)}
@keyframes rise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}

.stamp-time{align-self:center;font-size:12px;color:#8A8272;margin:6px 0 14px;text-align:center}
.row{display:flex;margin-top:3px;animation:pop .35s cubic-bezier(.25,.1,.25,1) both}
.row.first{margin-top:12px}
.row.me{justify-content:flex-end}
@keyframes pop{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}
.b{max-width:78%;padding:10px 15px;border-radius:20px;font-size:17px;line-height:1.4;letter-spacing:-.022em;white-space:pre-wrap;overflow-wrap:anywhere}
.botb{background:#F1EBDD;color:#1A1205}
.meb{background:var(--g);color:#fff}
.b.ur{font-family:'Noto Nastaliq Urdu',serif;font-size:17px;line-height:2.1;letter-spacing:0;padding:6px 16px 9px}
.filecard{display:flex;align-items:center;gap:10px;max-width:78%;background:#fff;border-radius:16px;padding:10px 14px;box-shadow:0 0 0 1px rgba(0,0,0,.08),0 4px 14px rgba(0,0,0,.05)}
.fic{width:34px;height:34px;border-radius:10px;background:var(--g2);color:var(--g);display:grid;place-items:center;flex:none}
.fname{font-size:15px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fok{font-size:12px;color:var(--g);font-weight:600;margin-left:auto;padding-left:6px}
.spin{width:16px;height:16px;border-radius:50%;border:2px solid #E4DCCA;border-top-color:var(--g);animation:sp .8s linear infinite;margin-left:auto;flex:none}
@keyframes sp{to{transform:rotate(360deg)}}
.typing{display:flex;gap:5px;padding:14px 16px}
.typing i{width:8px;height:8px;border-radius:50%;background:#8e8e93;animation:bl 1.2s infinite}
.typing i:nth-child(2){animation-delay:.18s}.typing i:nth-child(3){animation-delay:.36s}
@keyframes bl{0%,60%,100%{opacity:.35;transform:none}30%{opacity:1;transform:translateY(-3px)}}
.done{text-align:center;padding:28px 10px 10px;animation:rise .7s both}
.ring{width:60px;height:60px;border-radius:50%;background:var(--g);color:#fff;display:grid;place-items:center;margin:0 auto 14px;box-shadow:0 10px 30px rgba(31,138,76,.3)}
.done h2{font-size:28px;font-weight:700;letter-spacing:-.03em;margin-bottom:6px}
.done p{font-size:16px;color:#6B6355}
.done p.ur{font-family:'Noto Nastaliq Urdu',serif;line-height:2.1;margin-top:2px}

.dock{padding:8px 12px calc(10px + env(safe-area-inset-bottom));border-top:1px solid rgba(0,0,0,.06)}
.attach{display:flex;align-items:center;gap:6px;border:0;background:none;color:var(--g);font-size:14px;font-weight:500;letter-spacing:-.01em;padding:2px 4px 8px;cursor:pointer}
.attach:disabled{opacity:.4}
.attach:hover span{text-decoration:underline}
.composer{display:flex;align-items:flex-end;gap:8px;background:#fff;border:1px solid #E4DCCA;border-radius:22px;padding:4px 4px 4px 16px;transition:border-color .2s,box-shadow .2s}
.composer:focus-within{border-color:#B8AF9C}
.composer textarea{flex:1;border:0;outline:0;box-shadow:none;resize:none;font-size:17px;line-height:1.35;padding:7px 0;background:transparent;max-height:132px;border-radius:0}
.composer textarea:focus{box-shadow:none}
.send{flex:none;width:32px;height:32px;margin:2px;border-radius:50%;border:0;background:#E4DCCA;color:#fff;display:grid;place-items:center;cursor:default;transition:background .2s,transform .2s}
.send.on{background:var(--g);cursor:pointer}
.send.on:active{transform:scale(.92)}
`;

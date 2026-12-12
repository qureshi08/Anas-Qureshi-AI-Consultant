'use client';

import { useState, useRef, useEffect } from 'react';

const STORAGE_KEY = 'anas_chat_v1';
// Job search framing since 2026-10-29: visitors are mostly recruiters and hiring managers.
const GREETING = { role: 'assistant', content: "Hi, I'm Anas's AI assistant, and he built me. Ask me about his projects, his stack, or when he can start in Saudi Arabia." };
const STARTERS = ['What has Anas built with LLMs?', 'Can he relocate to Riyadh?', 'Send me his resume'];

function Linkified({ text }) {
  const parts = String(text).split(/(https?:\/\/[^\s]+)/g);
  return parts.map((p, i) =>
    /^https?:\/\//.test(p) ? (
      <a key={i} href={p} target="_blank" rel="noreferrer" style={{ color: 'var(--brick)', fontWeight: 'bold', wordBreak: 'break-all' }}>
        {p.replace(/^https?:\/\//, '')}
      </a>
    ) : (
      p
    )
  );
}

function freshId() {
  return (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
}

export default function ChatWidget() {
  const [convId, setConvId] = useState(freshId);
  const [messages, setMessages] = useState([GREETING]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const scrollBoxRef = useRef(null);
  const inputRef = useRef(null);

  // Restore a previous conversation after a refresh (standard persistence).
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved && saved.convId && Array.isArray(saved.messages) && saved.messages.length > 1) {
        setConvId(saved.convId);
        setMessages(saved.messages);
      }
    } catch (e) { /* corrupted storage, start fresh */ }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ convId, messages: messages.slice(-50) })); } catch (e) {}
  }, [messages, convId, hydrated]);

  // Scroll only the chat box, never the page (scrollIntoView was dragging the page scrollbar).
  useEffect(() => {
    const el = scrollBoxRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  async function sendText(text) {
    const clean = (text || '').trim().slice(0, 1000);
    if (!clean || loading) return;
    const next = [...messages, { role: 'user', content: clean }];
    setMessages(next);
    setInput('');
    if (inputRef.current) inputRef.current.style.height = 'auto';
    setLoading(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: convId,
          messages: next,
          visitorTimezone: (Intl.DateTimeFormat().resolvedOptions().timeZone || ''),
        }),
      });
      const data = await res.json();
      setMessages(m => [...m, { role: 'assistant', content: data.reply || "Sorry, I glitched. Email Anas at muhammadanasq@gmail.com." }]);
    } catch {
      setMessages(m => [...m, { role: 'assistant', content: "Something went wrong. Email Anas at muhammadanasq@gmail.com." }]);
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    setConvId(freshId());
    setMessages([GREETING]);
    setInput('');
  }

  return (
    // Apple style (2026-12-12): a Messages like panel, grey and blue bubbles, pill composer, round send arrow.
    <div className="cw">
      <style dangerouslySetInnerHTML={{ __html: CW_CSS }} />
      <div className="cw-head">
        <img src="/anas-photo.jpg" alt="" className="cw-av" />
        <div className="cw-ttl"><b>Anas's assistant</b><span><i /> {loading ? 'Typing…' : 'Online'}</span></div>
        {messages.length > 1 && <button className="cw-new" onClick={reset} title="Start a new conversation">New chat</button>}
      </div>

      <div ref={scrollBoxRef} className="cw-body">
        {messages.map((m, i) => (
          <div key={i} className={`cw-b ${m.role === 'user' ? 'me' : 'bot'}`}><Linkified text={m.content} /></div>
        ))}
        {messages.length === 1 && !loading && (
          <div className="cw-starters">
            {STARTERS.map((s) => <button key={s} onClick={() => sendText(s)}>{s}</button>)}
          </div>
        )}
        {loading && <div className="cw-b bot cw-typing"><i /><i /><i /></div>}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); sendText(input); }} className="cw-foot">
        <div className="cw-comp">
          <textarea
            ref={inputRef}
            value={input}
            rows={1}
            maxLength={1000}
            placeholder="Ask about Anas's work"
            onChange={e => {
              setInput(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = Math.min(e.target.scrollHeight, 110) + 'px';
            }}
            onKeyDown={e => {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              const el = e.target;
              if (e.ctrlKey || e.shiftKey) {
                const start = el.selectionStart, end = el.selectionEnd;
                setInput(el.value.slice(0, start) + '\n' + el.value.slice(end));
                requestAnimationFrame(() => {
                  el.selectionStart = el.selectionEnd = start + 1;
                  el.style.height = 'auto';
                  el.style.height = Math.min(el.scrollHeight, 110) + 'px';
                });
              } else {
                sendText(el.value);
              }
            }}
          />
          <button type="submit" disabled={loading || !input.trim()} className={input.trim() ? 'on' : ''} aria-label="Send">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M6 11l6-6 6 6" /></svg>
          </button>
        </div>
        <div className="cw-note">Chats are saved so Anas can follow up. Please don't share card numbers or passwords.</div>
      </form>
    </div>
  );
}

const CW_CSS = `
.cw{display:flex;flex-direction:column;height:560px;max-height:76vh;background:#fff;color:#1d1d1f;border-radius:28px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.35)}
.cw-head{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid rgba(0,0,0,.07);background:rgba(251,251,253,.9)}
.cw-av{width:38px;height:38px;border-radius:50%;object-fit:cover}
.cw-ttl{flex:1;display:flex;flex-direction:column;line-height:1.25}
.cw-ttl b{font-size:16px;font-weight:600;letter-spacing:-.02em}
.cw-ttl span{font-size:12.5px;color:#86868b;display:flex;align-items:center;gap:5px}
.cw-ttl i{width:7px;height:7px;border-radius:50%;background:#30d158;display:inline-block}
.cw-new{border:0;background:#f2f2f7;color:#0071e3;font-size:13px;border-radius:980px;padding:6px 12px;cursor:pointer}
.cw-new:hover{background:#e8e8ed}
.cw-body{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:6px}
.cw-b{max-width:82%;padding:9px 14px;border-radius:19px;font-size:16px;line-height:1.38;letter-spacing:-.02em;white-space:pre-wrap;overflow-wrap:anywhere;animation:cwpop .3s cubic-bezier(.25,.1,.25,1) both}
.cw-b.bot{align-self:flex-start;background:#e9e9eb}
.cw-b.me{align-self:flex-end;background:#0071e3;color:#fff}
.cw-b.me a{color:#fff !important}
.cw-b a{color:#0071e3 !important;font-weight:500 !important}
@keyframes cwpop{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.cw-starters{display:flex;flex-direction:column;align-items:flex-start;gap:8px;margin-top:8px}
.cw-starters button{border:1px solid #d2d2d7;background:#fff;color:#0071e3;font-size:15px;letter-spacing:-.01em;border-radius:980px;padding:8px 15px;cursor:pointer;transition:background .2s,border-color .2s}
.cw-starters button:hover{background:#f5f5f7;border-color:#0071e3}
.cw-typing{display:flex;gap:5px;padding:13px 15px}
.cw-typing i{width:7px;height:7px;border-radius:50%;background:#8e8e93;animation:cwbl 1.2s infinite}
.cw-typing i:nth-child(2){animation-delay:.18s}.cw-typing i:nth-child(3){animation-delay:.36s}
@keyframes cwbl{0%,60%,100%{opacity:.35}30%{opacity:1}}
.cw-foot{padding:10px 12px 12px;border-top:1px solid rgba(0,0,0,.07)}
.cw-comp{display:flex;align-items:flex-end;gap:6px;border:1px solid #d2d2d7;border-radius:22px;padding:4px 4px 4px 15px}
.cw-comp:focus-within{border-color:#a1a1a6}
.cw-comp textarea{flex:1;border:0;padding:7px 0;font-size:16px;line-height:1.35;resize:none;max-height:110px;background:transparent;border-radius:0}
.cw-comp textarea:focus{box-shadow:none}
.cw-comp button{flex:none;width:32px;height:32px;margin:2px;border-radius:50%;border:0;background:#d2d2d7;color:#fff;display:grid;place-items:center}
.cw-comp button.on{background:#0071e3;cursor:pointer}
.cw-note{font-size:11.5px;color:#86868b;margin:8px 4px 0;text-align:center}
`;

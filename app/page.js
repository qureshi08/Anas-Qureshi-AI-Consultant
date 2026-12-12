import ChatWidget from './components/ChatWidget';
import Reveal from './components/Reveal';

// Job search page (2026-10-29): hiring managers land here from the resume, so it says who he is,
// five proofs and how to reach him. Every fact comes from Jobs/resume/resume_source.md.
// Look: Apple product page (2026-12-12, Anas): frosted nav, huge centred type, bento tiles,
// a dark showcase section, quiet footer. Styles live in the <style> block at the bottom.
const WORK = [
  {
    area: 'Banking · credit risk',
    from: '6 weeks', to: '48 hours',
    title: 'IFRS 9 credit loss product, built from bank automation.',
    line: 'Automated 20+ Excel credit risk models for ZTBL, a development bank, in Python and SQL, then started the ECL Calculator, now on Microsoft AppSource with a methodology co developed with KPMG.',
    stack: ['Python', 'SQL', 'Docker'],
    tone: 'dark',
  },
  {
    area: 'Retail · UAE and KSA',
    from: '7 days', to: '2 hours',
    title: 'Monthly retail reporting for PepsiCo.',
    line: 'One pipeline across 13 retailers with AI assisted SKU matching, automated refresh and validation, and Tableau dashboards.',
    stack: ['Python', 'Gemini', 'Tableau'],
    tone: 'light',
  },
  {
    area: 'AI agents · pilot',
    big: '20 / 20',
    title: 'Text to SQL agent on a self hosted model.',
    line: 'Plain language questions become SQL on credit loss data, read only through an MCP server, each bank isolated, every query audited. A pilot on synthetic data.',
    stack: ['MCP', 'SQL Server', 'Local LLM'],
    tone: 'light',
  },
  {
    area: 'Hiring · in production',
    big: 'Gemini + vision',
    title: 'AI recruitment portal.',
    line: 'Screens resumes with Gemini, including image only PDFs, with role based access for four roles, Microsoft sign in and audit logs.',
    stack: ['Next.js', 'Supabase', 'Gemini API'],
    tone: 'light',
  },
  {
    area: 'Tax compliance · Saudi Arabia',
    big: '6 / 6 APIs',
    title: 'ZATCA e-invoicing gateway.',
    line: 'Connects accounting software (Odoo and Zoho) to ZATCA Phase 2: signed invoices, hash chaining, clearance and reporting, multi tenant.',
    stack: ['TypeScript', 'Next.js', 'Odoo', 'Zoho'],
    tone: 'wide',
  },
];

const SKILLS = ['Python', 'SQL', 'LLMs and agents', 'MCP', 'REST APIs', 'Docker', 'Next.js', 'NestJS'];
const LINKS = {
  email: 'mailto:muhammadanasq@gmail.com',
  linkedin: 'https://linkedin.com/in/anasqureshiai',
  resume: '/resume.pdf',
};

function Tile({ w, i }) {
  return (
    <Reveal delay={(i % 2) * 90} className={`tile ${w.tone}`}>
      <div className="t-area">{w.area}</div>
      {w.from
        ? <div className="t-big"><span className="t-from">{w.from}</span><span className="t-arrow">→</span><span className="grad">{w.to}</span></div>
        : <div className="t-big"><span className="grad">{w.big}</span></div>}
      <h3>{w.title}</h3>
      <p>{w.line}</p>
      <div className="t-stack">{w.stack.map(s => <span key={s}>{s}</span>)}</div>
    </Reveal>
  );
}

export default function Home() {
  return (
    <main className="home">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <nav className="nav glass">
        <div className="nav-in">
          <a href="#top" className="brand">Anas Qureshi</a>
          <div className="nav-links">
            <a href="#work">Work</a>
            <a href="#assistant">Ask AI</a>
            <a href="#contact">Contact</a>
            <a href={LINKS.resume} className="nav-cta">Resume</a>
          </div>
        </div>
      </nav>

      <header id="top" className="hero">
        <Reveal>
          <img src="/anas-photo.jpg" alt="Anas Qureshi" width="104" height="104" className="me" />
          <div className="eyebrow">AI Implementation Engineer</div>
          <h1>
            I add AI to finance, tax and retail software, and make it work on <span className="grad">real company data.</span>
          </h1>
          <p className="lede">
            At Convergent Business Technologies since 2024, building LLM integrations, agents and data pipelines for
            banking, retail and tax compliance work in Saudi Arabia, the UAE and Pakistan. Based in Islamabad and
            ready to relocate to Riyadh.
          </p>
          <div className="ctas">
            <a href={LINKS.resume} className="btn">Download resume</a>
            <a href={LINKS.email} className="link">Email me</a>
            <a href={LINKS.linkedin} target="_blank" rel="noreferrer" className="link">LinkedIn</a>
          </div>
        </Reveal>
        <Reveal delay={150} className="skills">
          {SKILLS.map(s => <span key={s}>{s}</span>)}
        </Reveal>
      </header>

      <section id="work" className="work">
        <Reveal className="sec-head">
          <h2>Systems I built.</h2>
          <p>Five products and pipelines running on real banking, retail and tax data.</p>
        </Reveal>
        <div className="bento">
          {WORK.map((w, i) => <Tile key={w.title} w={w} i={i} />)}
        </div>
      </section>

      <section id="assistant" className="ask">
        <div className="ask-in">
          <Reveal className="ask-copy">
            <div className="eyebrow dark">Live</div>
            <h2>Ask my assistant.</h2>
            <p>I built it. Ask about any project, my stack or my availability. It answers from my real record.</p>
          </Reveal>
          <Reveal delay={120} className="ask-box">
            <ChatWidget />
          </Reveal>
        </div>
      </section>

      <section id="contact" className="contact">
        <Reveal>
          <h2>Hiring for AI integration<br />in <span className="grad">Saudi Arabia?</span></h2>
          <p>I can start with one month's notice and relocate to Riyadh.</p>
          <div className="ctas">
            <a href={LINKS.email} className="btn">Email me</a>
            <a href={LINKS.resume} className="btn ghost">Resume (PDF)</a>
            <a href={LINKS.linkedin} target="_blank" rel="noreferrer" className="link">LinkedIn</a>
          </div>
        </Reveal>
      </section>

      <footer className="foot">
        <div className="foot-in">
          <span>© 2026 Anas Qureshi. AI Implementation Engineer.</span>
          <span><a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></span>
        </div>
      </footer>
    </main>
  );
}

const CSS = `
.home{background:#fff}
.nav{position:sticky;top:0;z-index:100;border-bottom:1px solid rgba(0,0,0,.08)}
.nav-in{max-width:1024px;margin:0 auto;height:52px;padding:0 22px;display:flex;align-items:center;justify-content:space-between}
.brand{font-size:19px;font-weight:600;letter-spacing:-.02em;text-decoration:none;color:#1d1d1f}
.nav-links{display:flex;align-items:center;gap:26px}
.nav-links a{font-size:13px;color:#1d1d1f;opacity:.8;text-decoration:none;letter-spacing:-.01em;transition:opacity .2s}
.nav-links a:hover{opacity:1}
.nav-links .nav-cta{opacity:1;background:#0071e3;color:#fff;padding:5px 13px;border-radius:980px;font-size:12.5px}
@media(max-width:560px){.nav-links{gap:16px}.nav-links a:nth-child(-n+2){display:none}}

.hero{text-align:center;padding:84px 22px 72px;max-width:980px;margin:0 auto}
.me{width:104px;height:104px;border-radius:50%;object-fit:cover;margin-bottom:22px;box-shadow:0 12px 40px rgba(0,0,0,.14)}
.eyebrow{font-size:21px;font-weight:600;color:#6e6e73;letter-spacing:-.02em;margin-bottom:12px}
.eyebrow.dark{color:#86868b;font-size:17px}
.hero h1{font-size:clamp(40px,7vw,80px);font-weight:700;letter-spacing:-.045em;line-height:1.04;margin-bottom:24px}
.lede{font-size:clamp(19px,2.2vw,23px);line-height:1.42;color:#6e6e73;max-width:760px;margin:0 auto 32px;letter-spacing:-.02em}
.ctas{display:flex;justify-content:center;align-items:center;gap:24px;flex-wrap:wrap}
.ctas .link{font-size:19px}
.hero .btn{font-size:17px;padding:12px 24px}
.skills{display:flex;justify-content:center;flex-wrap:wrap;gap:8px;margin-top:48px}
.skills span{font-size:14px;color:#1d1d1f;background:#f5f5f7;border-radius:980px;padding:7px 15px;letter-spacing:-.01em}

.work{background:#f5f5f7;padding:96px 22px}
.sec-head{text-align:center;max-width:760px;margin:0 auto 48px}
.sec-head h2,.ask h2,.contact h2{font-size:clamp(36px,5.5vw,64px);font-weight:700;letter-spacing:-.04em;line-height:1.06;margin-bottom:14px}
.sec-head p{font-size:21px;color:#6e6e73;letter-spacing:-.02em}
.bento{max-width:1024px;margin:0 auto;display:grid;grid-template-columns:repeat(2,1fr);gap:20px}
.tile{background:#fff;border-radius:28px;padding:38px 36px 34px;display:flex;flex-direction:column;gap:12px;box-shadow:0 1px 2px rgba(0,0,0,.03);transition:transform .5s cubic-bezier(.25,.1,.25,1),box-shadow .5s cubic-bezier(.25,.1,.25,1)}
.tile:hover{transform:translateY(-4px) scale(1.005);box-shadow:0 20px 50px rgba(0,0,0,.09)}
.tile.dark{background:#000;color:#f5f5f7}
.tile.dark h3{color:#f5f5f7}.tile.dark p{color:#a1a1a6}.tile.dark .t-area{color:#86868b}.tile.dark .t-from{color:#6e6e73}
.tile.dark .t-stack span{background:#1d1d1f;color:#f5f5f7}
.tile.wide{grid-column:1 / -1}
.t-area{font-size:14px;font-weight:600;color:#6e6e73;letter-spacing:-.01em}
.t-big{font-size:clamp(34px,4.4vw,52px);font-weight:700;letter-spacing:-.045em;line-height:1.05;display:flex;align-items:baseline;flex-wrap:wrap;gap:0 12px;margin:2px 0 6px}
.t-from{color:#86868b;text-decoration:line-through;text-decoration-thickness:2px}
.t-arrow{color:#86868b;font-weight:400}
.tile h3{font-size:24px;font-weight:600;letter-spacing:-.025em;line-height:1.2}
.tile p{font-size:17px;color:#6e6e73;line-height:1.47}
.t-stack{display:flex;gap:6px;flex-wrap:wrap;margin-top:auto;padding-top:10px}
.t-stack span{font-size:12px;font-weight:500;background:#f5f5f7;border-radius:980px;padding:5px 11px}
@media(max-width:760px){.bento{grid-template-columns:1fr}.tile{padding:30px 24px 28px;border-radius:24px}}

.grad{background:linear-gradient(90deg,#0071e3 0%,#7d4dff 50%,#e3366c 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
.tile.dark .grad,.ask .grad{background:linear-gradient(90deg,#2997ff,#a77bff 50%,#ff6b9a);-webkit-background-clip:text;background-clip:text}

.ask{background:#000;color:#f5f5f7;padding:110px 22px}
.ask-in{max-width:1024px;margin:0 auto;display:grid;grid-template-columns:1fr 1.1fr;gap:56px;align-items:center}
.ask h2{color:#f5f5f7}
.ask-copy p{font-size:21px;color:#a1a1a6;letter-spacing:-.02em;line-height:1.42}
@media(max-width:860px){.ask-in{grid-template-columns:1fr;gap:32px}.ask{padding:80px 18px}}

.contact{text-align:center;padding:110px 22px 100px;background:#fff}
.contact p{font-size:21px;color:#6e6e73;margin-bottom:30px;letter-spacing:-.02em}
.contact .btn{font-size:17px;padding:12px 24px}

.foot{background:#f5f5f7;border-top:1px solid #d2d2d7}
.foot-in{max-width:1024px;margin:0 auto;padding:18px 22px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;font-size:12px;color:#86868b}
.foot a{color:#424245;text-decoration:none}.foot a:hover{text-decoration:underline}
`;

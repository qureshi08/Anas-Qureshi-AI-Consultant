// A small ? beside a heading. Uses the browser's own tooltip on purpose: no JavaScript, no state,
// and it works inside server components, which every page in this section is.
import { GLOSSARY } from './ui';

export default function Help({ k, t }) {
  const text = t || GLOSSARY[String(k || '').toLowerCase().trim()];
  if (!text) return null;
  return (
    <span
      title={text}
      aria-label={text}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        width: 14, height: 14, borderRadius: '50%', border: '1px solid var(--line)',
        color: 'var(--grey)', fontSize: 9, fontWeight: 700, lineHeight: 1,
        marginLeft: 5, verticalAlign: 'middle', cursor: 'help', flex: 'none',
      }}
    >?</span>
  );
}

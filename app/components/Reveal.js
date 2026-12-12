'use client';
// Fades and lifts children into view as they scroll in, the way Apple product pages do.
// Anything already above the fold or scrolled past (a fast scroll, an anchor jump) is revealed too,
// so no section can ever stay invisible.
import { useEffect, useRef } from 'react';

export default function Reveal({ children, as: Tag = 'div', delay = 0, className = '', style }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let done = false;
    const show = () => { if (done) return; done = true; el.classList.add('in'); cleanup(); };
    const check = () => { if (el.getBoundingClientRect().top < window.innerHeight * 0.92) show(); };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) show(); }, { threshold: 0.12 });
    function cleanup() { io.disconnect(); window.removeEventListener('scroll', check); window.removeEventListener('resize', check); }
    io.observe(el);
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    check();
    return cleanup;
  }, []);
  return <Tag ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${delay}ms`, ...style }}>{children}</Tag>;
}

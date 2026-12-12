'use client';
// A submit button that asks before a delete goes through.
export default function ConfirmButton({ message, className, children }) {
  return (
    <button type="submit" className={className} onClick={e => { if (!confirm(message)) e.preventDefault(); }}>
      {children}
    </button>
  );
}

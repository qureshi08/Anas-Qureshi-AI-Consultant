import { chipColor } from './ui';
export default function Chip({ children }) {
  const s = chipColor(String(children));
  return <span style={{ ...s, fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 999, whiteSpace: 'nowrap', textTransform: 'capitalize' }}>{String(children).replace(/_/g, ' ')}</span>;
}

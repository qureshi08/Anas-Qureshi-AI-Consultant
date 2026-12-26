import BizNav from './BizNav';
export const dynamic = 'force-dynamic';
export default function BusinessLayout({ children }) {
  return <div><BizNav />{children}</div>;
}

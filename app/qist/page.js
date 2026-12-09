import QistBook from './QistBook';

export const metadata = {
  title: 'Qist Book · demo',
  description: 'A working demo of Qist Book: customer ledger, WhatsApp reminders before each due date, mark paid, and a daily list of late customers to call.',
};

export const viewport = { width: 'device-width', initialScale: 1, maximumScale: 1 };

export default function Page() {
  return <QistBook />;
}

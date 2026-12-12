import FilerChat from './FilerChat';

export const metadata = {
  title: 'Become a filer · anas_qureshi.fin',
  description: 'Share your details for your income tax return and wealth statement. Anas Qureshi prepares and files it with FBR.',
  robots: { index: false, follow: false },
};

export const viewport = { width: 'device-width', initialScale: 1, maximumScale: 1, themeColor: '#ffffff' };

export default function Page({ searchParams }) {
  const ig = typeof searchParams?.ig === 'string' ? searchParams.ig : '';
  return <FilerChat ig={ig} />;
}

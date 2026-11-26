import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import '../styles/globals.css';

const involve = localFont({
  src: [
    { path: '../../public/fonts/Involve-Regular.ttf', weight: '400', style: 'normal' },
    { path: '../../public/fonts/Involve-Medium.ttf', weight: '500', style: 'normal' },
    { path: '../../public/fonts/Involve-SemiBold.ttf', weight: '600', style: 'normal' },
    { path: '../../public/fonts/Involve-Bold.ttf', weight: '700', style: 'normal' },
  ],
  variable: '--font-sans',
  display: 'swap',
});

export default function RootLayout({ children }: { children: ReactNode }) {
  // <html lang> is set by the [locale] layout
  return (
    <html className={involve.variable}>
      <body>{children}</body>
    </html>
  );
}

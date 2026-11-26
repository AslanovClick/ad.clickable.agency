import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '../../styles/globals.css';
import { involve } from '../../styles/fonts';

export const metadata: Metadata = {
  title: 'Clickable Ads',
  // demo with test data: keep it out of search engines
  robots: { index: false, follow: false },
};

// Root layout for "/" only (redirects to /en/). Localized pages use the
// [locale] layout, which is a second root layout and sets <html lang>.
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={involve.variable}>
      <body>{children}</body>
    </html>
  );
}

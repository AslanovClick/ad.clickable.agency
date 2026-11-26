import localFont from 'next/font/local';

export const involve = localFont({
  src: [
    { path: '../../public/fonts/Involve-Regular.ttf', weight: '400', style: 'normal' },
    { path: '../../public/fonts/Involve-Medium.ttf', weight: '500', style: 'normal' },
    { path: '../../public/fonts/Involve-SemiBold.ttf', weight: '600', style: 'normal' },
    { path: '../../public/fonts/Involve-Bold.ttf', weight: '700', style: 'normal' },
  ],
  variable: '--font-sans',
  display: 'swap',
});

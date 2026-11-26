'use client';

import { useEffect } from 'react';

export default function RootRedirect() {
  useEffect(() => {
    window.location.replace('/en/');
  }, []);

  return (
    <>
      <meta httpEquiv="refresh" content="0; url=/en/" />
      <a href="/en/">Continue</a>
    </>
  );
}

'use client';
// Boots the full client app after mount. Server-rendered static SEO content
// (passed as children from server components) shows first for crawlers/no-JS,
// then the interactive storefront takes over.
import { useEffect, useState } from 'react';
import Storefront from './Storefront.jsx';

export default function AppBoot({ children }) {
  const [booted, setBooted] = useState(false);
  useEffect(() => {
    setBooted(true);
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);
  return booted ? <Storefront /> : <>{children}</>;
}

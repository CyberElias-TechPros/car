import './globals.css';

export const metadata = {
  title: { default: 'Delgra Autos — Quality Cars in Port Harcourt, Nigeria', template: '%s | DELGRA AUTOS' },
  description: "Delgra Autos — Port Harcourt's inspection-first managed vehicle marketplace. Every car passes an independent 200-point inspection; escrow-protected payment; dealer delivery tracking.",
  manifest: '/manifest.webmanifest',
  openGraph: {
    type: 'website', siteName: 'DELGRA AUTOS',
    title: 'DELGRA AUTOS — Inspection-First Managed Vehicle Marketplace',
    description: 'Every vehicle passes a 200-point independent inspection. Escrow-protected deals, delivery tracking, trusted dealers in Port Harcourt.',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head><link rel="preload" href="/fonts/inter-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" /></head>
      <body>{children}</body>
    </html>
  );
}

export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#17324D' };

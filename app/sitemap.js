import { getPublishedVehicles, SITE_URL } from '../lib/queries.js';

export const dynamic = 'force-dynamic';

const STATIC_ROUTES = ['/how', '/services', '/contact', '/blog', '/calculator', '/pricing', '/faq', '/team', '/shop', '/terms', '/privacy', '/refunds'];

export default function sitemap() {
  const now = new Date();
  const vehicles = getPublishedVehicles();
  return [
    { url: `${SITE_URL}/`, lastModified: now, priority: 1 },
    { url: `${SITE_URL}/cars`, lastModified: now, priority: 0.9 },
    { url: `${SITE_URL}/dealers`, lastModified: now, priority: 0.7 },
    ...STATIC_ROUTES.map((loc) => ({ url: `${SITE_URL}${loc}`, lastModified: now, priority: 0.6 })),
    ...vehicles.map((v) => ({ url: `${SITE_URL}/vehicle/${v.id}`, lastModified: now, priority: 0.9 })),
  ];
}

import AppBoot from '../components/AppBoot.jsx';
import { getPublishedVehicles, getDealers, carName, nairaFmt, PHONE } from '../lib/queries.js';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Delgra Autos — Quality Cars in Port Harcourt, Nigeria',
  description: "Delgra Autos — Port Harcourt's inspection-first managed vehicle marketplace. Every car passes an independent 200-point inspection; escrow-protected payment; dealer delivery tracking.",
  alternates: { canonical: '/' },
};

export default function HomePage() {
  const vehicles = getPublishedVehicles();
  const dealers = getDealers();
  return (
    <AppBoot>
      <main className="wrap">
        <h1>DELGRA AUTOS — Quality Cars in Port Harcourt, Nigeria</h1>
        <p>Port Harcourt&apos;s inspection-first managed vehicle marketplace. Every car passes an independent 200-point inspection, payment is escrow-protected, and {vehicles.length} quality cars are in stock right now — Nigeria-used and foreign-used, delivered nationwide.</p>
        <h2>Latest cars in stock</h2>
        <ul>
          {vehicles.slice(0, 12).map((v) => (
            <li key={v.id}><a href={`/vehicle/${v.id}`}>{carName(v)}</a> — <strong>{nairaFmt(v.asking_price_kobo)}</strong> · {v.city}, {v.state}{v.featured ? ' · ★ Featured' : ''}</li>
          ))}
        </ul>
        <p>{dealers.length} approved partner dealers · serving Rivers &amp; Bayelsa</p>
        <p><a href={`tel:${PHONE}`}>📞 Call +234 905 862 8386</a> · <a href="https://wa.me/2349058628386">WhatsApp us</a> · <a href="/cars">Browse all cars</a></p>
      </main>
    </AppBoot>
  );
}

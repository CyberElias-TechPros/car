import AppBoot from '../../components/AppBoot.jsx';
import { getPublishedVehicles, carName, nairaFmt, PHONE } from '../../lib/queries.js';

export const dynamic = 'force-dynamic';

export function generateMetadata() {
  const n = getPublishedVehicles().length;
  return {
    title: `Cars for Sale in Port Harcourt (${n} Inspected)`,
    description: `${n} inspected cars for sale in Port Harcourt — Nigeria-used & foreign-used SUVs and sedans with 200-point inspection reports, escrow-protected payment and nationwide delivery.`,
    alternates: { canonical: '/cars' },
  };
}

export default function CarsPage() {
  const vehicles = getPublishedVehicles();
  return (
    <AppBoot>
      <main className="wrap">
        <h1>Cars for Sale in Port Harcourt</h1>
        <p>Every vehicle below passed an independent 200-point inspection by Delgra Autos before publication.</p>
        <ul>
          {vehicles.map((v) => (
            <li key={v.id}><a href={`/vehicle/${v.id}`}>{carName(v)}</a> — <strong>{nairaFmt(v.asking_price_kobo)}</strong> · {v.city}, {v.state}{v.featured ? ' · ★ Featured' : ''}</li>
          ))}
        </ul>
        <p><a href={`tel:${PHONE}`}>📞 Call +234 905 862 8386</a> · <a href="https://wa.me/2349058628386">WhatsApp us</a></p>
      </main>
    </AppBoot>
  );
}

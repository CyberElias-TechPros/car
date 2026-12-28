import AppBoot from '../../components/AppBoot.jsx';
import { getDealers, PHONE } from '../../lib/queries.js';

export const dynamic = 'force-dynamic';

export function generateMetadata() {
  const n = getDealers().length;
  return {
    title: 'Trusted Car Dealers in Port Harcourt',
    description: `${n} approved partner dealers on Delgra Autos — verified businesses selling inspected cars in Port Harcourt, Rivers State.`,
    alternates: { canonical: '/dealers' },
  };
}

export default function DealersPage() {
  const dealers = getDealers();
  return (
    <AppBoot>
      <main className="wrap">
        <h1>Our Partner Dealers</h1>
        <ul>
          {dealers.map((d, i) => (
            <li key={i}><strong>{d.legal_name}</strong> — {d.city}, {d.state}</li>
          ))}
        </ul>
        <p><a href={`tel:${PHONE}`}>📞 Call +234 905 862 8386</a> · <a href="/cars">Browse cars</a></p>
      </main>
    </AppBoot>
  );
}

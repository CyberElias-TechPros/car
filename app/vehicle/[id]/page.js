import AppBoot from '../../../components/AppBoot.jsx';
import { getVehicle, carName, nairaFmt, SITE_URL, PHONE } from '../../../lib/queries.js';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const v = getVehicle(id);
  if (!v) return { title: 'Car Not Found' };
  const name = carName(v);
  const price = nairaFmt(v.asking_price_kobo);
  return {
    title: `${name} for Sale — ${price}`,
    description: `${name} for sale in ${v.city || 'Port Harcourt'} for ${price}. ${v.insp_outcome ? 'Passed Delgra Autos 200-point inspection (' + String(v.insp_outcome).replaceAll('_', ' ') + '). ' : ''}Escrow-protected purchase, inspected quality, nationwide delivery. Call +234 905 862 8386.`,
    alternates: { canonical: `/vehicle/${v.id}` },
    openGraph: {
      type: 'website', siteName: 'DELGRA AUTOS',
      title: `${name} — ${price} | DELGRA AUTOS`,
      ...(v.photo_id ? { images: [`${SITE_URL}/files/public/${v.photo_id}`] } : {}),
    },
  };
}

export default async function VehiclePage({ params }) {
  const { id } = await params;
  const v = getVehicle(id);
  if (!v) {
    return (
      <AppBoot>
        <main className="wrap"><h1>Car not found</h1><p>This listing is no longer available.</p><p><a href="/cars">Browse cars</a></p></main>
      </AppBoot>
    );
  }
  const name = carName(v);
  const facts = [['Body type', v.body_type], ['Fuel', v.fuel], ['Transmission', v.transmission], ['Mileage', v.mileage ? `${v.mileage} km` : ''], ['Engine', v.engine_size], ['Seats', v.seating], ['Usage category', v.usage_category], ['Location', `${v.city || ''}, ${v.state || ''}`]].filter(([, val]) => val);
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Vehicle', name, brand: v.make, model: v.model,
    vehicleModelDate: String(v.year || ''), bodyType: v.body_type, fuelType: v.fuel,
    itemCondition: 'https://schema.org/UsedCondition',
    offers: { '@type': 'Offer', price: Math.round((+v.asking_price_kobo || 0) / 100), priceCurrency: 'NGN', availability: 'https://schema.org/InStock', seller: { '@type': 'AutoDealer', name: 'DELGRA AUTOS', telephone: PHONE } },
  };
  return (
    <AppBoot>
      <main className="wrap">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <p><a href="/">Home</a> › <a href="/cars">Cars</a> › {name}</p>
        <h1>{name}</h1>
        <p><strong>{nairaFmt(v.asking_price_kobo)}</strong>{v.featured ? ' · ★ Featured listing' : ''}</p>
        {v.photo_id ? <p><img src={`/files/public/${v.photo_id}`} alt={name} width="900" /></p> : null}
        {v.description_public ? <p>{v.description_public}</p> : null}
        <dl>{facts.map(([k2, val]) => (<div key={k2}><dt>{k2}</dt><dd>{val}</dd></div>))}</dl>
        {v.insp_outcome ? <p>Inspection outcome: <strong>{String(v.insp_outcome).replaceAll('_', ' ')}</strong> — point-in-time record of a 200-point inspection by Delgra Autos.</p> : null}
        <p>{v.ownership_type === 'company_owned' ? 'Showroom stock — sold & serviced by Delgra Autos.' : 'Verified partner stock — sold with our coordination & support.'} Payment is held in escrow until handover is confirmed.</p>
        <p><a href={`tel:${PHONE}`}>📞 Call +234 905 862 8386</a> · <a href="https://wa.me/2349058628386">WhatsApp us</a> · <a href="/cars">Browse all cars</a></p>
      </main>
    </AppBoot>
  );
}

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Inspector, api, naira, go, BRAND, PHONE_DISPLAY, PHONE_LINK, WA_LINK, carSrcSet, VehicleCard, VehicleRow, LeadForm, FinanceCalc, BLOG_POSTS, CATEGORIES, usePub, useFavCmp, PageBanner, SecHead, FindBar, CountersRow, DealersSection, TestiStrip, BlogRow, AppBand, CitiesGrid, ChooseLight, LatestCars, BrandsRow } from './Storefront.jsx';

// Route-only public sections — lazy chunk, excluded from the initial bundle.

const SERVICES2 = [
  { slug: 'inspection', icon: '🔍', title: 'Pre-Purchase Inspection', img: '/cars/suv-white.webp', short: 'Buying a car elsewhere? Our certified inspectors check engine, transmission, body, electrics and road-worthiness — with a written report before you pay.',
    body: ['A professional inspection is the difference between a bargain and a money pit. Our inspectors physically examine the car: engine and transmission health, cooling system, brakes, steering and suspension, tyres, electrics, bodywork and paint, accident-damage signs, and a road test.', 'You receive a clear written report covering accident history, repainting, known faults, service history and an honest condition grade — everything you need to negotiate fairly and buy with confidence, whether the car is ours or another seller\'s.'],
    points: ['Engine & transmission diagnostics', 'Accident damage & repaint checks', 'Electrical system full scan', 'Brake, steering & suspension test', 'Road test with written report'],
    process: [['Book', 'Call or WhatsApp with the car\'s location and details.'], ['Inspect', 'Our inspector attends, tests and photographs everything.'], ['Report', 'You get the full written report — then decide with confidence.']] },
  { slug: 'engine-service', icon: '🔧', title: 'Engine & Transmission Service', img: '/cars/luxury-sedan-dark.webp', short: 'Servicing, diagnostics and repairs through our trusted workshop partners — keep your car healthy long after purchase day.',
    body: ['Beyond buying and selling, Delgra Autos supports owners with servicing and repair coordination through vetted workshop partners: routine maintenance, engine diagnostics, transmission service and fault rectification.', 'Every job is scoped in writing before work begins, with parts and labour itemised — the same transparency you get on our car inspections, applied to keeping your car on the road.'],
    points: ['Full servicing & oil changes', 'Engine diagnostics & fault finding', 'Transmission service & repairs', 'Suspension & brake overhaul', 'Genuine parts, itemised billing'],
    process: [['Diagnose', 'We identify the fault and quote in writing first.'], ['Approve', 'You approve the itemised quote before any work.'], ['Drive', 'Collect your serviced car, road-tested and washed.']] },
  { slug: 'sourcing', icon: '🎯', title: 'Special Car Sourcing', img: '/cars/coupe-sport.webp', short: 'Tell us the exact make, model and budget you want. We find it, inspect it, verify the documents and bring it to your doorstep anywhere in Nigeria.',
    body: ['Looking for a specific car that is not on our lot today? Our sourcing team searches our dealer network and private sellers, then puts any candidate through the same inspection and document verification as our own stock.', 'You approve the car only after seeing the inspection report and full details — and payment is coordinated securely through Delgra Autos until handover.'],
    points: ['Exact make, model & trim search', 'Inspection before you commit', 'Document & ownership verification', 'Secure coordinated payment', 'Delivery to your city'],
    process: [['Brief us', 'Share the car, budget and must-haves on WhatsApp.'], ['We find & inspect', 'Candidates are inspected and fully documented.'], ['You approve', 'Approve the report, pay, and we deliver.']] },
  { slug: 'sell', icon: '💰', title: 'Sell Your Car', img: '/cars/sedan-silver.webp', short: 'Free valuation, professional photography and marketing to ready buyers. We handle enquiries and viewings — you get paid when your car sells.',
    body: ['Selling privately means endless calls, unqualified buyers and wasted weekends. Delgra Autos markets your car to verified buyers, handles all enquiries and viewing appointments, and negotiates within your agreed price.', 'Your car is photographed professionally, listed across our channels with an honest condition summary, and every serious buyer is qualified before any viewing. When it sells, settlement is coordinated securely.'],
    points: ['Free written valuation', 'Professional photos & marketing', 'Qualified buyers only', 'We handle all viewings', 'Secure settlement on sale'],
    process: [['Valuation', 'Tell us about your car — get a fair price guide free.'], ['List & market', 'Professional photos, listing and buyer outreach.'], ['Sold & settled', 'We close the sale and settle your agreed amount.']] },
  { slug: 'delivery', icon: '🚚', title: 'Nationwide Delivery', img: '/cars/suv-dark.webp', short: 'Bought from us and live in Lagos, Abuja or anywhere in Nigeria? We coordinate insured transport of your car to your city, documented door-to-door.',
    body: ['Distance should never stop you buying the right car. Delgra Autos coordinates insured vehicle transport from Port Harcourt to Lagos, Abuja, Bayelsa, Akwa Ibom and other cities across Nigeria.', 'Your car is inspected and photographed before dispatch, transported by vetted carriers, and handed over against a signed delivery note with all documents.'],
    points: ['Insured transport partners', 'Pre-dispatch inspection & photos', 'Lagos, Abuja & nationwide', 'Signed delivery documentation', 'Live updates while in transit'],
    process: [['Confirm', 'Approve your car and delivery address.'], ['Dispatch', 'Inspected, photographed and loaded for transport.'], ['Handover', 'Signed delivery at your doorstep, documents included.']] },
  { slug: 'finance', icon: '💳', title: 'Finance Guidance', img: '/cars/hero.webp', short: 'Plan your purchase properly: use our calculator on any car page to work out deposit and monthly payments, then talk to us about financing options.',
    body: ['Most buyers do not need to pay the full price upfront. Our finance calculator shows realistic monthly estimates for any car on our lot, so you can choose a deposit and repayment period that fit your budget.', 'Speak to our team after running your numbers — we will guide you on the practical next steps, required documents and total cost, with no hidden charges.'],
    points: ['Instant monthly payment estimates', 'Flexible deposit & term options', 'Clear total-cost breakdown', 'Document checklist guidance', 'No hidden charges, ever'],
    process: [['Calculate', 'Use the calculator on any car page.'], ['Talk to us', 'We explain options against your budget.'], ['Drive sooner', 'Finance your car and spread the cost monthly.']] },
];

const FAQS = [
  ['How does buying a car from Delgra Autos work?', 'Browse inspected cars online, then book a viewing at our Port Harcourt showroom or request a video walkaround. When you find your car, we confirm the final price in writing, you pay securely through Delgra Autos, and we handle documentation and handover — driving delivery or transporting the car to your city if you are outside Port Harcourt.'],
  ['Are the cars really inspected?', 'Yes. Every car we sell is physically inspected by a trained inspector covering the engine, transmission, electrics, brakes, steering, suspension, tyres, bodywork and a road test. Accident history, repainting, known faults and service records are checked and summarised on the listing, so you buy with eyes open.'],
  ['Can I buy if I am not in Port Harcourt?', 'Absolutely. Most of our buyers are outside Rivers State. We send detailed photos, inspection highlights and walkaround videos, coordinate secure payment, and arrange insured transport to Lagos, Abuja, Bayelsa, Akwa Ibom and other cities with signed delivery documentation.'],
  ['What payment methods do you accept?', 'Payment for cars is coordinated through Delgra Autos so both sides are protected. Talk to our team for the current confirmed payment channels for your purchase — never send money to an unknown personal account when buying a car.'],
  ['Can I pay in instalments or use finance?', 'Use the finance calculator on any car page to estimate monthly payments for your chosen deposit and term, then speak with our team. We will explain the reality of each option against your budget, including total cost — no hidden charges.'],
  ['How do I sell my car through Delgra Autos?', 'Send us your car details for a free valuation. We photograph and market your car to qualified buyers, handle all enquiries and viewings, and coordinate secure settlement when it sells. Getting started takes two minutes on our Sell Your Car page.'],
  ['Which documents do I receive with the car?', 'You receive the full ownership document set for the car — vehicle licence papers, proof of ownership transfer documents and our sale documentation. Our team verifies document details against the car (including VIN/chassis matching) before handover.'],
];

const PARTS = [
  { id: 1, name: 'Engine Oil & Filter Service Kit', cat: 'Engine', img: '/parts/engine.webp', price: 45000, was: 55000 },
  { id: 2, name: 'Turbocharger Assembly — Petrol', cat: 'Engine', img: '/parts/engine.webp', price: 390000 },
  { id: 3, name: 'Alloy Wheel Set — 17" (Set of 4)', cat: 'Wheels & Tyres', img: '/parts/tyres.webp', price: 320000, was: 380000 },
  { id: 4, name: 'Premium SUV Tyres — Pair', cat: 'Wheels & Tyres', img: '/parts/tyres.webp', price: 180000 },
  { id: 5, name: 'Car Battery 70Ah — Heavy Duty', cat: 'Electrical', img: '/parts/battery.webp', price: 95000, was: 115000 },
  { id: 6, name: 'Alternator & Starter Service Kit', cat: 'Electrical', img: '/parts/battery.webp', price: 145000 },
  { id: 7, name: 'Full Detailing & Car Care Kit', cat: 'Car Care', img: '/parts/care-kit.webp', price: 38000 },
  { id: 8, name: 'Interior Care Bundle — Leather & Trim', cat: 'Car Care', img: '/parts/care-kit.webp', price: 52000, was: 64000 },
];

// Scroll-assembled inspection story (original adaptation of the
// "first the engine, then the car, now it's real" chapter pattern):
// as you scroll, the 200-point inspection builds point by point beside
// three chapters, with the active chapter highlighting. Progress is
// rAF-throttled and passive; on mobile the counter bar sticks and the
// photo hides so it never eats the viewport.
const INSP_CHAPTERS = [
  { n: '01', icon: '🔧', title: 'First, we lift it.', body: 'Every Delgra car starts on the ramp at our Port Harcourt inspection centre — not on a seller\'s word, not from photos alone. Our inspector gets hands (and eyes) on the car before it is ever listed.', points: 'Engine & gearbox · Cooling system · Underbody & accident signs' },
  { n: '02', icon: '🔍', title: 'Then, 200 points get checked.', body: 'Engine and transmission health, brakes, steering and suspension, tyres, electrics and a full OBD scan, bodywork and paint, lights — finished with a road test. Anything that affects safety, value or your wallet gets written down.', points: 'Brakes & tyres · Electrics & OBD · Body & paint · Road test' },
  { n: '03', icon: '📋', title: 'Now the report is yours.', body: 'You see the outcome before you pay: condition grade, accident history, repainting, known faults and service history — disclosed upfront, with the full report available at your viewing. If it isn\'t in the report, ask us. A confident seller shows their work.', points: 'Condition grade · Faults disclosed · Documents verified against the VIN' },
];
function InspectionStory() {
  const secRef = useRef(null); const [p, setP] = useState(0);
  useEffect(() => {
    const el = secRef.current; if (!el) return;
    let raf = 0;
    const update = () => { raf = 0; const r = el.getBoundingClientRect(); const total = r.height - innerHeight; const v = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0; setP((prev) => Math.abs(prev - v) < 0.002 ? prev : v); };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll);
    return () => { cancelAnimationFrame(raf); removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); };
  }, []);
  const points = Math.round(p * 200); const active = p < 0.34 ? 0 : p < 0.67 ? 1 : 2;
  return (<section className="wrap insp-story" ref={secRef}>
    <SecHead eyebrow="The Delgra Inspection" title="Built Point by Point" />
    <p className="center muted" style={{ marginTop: '-.4rem' }}>Scroll — and watch a Delgra inspection build, the same way it does on the ramp.</p>
    <div className="insp-story-grid">
      <div className="card insp-story-sticky">
        <img src="/cars/suv-dark.webp" srcSet={carSrcSet('/cars/suv-dark.webp')} sizes="(max-width:900px) 100vw, 560px" alt="Inspected SUV at the Delgra centre" loading="lazy" decoding="async" />
        <div className="insp-story-count"><strong>{points}</strong><span>/ 200 points checked</span></div>
        <div className="insp-progress" role="progressbar" aria-label="Inspection progress" aria-valuemin={0} aria-valuemax={200} aria-valuenow={points}><i style={{ width: (p * 100).toFixed(1) + '%' }} /></div>
        <p className="muted small">{active === 0 ? 'On the ramp — the inspection begins.' : active === 1 ? 'Point by point, everything that matters.' : 'Report complete — now it\'s yours to judge.'}</p>
      </div>
      <div className="insp-chapters">
        {INSP_CHAPTERS.map((c, i) => (<article key={c.n} className={'card insp-chapter' + (i === active ? ' on' : '')}>
          <p className="eyebrow">{c.n} · {c.icon}</p><h3>{c.title}</h3><p>{c.body}</p>
          <p className="insp-chips">{c.points}</p>
        </article>))}
        <p><button className="btn accent" onClick={() => go('/')}>Browse Inspected Cars →</button></p>
      </div>
    </div>
  </section>);
}

function AboutPage() {
  return (<main>
    <section className="page-hero"><div className="wrap"><p className="eyebrow light">★ About Us</p><h1>Port Harcourt's Trusted Car Dealer</h1><p>{BRAND} — inspected quality cars, verified documents, honest prices, nationwide delivery.</p></div></section>
    <section className="wrap split">
      <img className="split-img" src="/cars/hero.webp" srcSet={carSrcSet('/cars/hero.webp')} sizes="(max-width:900px) 100vw, 600px" alt="Delgra Autos showroom" loading="lazy" decoding="async" />
      <div><h2>Buy With Total Confidence</h2>
        <p>Buying a car shouldn't be a gamble. That's why every vehicle we sell passes a professional physical inspection and document verification before it reaches you — and why we show you the report.</p>
        <ul className="tick-list">
          <li>Physical inspection by trained inspectors (engine to road test)</li>
          <li>Ownership & customs document verification</li>
          <li>Availability reconfirmed before every viewing</li>
          <li>Guided paperwork, payment and delivery to your doorstep</li>
        </ul>
        <p><strong>Visit us:</strong> Port Harcourt, Rivers State<br /><strong>Call / WhatsApp:</strong> <a href={PHONE_LINK}>{PHONE_DISPLAY}</a><br /><strong>Open:</strong> Mon–Sat, 8am–7pm</p>
        <button className="btn accent" onClick={() => go('/')}>Browse Cars →</button></div>
    </section>
    <InspectionStory />
  </main>);
}

function ServicesPageLegacy() {
  const services = [
    ['🚗', 'Buy Inspected Cars', 'Every car on our lot is inspected, certified and ready to drive. Browse online, test drive in Port Harcourt, drive home.', 'Browse Cars', () => go('/')],
    ['💰', 'Sell Your Car', 'Free valuation, professional photography and marketing — we handle buyers and viewings, you get paid when it sells.', 'Get Valuation', () => go('/sell')],
    ['🎯', 'Car Sourcing', 'Tell us the exact make, model and budget you want. We find it, inspect it, and bring it to your doorstep anywhere in Nigeria.', 'Chat On WhatsApp', null],
    ['🔍', 'Pre-Purchase Inspection', 'Buying elsewhere? Our inspectors can check the car first — engine, transmission, body, electrics and road test, with a written report.', 'Book Inspection', null],
    ['🚚', 'Nationwide Delivery', 'Bought from us and live in Lagos, Abuja or anywhere Nigeria? We coordinate insured transport to your city.', 'Call Sales', null],
    ['💳', 'Finance Guidance', 'Use our calculator on any car page to plan your deposit and monthly payments, then talk to us — we will guide you to the right finance option.', 'Try Calculator', () => go('/calculator')],
  ];
  return (<main><section className="page-hero"><div className="wrap"><p className="eyebrow light">★ Our Services</p><h1>Everything Your Car Journey Needs</h1><p>From first search to keys-in-hand — and selling your current car along the way.</p></div></section>
    <section className="wrap"><div className="why-grid three">{services.map(([ic, t, b, cta, fn]) => (
      <div className="why-card" key={t}><span>{ic}</span><h3>{t}</h3><p>{b}</p>
      {fn ? <button className="btn small accent" onClick={fn}>{cta} →</button> : <a className="btn small accent" href={cta.includes('WhatsApp') ? WA_LINK : PHONE_LINK}>{cta} →</a>}</div>))}
    </div></section></main>);
}

function ContactPage() {
  return (<main><section className="page-hero"><div className="wrap"><p className="eyebrow light">★ Contact Us</p><h1>Talk To Delgra Autos</h1><p>We reply fast — call, WhatsApp, or send the form and we will call you back.</p></div></section>
    <section className="wrap split">
      <div>
        <div className="card"><h3>📞 Call / WhatsApp</h3><p className="price big" style={{ fontSize: '1.5rem' }}><a href={PHONE_LINK}>{PHONE_DISPLAY}</a></p>
          <div className="row wrap"><a className="btn accent" href={PHONE_LINK}>📞 Call Now</a><a className="btn whatsapp" href={WA_LINK} target="_blank" rel="noreferrer">💬 WhatsApp</a></div></div>
        <div className="card"><h3>📍 Showroom</h3><p>Port Harcourt, Rivers State, Nigeria<br />🕗 Monday – Saturday, 8:00am – 7:00pm</p>
          <p className="muted">Nationwide delivery available across all 36 states.</p></div>
      </div>
      <div className="card"><LeadForm title="Send us a message" /></div>
    </section></main>);
}

function BlogPage() {
  return (<main><section className="page-hero"><div className="wrap"><p className="eyebrow light">★ Our Blog</p><h1>News & Buying Guides</h1><p>Smart car buying advice from the Delgra Autos team.</p></div></section>
    <section className="wrap"><div className="why-grid three">{BLOG_POSTS.map((b) => (
      <article className="mx-blog" key={b.id}><img src={b.img} srcSet={carSrcSet(b.img)} sizes="(max-width:640px) 100vw, 400px" alt={b.title} loading="lazy" decoding="async" />
        <div className="mx-blog-body"><span className="muted">✍️ Delgra Autos · {b.date}</span><h4>{b.title}</h4><p>{b.excerpt}</p>
        <button className="btn small accent" onClick={() => go('/blog/' + b.id)}>Read More →</button></div></article>))}
    </div></section></main>);
}

function ArticlePage({ id }) {
  const b = BLOG_POSTS.find((x) => x.id === id) || BLOG_POSTS[0];
  return (<main className="wrap narrow" style={{ maxWidth: 820 }}>
    <button className="btn secondary small" onClick={() => go('/blog')}>← All articles</button>
    <img className="gallery-main" src={b.img} srcSet={carSrcSet(b.img)} sizes="(max-width:768px) 100vw, 920px" fetchPriority="high" alt={b.title} style={{ marginTop: '1rem' }} />
    <p className="muted" style={{ marginTop: '.8rem' }}>✍️ Delgra Autos · {b.date}</p><h1>{b.title}</h1>
    {b.body.map((para, i) => <p key={i}>{para}</p>)}
    <div className="card center"><h3>Looking for a car?</h3><p>Browse our inspected showroom stock today.</p>
      <button className="btn accent" onClick={() => go('/')}>Browse Cars →</button> <a className="btn whatsapp" href={WA_LINK} target="_blank" rel="noreferrer">💬 Ask Us</a></div>
  </main>);
}

function CalculatorPage() {
  return (<main><section className="page-hero"><div className="wrap"><p className="eyebrow light">★ Finance Calculator</p><h1>Plan Your Car Purchase</h1><p>Set your budget, deposit and repayment period — see your estimated monthly payment instantly.</p></div></section>
    <section className="wrap narrow"><FinanceCalc priceKobo={2000000000} />
      <div className="card center"><p>Found a car you love? Our team will walk you through the finance options.</p>
      <a className="btn accent" href={PHONE_LINK}>📞 Call {PHONE_DISPLAY}</a></div></section></main>);
}

function DealersPageLegacy() {
  const [meta, setMeta] = useState(null);
  useEffect(() => { api('public/meta').then(setMeta).catch(() => {}); }, []);
  return (<main><section className="page-hero"><div className="wrap"><p className="eyebrow light">★ Car Dealers</p><h1>Best Dealers In Your City</h1><p>Delgra Autos showroom plus our verified partner dealers.</p></div></section>
    <section className="wrap"><div className="mx-dealer-grid">
      <div className="mx-dealer"><div className="mx-dealer-ava">DA</div><span className="mx-dealer-count">{meta?.stats?.cars_in_stock || 0} Listings</span>
        <h4>Delgra Autos Showroom</h4><p>📍 Port Harcourt, Rivers State<br />📞 <a href={PHONE_LINK}>{PHONE_DISPLAY}</a></p>
        <button className="btn small accent" onClick={() => go('/')}>View Our Cars →</button></div>
      {(meta?.dealers || []).map((d) => (<div className="mx-dealer" key={d.org_id}><div className="mx-dealer-ava">{(d.name || 'PA').split(' ').map((w) => w[0]).slice(0, 2).join('')}</div>
        <span className="mx-dealer-count">{d.listings} Listing{d.listings == 1 ? '' : 's'}</span><h4>{d.name}</h4><p>📍 {d.city}, {d.state}</p>
        <button className="btn small secondary" onClick={() => go('/?vendor=' + d.org_id)}>View Stock →</button></div>))}
    </div></section></main>);
}

function Home2() {
  const { list, meta } = usePub('');
  const { favs, compares } = useFavCmp();
  const stats = meta?.stats || {};
  return (<main>
    <section className="mx2-hero2">
      <img src="/cars/hero.webp" srcSet={carSrcSet('/cars/hero.webp')} sizes="100vw" alt="" />
      <div className="mx2-hero2-shade" />
      <div className="wrap mx2-hero2-inner">
        <p className="hero-eyebrow">Welcome To Delgra Autos!</p>
        <h1>We Offer The Best Way To <span>Find Your Dream Car</span></h1>
        <p>Inspected quality cars at honest prices, with verified documents and nationwide delivery — from our Port Harcourt showroom to your doorstep, anywhere in Nigeria.</p>
        <div className="hero-ctas center-btns"><button className="btn accent big" onClick={() => go('/how')}>About More →</button><button className="btn outline-light big" onClick={() => go('/cars')}>Learn More</button></div>
      </div>
    </section>
    <section className="wrap mx-find-wrap"><FindBar /></section>
    <section className="wrap"><SecHead eyebrow="Let's Find Your Perfect Car" title="Car By Body Types" />
      <div className="mx-cat-grid">{CATEGORIES.map(([label, img, patch]) => (
        <button className="mx-cat" key={label} onClick={() => go('/cars?' + new URLSearchParams(patch).toString())}><img src={img} srcSet={carSrcSet(img)} sizes="(max-width:640px) 25vw, 120px" alt="" loading="lazy" decoding="async" /><strong>{label}</strong></button>))}
      </div></section>
    <LatestCars list={list} favs={favs} compares={compares} />
    <section className="wrap mx-about">
      <div className="mx-about-img"><img src="/cars/suv-white.webp" srcSet={carSrcSet('/cars/suv-white.webp')} sizes="(max-width:900px) 100vw, 560px" alt="Delgra Autos inspected SUV" loading="lazy" decoding="async" />
        <div className="mx-about-badge"><span>🏆</span><div><strong>10+ Years Of</strong><br />Quality Service</div></div></div>
      <div><p className="eyebrow">About Us</p><h2>Port Harcourt&apos;s Trusted <span>Car Dealer Marketplace</span></h2>
        <p className="muted">Delgra Autos brings buyers, verified dealers and professional inspectors together — so you can buy a car that has been checked, graded and documented before money changes hands.</p>
        <ul className="mx2-ticks"><li>Every car inspected &amp; condition-graded before sale</li><li>Verified ownership documents on every listing</li><li>Serving Port Harcourt, Bayelsa, Akwa Ibom, Lagos &amp; Abuja</li></ul>
        <button className="btn accent" onClick={() => go('/how')}>Discover More →</button></div>
    </section>
    <CountersRow meta={meta} />
    <DealersSection meta={meta} />
    <section className="wrap"><div className="mx2-cta-band">
      <div><p className="eyebrow light">Simple &amp; Affordable</p><h2>Get Your Dream Car — It&apos;s Simple And Affordable</h2>
        <p>Browse inspected cars online, book a viewing in Port Harcourt, confirm your price and drive home. Buying from another city? We deliver nationwide.</p></div>
      <div className="mx2-cta-side"><a className="mx2-cta-phone" href={PHONE_LINK}>📞 {PHONE_DISPLAY}</a>
        <button className="btn accent big" onClick={() => go('/cars')}>Buy Your Car →</button></div>
    </div></section>
    <CitiesGrid list={list} />
    <ChooseLight />
    <BrandsRow meta={meta} />
    <TestiStrip meta={meta} />
    <BlogRow />
    <AppBand />
    <section className="wrap center" style={{ paddingBottom: '1.6rem' }}>
      <p className="eyebrow">Design Preview</p>
      <p className="muted">You are viewing Homepage Design 2. Switch to <a href="#/">Design 1</a> · <a href="#/d3">Design 3</a> · <a href="#/cars">Cars Grid</a> · <a href="#/cars-list">Cars List</a></p>
    </section>
  </main>);
}

function Home3() {
  const { list, meta } = usePub('');
  const { favs, compares } = useFavCmp();
  const stats = meta?.stats || {};
  return (<main>
    <section className="mx2-hero3">
      <div className="wrap mx2-hero3-grid">
        <div className="mx2-hero3-text">
          <p className="hero-eyebrow dark">Welcome To Delgra Autos!</p>
          <h1>Best Way To Find <span>Your Dream Car</span></h1>
          <p>Browse {stats.cars_in_stock || 'inspected'} quality cars checked by professional inspectors — verified documents, honest condition reports and delivery to your city.</p>
          <div className="hero-ctas"><button className="btn accent big" onClick={() => go('/cars')}>Browse Cars →</button><button className="btn secondary big" onClick={() => go('/sell')}>Sell Your Car</button></div>
          <div className="mx2-hero3-proof"><span>✓ Inspected Cars</span><span>✓ Verified Documents</span><span>✓ Nationwide Delivery</span></div>
        </div>
        <div className="mx2-hero3-img">
          <img src="/cars/luxury-sedan-dark.webp" srcSet={carSrcSet('/cars/luxury-sedan-dark.webp')} sizes="100vw" fetchPriority="high" alt="Luxury sedan at Delgra Autos" />
          <div className="mx2-hero3-badge"><strong>{stats.cars_in_stock || 0}+</strong><span>Quality Cars In Stock</span></div>
        </div>
      </div>
    </section>
    <section className="wrap mx-find-wrap"><FindBar /></section>
    <BrandsRow meta={meta} />
    <section className="wrap mx-about">
      <div><p className="eyebrow">About Us</p><h2>The Car Dealer Marketplace <span>Built On Trust</span></h2>
        <p className="muted">Delgra Autos connects you to inspected cars from our own showroom and verified partner dealers. Every vehicle is checked before sale and sold with coordinated support until handover.</p>
        <ul className="mx2-ticks"><li>Professional inspection on every car</li><li>Transparent condition &amp; accident history disclosure</li><li>Secure payment and full documentation support</li></ul>
        <button className="btn accent" onClick={() => go('/how')}>Discover More →</button></div>
      <div className="mx-about-img"><img src="/cars/suv-dark.webp" srcSet={carSrcSet('/cars/suv-dark.webp')} sizes="(max-width:900px) 100vw, 560px" alt="Inspected SUV at Delgra Autos" loading="lazy" decoding="async" />
        <div className="mx-about-badge"><span>🛡️</span><div><strong>Inspected &amp; Certified</strong><br />Every Single Car</div></div></div>
    </section>
    <LatestCars list={list} favs={favs} compares={compares} />
    <CountersRow meta={meta} />
    <section className="wrap"><SecHead eyebrow="Car Category" title="Car By Body Types" />
      <div className="mx-cat-grid">{CATEGORIES.map(([label, img, patch]) => (
        <button className="mx-cat" key={label} onClick={() => go('/cars?' + new URLSearchParams(patch).toString())}><img src={img} srcSet={carSrcSet(img)} sizes="(max-width:640px) 25vw, 120px" alt="" loading="lazy" decoding="async" /><strong>{label}</strong></button>))}
      </div></section>
    <DealersSection meta={meta} />
    <ChooseLight />
    <TestiStrip meta={meta} />
    <BlogRow />
    <AppBand />
    <section className="wrap center" style={{ paddingBottom: '1.6rem' }}>
      <p className="eyebrow">Design Preview</p>
      <p className="muted">You are viewing Homepage Design 3. Switch to <a href="#/">Design 1</a> · <a href="#/d2">Design 2</a> · <a href="#/cars">Cars Grid</a> · <a href="#/cars-list">Cars List</a></p>
    </section>
  </main>);
}

function InventoryPage({ init = {}, mode = 'grid', notify }) {
  const { favs, compares } = useFavCmp();
  const [meta, setMeta] = useState(null); const [allCars, setAllCars] = useState([]);
  const [list, setList] = useState([]); const [showAll, setShowAll] = useState(false);
  const [f, setF] = useState({
    q: init.q || '', usage_category: '', make: init.make || '', model: init.model || '', body_type: init.body_type || init.body || '',
    fuel: init.fuel || '', transmission: '', sort: '', year_from: init.year_from || '', max_mileage: init.max_mileage || '',
    max_naira: init.max_kobo ? Math.round(init.max_kobo / 100) : '', city: init.city || '', premium: init.premium || '', vendor_org_id: init.vendor_org_id || '',
  });
  useEffect(() => { api('public/meta').then(setMeta).catch(() => {}); api('public/vehicles?limit=60').then((d) => setAllCars(d.vehicles || [])).catch(() => {}); }, []);
  const load = useCallback(async () => {
    const qs = new URLSearchParams();
    if (f.q) qs.set('q', f.q); if (f.make) qs.set('make', f.make); if (f.model) qs.set('model', f.model);
    if (f.body_type) qs.set('body_type', f.body_type); if (f.fuel) qs.set('fuel', f.fuel); if (f.transmission) qs.set('transmission', f.transmission);
    if (f.usage_category) qs.set('usage_category', f.usage_category); if (f.sort) qs.set('sort', f.sort);
    if (f.year_from) qs.set('year_from', f.year_from); if (f.max_mileage) qs.set('max_mileage', f.max_mileage);
    if (f.max_naira) qs.set('max_kobo', Math.round(+f.max_naira * 100)); if (f.city) qs.set('city', f.city);
    if (f.vendor_org_id) qs.set('vendor_org_id', f.vendor_org_id);
    const d = await api('public/vehicles?' + qs.toString() + '&limit=60');
    let vehicles = d.vehicles || [];
    if (f.premium) vehicles = vehicles.filter((v) => ['Lexus', 'Mercedes-Benz'].includes(v.make));
    setList(vehicles); setShowAll(false);
  }, [f]);
  useEffect(() => { load().catch((e) => notify && notify(e.message, 'err')); }, [load]);
  const models = (meta?.models_by_make || {})[f.make] || [];
  const bodyCounts = {}; allCars.forEach((v) => { bodyCounts[v.body_type] = (bodyCounts[v.body_type] || 0) + 1; });
  const cities = [...new Set(allCars.map((v) => v.city).filter(Boolean))];
  const set = (patch) => setF((x) => ({ ...x, ...patch }));
  const clearAll = () => setF({ q: '', usage_category: '', make: '', model: '', body_type: '', fuel: '', transmission: '', sort: '', year_from: '', max_mileage: '', max_naira: '', city: '', premium: '', vendor_org_id: '' });
  const preserved = () => { const qs = new URLSearchParams(); Object.entries(f).forEach(([k, v]) => { if (v && k !== 'sort') qs.set(k === 'max_naira' ? 'max_kobo' : k, k === 'max_naira' && v ? Math.round(+v * 100) : v); }); return qs.toString(); };
  const shown = showAll ? list : list.slice(0, 9);
  const chips = [['q', f.q && `“${f.q}”`], ['usage_category', f.usage_category], ['make', f.make], ['model', f.model], ['body_type', f.body_type], ['fuel', f.fuel], ['transmission', f.transmission], ['year_from', f.year_from && `${f.year_from}+`], ['max_mileage', f.max_mileage && `≤ ${(+f.max_mileage).toLocaleString()} km`], ['max_naira', f.max_naira && `≤ ₦${(+f.max_naira).toLocaleString()}`], ['city', f.city], ['premium', f.premium && 'Luxury']].filter(([, v]) => v);
  return (<main>
    <PageBanner title={mode === 'list' ? 'Car List' : 'Car Grid'} crumb="Inventory" />
    <section className="wrap mx2-inv-layout">
      <aside className="mx2-side">
        <div className="mx2-side-card"><h4>🔍 Search Cars</h4>
          <input placeholder="Keyword — make, model…" value={f.q} onChange={(e) => set({ q: e.target.value })} />
          <label>Condition<select value={f.usage_category} onChange={(e) => set({ usage_category: e.target.value })}><option value="">All Cars</option><option value="Nigeria-used">Nigeria Used</option><option value="Foreign-used">Foreign Used</option></select></label>
          <label>Brand<select value={f.make} onChange={(e) => set({ make: e.target.value, model: '' })}><option value="">All Brands</option>{Object.keys(meta?.models_by_make || {}).map((m) => <option key={m}>{m}</option>)}</select></label>
          <label>Model<select value={f.model} onChange={(e) => set({ model: e.target.value })} disabled={!f.make}><option value="">All Models</option>{models.map((m) => <option key={m}>{m}</option>)}</select></label>
          <label>City<select value={f.city} onChange={(e) => set({ city: e.target.value })}><option value="">All Cities</option>{cities.map((c) => <option key={c}>{c}</option>)}</select></label>
        </div>
        <div className="mx2-side-card"><h4>Body Types</h4>
          <button className={'mx2-side-link' + (!f.body_type ? ' on' : '')} onClick={() => set({ body_type: '' })}>All Body Types <span>{allCars.length}</span></button>
          {Object.entries(bodyCounts).sort((a, b) => a[0].localeCompare(b[0])).map(([b, n]) => (
            <button key={b} className={'mx2-side-link' + (f.body_type === b ? ' on' : '')} onClick={() => set({ body_type: b })}>{b} <span>{n}</span></button>))}
        </div>
        <div className="mx2-side-card"><h4>More Filters</h4>
          <label>Fuel<select value={f.fuel} onChange={(e) => set({ fuel: e.target.value })}><option value="">All Fuels</option><option>Petrol</option><option>Diesel</option><option>Hybrid</option><option>Electric</option></select></label>
          <label>Transmission<select value={f.transmission} onChange={(e) => set({ transmission: e.target.value })}><option value="">All</option><option>Auto</option><option>Manual</option></select></label>
          <label>Year From<select value={f.year_from} onChange={(e) => set({ year_from: e.target.value })}><option value="">Any Year</option>{[2024, 2023, 2022, 2021, 2020, 2019, 2018, 2016, 2014].map((y) => <option key={y} value={y}>{y} &amp; Above</option>)}</select></label>
          <label>Max Mileage (km)<input type="number" placeholder="e.g. 150000" value={f.max_mileage} onChange={(e) => set({ max_mileage: e.target.value })} /></label>
          <label>Max Price (₦)<input type="number" placeholder="e.g. 20000000" value={f.max_naira} onChange={(e) => set({ max_naira: e.target.value })} /></label>
          <div className="row wrap"><button type="button" className={'btn tiny ' + (f.premium ? 'accent' : 'secondary')} onClick={() => set({ premium: f.premium ? '' : '1' })}>👑 Luxury Only</button></div>
          <button className="btn small secondary block" onClick={clearAll}>Clear All Filters</button>
        </div>
        <div className="mx2-side-card mx2-help-card"><h4>Need Help Finding A Car?</h4><p>Call or WhatsApp our sales team — we will shortlist inspected cars within your budget.</p>
          <a className="btn accent block" href={PHONE_LINK}>📞 {PHONE_DISPLAY}</a></div>
      </aside>
      <div className="mx2-inv-main">
        <div className="mx2-resultsbar">
          <span>Showing <strong>1–{shown.length}</strong> of <strong>{list.length}</strong> Results</span>
          <div className="row"><label className="mx2-sort">Sort By<select value={f.sort} onChange={(e) => set({ sort: e.target.value })}><option value="">Default</option><option value="price_asc">Low Price</option><option value="price_desc">High Price</option><option value="year_desc">Latest Year</option><option value="mileage_asc">Lowest Mileage</option></select></label>
            <span className="view-toggle"><button aria-label="Grid view" className={mode === 'grid' ? 'on' : ''} onClick={() => go('/cars?' + preserved())}>▦</button><button aria-label="List view" className={mode === 'list' ? 'on' : ''} onClick={() => go('/cars-list?' + preserved())}>☰</button></span></div>
        </div>
        {chips.length > 0 && <div className="row wrap mx2-chips">{chips.map(([k, v]) => <button key={k} className="mx2-chip" onClick={() => set({ [k]: '' })}>{v} ✕</button>)}<button className="linklike" onClick={clearAll}>Clear all</button></div>}
        {list.length === 0 ? <div className="card empty">No cars match those filters yet. <button className="linklike" onClick={clearAll}>Clear filters</button> or <a href={WA_LINK} target="_blank" rel="noreferrer">WhatsApp us</a> — we can source your exact car.</div>
          : mode === 'grid' ? <div className="car-grid">{shown.map((v) => <VehicleCard key={v.id} v={v} favs={favs} compares={compares} />)}</div>
          : <div className="mx-rows">{shown.map((v) => <VehicleRow key={v.id} v={v} favs={favs} compares={compares} />)}</div>}
        {!showAll && list.length > 9 && <div className="center" style={{ marginTop: '1.2rem' }}><button className="btn accent" onClick={() => setShowAll(true)}>Load More Cars →</button></div>}
      </div>
    </section>
  </main>);
}

function DealerSingle({ orgId, notify }) {
  const [meta, setMeta] = useState(null); const [cars, setCars] = useState([]);
  const { favs, compares } = useFavCmp();
  useEffect(() => {
    api('public/meta').then(setMeta).catch(() => {});
    api('public/vehicles?vendor_org_id=' + encodeURIComponent(orgId) + '&limit=60').then((d) => setCars(d.vehicles || [])).catch((e) => notify && notify(e.message, 'err'));
  }, [orgId]);
  const [agg, setAgg] = useState(null);
  useEffect(() => { api('public/dealers/' + encodeURIComponent(orgId)).then(setAgg).catch(() => {}); }, [orgId]);
  const dealer = (meta?.dealers || []).find((d) => d.org_id === orgId);
  const name = dealer?.name || 'Delgra Partner Dealer';
  const initials = name.split(' ').map((w) => w[0]).slice(0, 2).join('');
  return (<main>
    <section className="mx2-dealer-banner"><img src="/cars/hero.webp" srcSet={carSrcSet('/cars/hero.webp')} sizes="100vw" alt="" /><div className="mx2-banner-shade" /></section>
    <section className="wrap mx2-dealer-layout">
      <div className="mx2-dealer-main">
        {agg && <div className="card"><p className="small" style={{ margin: 0 }}>★ <strong>{agg.avg_rating ? Number(agg.avg_rating).toFixed(1) : '—'}</strong> · {agg.reviews} verified buyer review{agg.reviews === 1 ? '' : 's'} · {agg.listings} published listing{agg.listings === 1 ? '' : 's'} on Delgra</p></div>}
        <div className="mx2-dealer-head">
          <div className="mx2-dealer-logo">{initials}</div>
          <div><h1>{name}</h1><p className="muted">📍 {dealer?.city || 'Port Harcourt'}, {dealer?.state || 'Rivers State'} · <strong>{dealer ? dealer.listings : cars.length} Cars Listed</strong> · ✓ Verified Partner</p></div>
        </div>
        <div className="mx2-resultsbar"><span>Showing <strong>1–{cars.length}</strong> of <strong>{cars.length}</strong> Results</span>
          <a className="btn small secondary" href="#/dealers">← All Dealers</a></div>
        {cars.length === 0 ? <div className="card empty">This dealer has no cars in stock right now — check back soon or browse all cars.</div>
          : <div className="car-grid">{cars.map((v) => <VehicleCard key={v.id} v={v} favs={favs} compares={compares} />)}</div>}
      </div>
      <aside className="mx2-side">
        <div className="mx2-side-card mx2-contact-card">
          <div className="mx2-contact-ava">{initials}</div>
          <h4>Delgra Advisor</h4><p className="muted small">Customer Advisor — bookings &amp; enquiries</p>
          <h5>Contact Details</h5>
          <p>📞 <a href={PHONE_LINK}>{PHONE_DISPLAY}</a><br />📍 {dealer?.city || 'Port Harcourt'}, {dealer?.state || 'Rivers State'}<br />🕗 Mon–Sat: 8:00am – 7:00pm</p>
          <a className="btn whatsapp block" href={WA_LINK} target="_blank" rel="noreferrer">💬 Chat on WhatsApp</a>
          <a className="btn accent block" href="#/contact">Send A Message →</a>
        </div>
      </aside>
    </section>
  </main>);
}

function DealersPage() {
  const [meta, setMeta] = useState(null); const [sort, setSort] = useState('default');
  useEffect(() => { api('public/meta').then(setMeta).catch(() => {}); }, []);
  const dealers = [...(meta?.dealers || [])];
  if (sort === 'listings_desc') dealers.sort((a, b) => b.listings - a.listings);
  if (sort === 'listings_asc') dealers.sort((a, b) => a.listings - b.listings);
  if (sort === 'name') dealers.sort((a, b) => a.name.localeCompare(b.name));
  const total = dealers.length + 1;
  return (<main>
    <PageBanner title="Car Dealers" crumb="Dealer" />
    <section className="wrap">
      <div className="mx2-resultsbar"><span>Showing <strong>1–{total}</strong> of <strong>{total}</strong> Results</span>
        <label className="mx2-sort">Sort By<select value={sort} onChange={(e) => setSort(e.target.value)}><option value="default">Default</option><option value="listings_desc">Most Listings</option><option value="listings_asc">Fewest Listings</option><option value="name">Name A–Z</option></select></label></div>
      <div className="mx-dealer-grid">
        <div className="mx-dealer mx2-dealer-card"><div className="mx-dealer-ava">DA</div><span className="mx-dealer-count">{meta?.stats?.cars_in_stock || 0} Listings</span>
          <h4>Delgra Autos Showroom</h4>
          <p>📍 Port Harcourt, Rivers State<br />📞 <a href={PHONE_LINK}>{PHONE_DISPLAY}</a></p>
          <div className="row center"><button className="btn small accent" onClick={() => go('/cars')}>View Cars →</button><a className="icon-call" href={PHONE_LINK} aria-label="Call Delgra Autos">📞</a></div></div>
        {dealers.map((d) => (<div className="mx-dealer mx2-dealer-card" key={d.org_id}><div className="mx-dealer-ava">{d.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</div>
          <span className="mx-dealer-count">{d.listings} Listing{d.listings == 1 ? '' : 's'}</span>
          <h4><a href={'#/dealer/' + d.org_id} className="mx2-dealer-name">{d.name}</a></h4>
          <p>📍 {d.city}, {d.state}<br />📞 <a href={PHONE_LINK}>{PHONE_DISPLAY}</a></p>
          <div className="row center"><button className="btn small secondary" onClick={() => go('/dealer/' + d.org_id)}>View Dealer →</button><a className="icon-call" href={PHONE_LINK} aria-label="Call dealer">📞</a></div></div>))}
      </div>
    </section>
  </main>);
}

function ServicesPage() {
  return (<main>
    <PageBanner title="Our Services" crumb="Services" />
    <section className="wrap"><SecHead eyebrow="Services" title="What We Offer" />
      <div className="car-grid">{SERVICES2.map((s) => (
        <article className="mx2-svc-card" key={s.slug}>
          <img src={s.img} srcSet={carSrcSet(s.img)} sizes="(max-width:640px) 100vw, 420px" alt="" loading="lazy" decoding="async" onClick={() => go('/service/' + s.slug)} />
          <div className="mx-blog-body"><span className="mx2-svc-icon">{s.icon}</span>
            <h4>{s.title}</h4><p className="muted small">{s.short}</p>
            <button className="btn tiny accent" onClick={() => go('/service/' + s.slug)}>Read More →</button></div>
        </article>))}
      </div></section>
  </main>);
}

function ServiceSingle({ slug }) {
  const svc = SERVICES2.find((s) => s.slug === slug) || SERVICES2[0];
  return (<main>
    <PageBanner title={svc.title} crumb="Service Details" />
    <section className="wrap mx2-svc-layout">
      <article className="mx2-svc-article">
        <img className="mx2-svc-hero" src={svc.img} srcSet={carSrcSet(svc.img)} sizes="(max-width:768px) 100vw, 920px" fetchPriority="high" alt={svc.title} />
        <h2>{svc.icon} {svc.title}</h2>
        {svc.body.map((p, i) => <p key={i} className="muted">{p}</p>)}
        <div className="mx2-svc-imgrow"><img src="/cars/sedan-silver.webp" srcSet={carSrcSet('/cars/sedan-silver.webp')} sizes="(max-width:768px) 100vw, 480px" alt="" loading="lazy" decoding="async" /><img src="/cars/suv-dark.webp" srcSet={carSrcSet('/cars/suv-dark.webp')} sizes="(max-width:768px) 100vw, 480px" alt="" loading="lazy" decoding="async" /></div>
        <h3>Our Work Process</h3>
        <div className="mx2-process">{svc.process.map(([t, b], i) => (
          <div className="mx2-process-step" key={t}><span>0{i + 1}</span><h4>{t}</h4><p>{b}</p></div>))}
        </div>
        <h3>Service Features</h3>
        <ul className="mx2-ticks">{svc.points.map((p) => <li key={p}>{p}</li>)}</ul>
        <div className="row wrap"><a className="btn accent" href={PHONE_LINK}>📞 Talk To Us — {PHONE_DISPLAY}</a><a className="btn whatsapp" href={WA_LINK} target="_blank" rel="noreferrer">💬 WhatsApp</a></div>
      </article>
      <aside className="mx2-side">
        <div className="mx2-side-card"><h4>All Services</h4>
          {SERVICES2.map((s) => <button key={s.slug} className={'mx2-side-link' + (s.slug === svc.slug ? ' on' : '')} onClick={() => go('/service/' + s.slug)}>{s.icon} {s.title}</button>)}
        </div>
        <div className="mx2-side-card mx2-help-card"><h4>Need Help?</h4><p>Questions about this service? Our Port Harcourt team replies fast.</p>
          <a className="btn accent block" href={PHONE_LINK}>📞 {PHONE_DISPLAY}</a>
          <a className="btn whatsapp block" href={WA_LINK} target="_blank" rel="noreferrer">💬 WhatsApp Us</a></div>
      </aside>
    </section>
  </main>);
}

function FaqPage() {
  const [open, setOpen] = useState(0);
  return (<main>
    <PageBanner title="Frequently Asked Questions" crumb="Faq" />
    <section className="wrap mx2-faq-layout">
      <div className="mx2-faq-side">
        <img src="/cars/suv-dark.webp" alt="Delgra Autos customer car" loading="lazy" />
        <div className="mx2-side-card mx2-help-card"><h4>Still Have Questions?</h4><p>Call or WhatsApp our Port Harcourt sales team — Mon–Sat, 8am–7pm.</p>
          <a className="btn accent block" href={PHONE_LINK}>📞 {PHONE_DISPLAY}</a></div>
      </div>
      <div>
        <p className="eyebrow">Faq&apos;s</p><h2>General Frequently Asked Questions</h2>
        <p className="muted">Everything buyers and sellers usually ask before dealing with Delgra Autos. Your question is not here? Call {PHONE_DISPLAY}.</p>
        {FAQS.map(([q, a], i) => (
          <div className={'mx2-faq-item' + (open === i ? ' open' : '')} key={q}>
            <button className="mx2-faq-q" onClick={() => setOpen(open === i ? -1 : i)}>{q}<span>{open === i ? '−' : '+'}</span></button>
            {open === i && <p className="mx2-faq-a">{a}</p>}
          </div>))}
      </div>
    </section>
  </main>);
}

function TeamPage() {
  const team = [
    ['CO', 'Founder & CEO', 'Vision, partnerships and customer trust. Oversees every major deal so standards never slip.'],
    ['HS', 'Head of Sales', 'Showroom advisory, fair pricing guidance and viewing bookings. Your first call when buying.'],
    ['LI', 'Lead Inspector', 'Certified inspections and honest condition grading — the reason our cars sell with confidence.'],
    ['ST', 'Service Technician', 'Servicing, detailing and delivery preparation, so every car leaves the lot road-ready.'],
  ];
  return (<main>
    <PageBanner title="Our Team" crumb="Our Team" />
    <section className="wrap"><SecHead eyebrow="Team" title="Meet With Our Team" />
      <div className="mx2-team-grid">{team.map(([ini, role, bio]) => (
        <article className="mx2-team-card" key={role}>
          <div className="mx2-team-ava">{ini}</div><h4>{role}</h4><p className="muted small">{bio}</p>
          <div className="row center"><a className="icon-call" href={PHONE_LINK} aria-label="Call Delgra Autos">📞</a><a className="icon-call" href={WA_LINK} target="_blank" rel="noreferrer" aria-label="WhatsApp Delgra Autos">💬</a></div>
        </article>))}
      </div>
      <div className="mx2-side-card mx2-help-card center" style={{ maxWidth: 640, margin: '1.4rem auto' }}>
        <h4>Talk To The Team</h4><p>Buying, selling or sourcing a car? One call covers it all.</p>
        <a className="btn accent" href={PHONE_LINK}>📞 {PHONE_DISPLAY}</a></div>
    </section>
  </main>);
}

function PricingPage() {
  const plans = [
    { name: 'Launch Plan', price: '₦0', dur: 'First listing free', cta: 'Start Selling →', to: '/sell', feats: ['1 active car listing', 'Search all marketplace listings', 'Full listing info page', 'Save favourite cars', 'Showroom support (Mon–Sat)'] },
    { name: 'Standard Plan', price: '₦25,000', dur: 'Duration: 15 Days', cta: 'Choose Plan', to: '/register', feats: ['Up to 3 active listings', 'Search all marketplace listings', 'Full listing info & enquiry alerts', 'Create favourite lists', 'Priority enquiry handling'] },
    { name: 'Featured Plan', price: '₦45,000', dur: 'Duration: 1 Month', popular: true, cta: 'Choose Plan', to: '/register', feats: ['Up to 10 active listings', 'Featured on homepage & categories', 'Full listing info & enquiry alerts', 'Create favourite lists', 'Professional photo guidance'] },
    { name: 'Premium Dealer', price: '₦120,000', dur: 'Duration: 2 Months', cta: 'Choose Plan', to: '/register', feats: ['Unlimited active listings', 'Your own dealer page', 'Team accounts for staff', 'Featured placement priority', 'Dedicated account support'] },
  ];
  return (<main>
    <PageBanner title="Pricing Plan" crumb="Pricing Plan" />
    <section className="wrap"><SecHead eyebrow="Pricing" title="Our Pricing Plan" />
      <div className="mx2-plan-grid">{plans.map((p) => (
        <article className={'mx2-plan' + (p.popular ? ' popular' : '')} key={p.name}>
          {p.popular && <span className="mx2-plan-badge">Most Popular</span>}
          <h4>{p.name}</h4><p className="muted small">Duration: {p.dur.replace('Duration: ', '')}</p>
          <div className="mx2-plan-price">{p.price}</div>
          <ul className="mx2-plan-feats">{p.feats.map((f) => <li key={f}>✓ {f}</li>)}</ul>
          <button className={'btn block ' + (p.popular ? 'accent' : 'secondary')} onClick={() => go(p.to)}>{p.cta}</button>
        </article>))}
      </div>
      <p className="center muted">Plans are for dealers &amp; vehicle owners listing cars for sale. <strong>Car buyers always browse, enquire and buy completely free.</strong></p>
    </section>
  </main>);
}

function ShopPage() {
  const [cat, setCat] = useState('All'); const [sort, setSort] = useState('default');
  const cats = ['All', ...new Set(PARTS.map((p) => p.cat))];
  let items = PARTS.filter((p) => cat === 'All' || p.cat === cat);
  if (sort === 'price_asc') items = [...items].sort((a, b) => a.price - b.price);
  if (sort === 'price_desc') items = [...items].sort((a, b) => b.price - a.price);
  if (sort === 'name') items = [...items].sort((a, b) => a.name.localeCompare(b.name));
  return (<main>
    <PageBanner title="Our Shop" crumb="Shop" />
    <section className="wrap">
      <div className="mx2-resultsbar"><span>Showing <strong>1–{items.length}</strong> of <strong>{items.length}</strong> Results</span>
        <label className="mx2-sort">Sort By<select value={sort} onChange={(e) => setSort(e.target.value)}><option value="default">Default</option><option value="price_asc">Low Price</option><option value="price_desc">High Price</option><option value="name">Name A–Z</option></select></label></div>
      <div className="row wrap mx2-chips">{cats.map((c) => <button key={c} className={'mx2-chip-btn' + (cat === c ? ' on' : '')} onClick={() => setCat(c)}>{c}</button>)}</div>
      <div className="car-grid">{items.map((p) => (
        <article className="mx2-shop-card" key={p.id}>
          <div className="mx-car-imgwrap"><img src={p.img} alt={p.name} loading="lazy" />
            {p.was && <span className="mx-status">Sale</span>}<span className="mx-seller-badge">{p.cat}</span></div>
          <div className="mx-car-body"><h4>{p.name}</h4><div className="stars">★★★★★ <span>Delgra service partners</span></div>
            <div className="mx2-shop-price">{p.was && <s>{naira(p.was * 100)}</s>} <strong>{naira(p.price * 100)}</strong></div>
            <div className="row"><a className="btn small whatsapp flex1" target="_blank" rel="noreferrer" href={WA_LINK + '?text=' + encodeURIComponent(`Hello Delgra Autos, I want to order: ${p.name} (${naira(p.price * 100)}). Is it available?`)}>🛒 Order on WhatsApp</a><a className="icon-call" href={PHONE_LINK} aria-label="Call to order">📞</a></div>
          </div>
        </article>))}
      </div>
      <p className="center muted small">Parts are supplied &amp; fitted through Delgra service partners in Port Harcourt. Payment confirmed before fitting — always.</p>
    </section>
  </main>);
}

function LegalShell({ title, children }) {
  return (<main><PageBanner title={title} crumb={title} />
    <article className="wrap mx3-legal">{children}
      <p className="muted small" style={{ marginTop: '2rem' }}>Delgra Autos · Port Harcourt, Rivers State · 📞 <a href={PHONE_LINK}>{PHONE_DISPLAY}</a> · Mon–Sat 8:00am–7:00pm</p>
    </article></main>);
}

function TermsPage() {
  return (<LegalShell title="Terms of Service">
    <h2>1. About Delgra Autos</h2><p>Delgra Autos operates an inspection-first vehicle marketplace in Port Harcourt, Nigeria. We list company-owned stock and verified partner-dealer stock, arrange independent inspections, coordinate viewings, secure payment through bank/payment-provider channels, and support delivery and handover. Delgra Autos is an intermediary and coordinator: purchase funds move through the validated bank/provider route named at checkout — this platform never holds buyer funds in an in-app wallet.</p>
    <h2>2. Accounts &amp; verification</h2><p>You must provide accurate information when registering. Buyers progress through verification levels: Level 1 by email/phone code, Level 2 by identity-document or NIN verification. Accounts used fraudulently, or to misrepresent a vehicle, may be suspended.</p>
    <h2>3. Listings, inspections &amp; accuracy</h2><p>Every vehicle offered on this platform is physically inspected before publication where it is partner or showroom stock. Listings disclose known accident history, repainting, faults and service history as recorded at inspection. Inspection findings describe the vehicle at the time of inspection and are not a guarantee against future mechanical failure. Mileage is recorded from the odometer and vehicle documents.</p>
    <h2>4. Prices, offers &amp; payments</h2><p>Advertised prices are in Nigerian Naira (NGN). An offer becomes binding only when both parties accept commercial terms and they are locked in the system. Payment instructions are issued only through Delgra-coordinated bank/provider channels — never pay a stranger's personal account for a vehicle arranged through us. Seller settlement occurs after provider confirmation and reconciliation.</p>
    <h2>5. Delivery &amp; handover</h2><p>Vehicles can be collected at our Port Harcourt showroom or transported to your city by insured carrier against a signed delivery note. Ownership documents are transferred at handover. Please inspect the vehicle on delivery and report discrepancies within 24 hours.</p>
    <h2>6. Prohibited conduct</h2><p>You may not: list stolen, encumbered or misdescribed vehicles; falsify documents, identities or inspection evidence; contact parties to transact off-platform in order to evade agreed fees on platform-introduced deals; or misuse another user's personal data.</p>
    <h2>7. Liability</h2><p>To the extent permitted by Nigerian law, Delgra Autos is not liable for indirect losses arising from vehicle defects beyond those recorded in the inspection report, or for delays caused by carriers, banks or government registries. Nothing in these terms limits liability that cannot be limited by law.</p>
    <h2>8. Changes &amp; governing law</h2><p>We may update these terms; material changes will be posted on this page with a new date. These terms are governed by the laws of the Federal Republic of Nigeria. Questions: call {PHONE_DISPLAY}.</p>
  </LegalShell>);
}

function PrivacyPage() {
  return (<LegalShell title="Privacy Policy">
    <h2>How we handle your personal data (Nigeria Data Protection Act 2023)</h2>
    <p>Delgra Autos (Port Harcourt, Rivers State) is the data controller for personal data processed through this marketplace. You can reach our privacy contact by phone or WhatsApp on {PHONE_DISPLAY}, Mon–Sat 8:00am–7:00pm.</p>
    <h2>What we collect</h2><p>Account data (name, email, phone, password — stored hashed); verification data (email/phone codes; NIN is processed and stored only as a cryptographic hash plus last four digits); enquiry and deal records; vehicle documents uploaded by sellers; inspection evidence; payment references (never card numbers — payments are processed by the payment provider); and basic device/usage data needed to run and secure the service.</p>
    <h2>Why we process it</h2><p>To operate accounts and verification, match buyers with inspected cars, coordinate viewings, payments, delivery and settlement, prevent fraud and stolen-vehicle listings, comply with legal obligations, and improve the service. We process data on the basis of contract performance, legitimate interests (fraud prevention, security) and legal obligation.</p>
    <h2>Who we share it with</h2><p>Only as needed: the selling dealer and assigned inspector for a transaction you enter; the payment provider/bank for your payment; delivery carriers for your vehicle; and regulators or law enforcement where legally required. We do not sell personal data.</p>
    <h2>Retention &amp; security</h2><p>Transaction records are retained as required for tax, accounting and dispute resolution. Passwords are hashed (scrypt), sessions are HttpOnly cookies, private documents are access-controlled and audit-logged, and staff authenticator secrets are encrypted at rest. No system is perfectly secure, but we apply layered controls appropriate to the risk.</p>
    <h2>Your rights</h2><p>Under the NDPA you may request access to, correction of, or deletion of your personal data (subject to legal retention duties), and object to certain processing. Contact us on {PHONE_DISPLAY} and we will respond within the statutory period.</p>
    <h2>Cookies</h2><p>We use only essential cookies (sign-in session) and local storage for preferences such as favourites, comparisons and this consent choice. We run no advertising trackers.</p>
  </LegalShell>);
}

function RefundPage() {
  return (<LegalShell title="Refund Policy">
    <h2>Our refund promise</h2><p>Because every Delgra car is inspected before sale and funds move only through confirmed bank/payment-provider channels, refunds are straightforward — money flows back through the same channel it arrived by.</p>
    <h2>Before handover</h2><p>If a purchase is cancelled before vehicle handover (for example the vehicle becomes unavailable, documents cannot be verified, or a locked deal is mutually cancelled), any amount held by the provider/bank for that purchase is refunded to the original payment method. Provider processing timelines (typically 3–10 business days depending on the bank) apply.</p>
    <h2>Reservation/inspection fees</h2><p>Fees paid for sourcing or pre-purchase inspection services are refundable where the service was not performed. Where an inspection was completed, the report is yours to keep and that service fee is earned.</p>
    <h2>After handover</h2><p>Vehicles are sold with their inspection condition disclosed upfront. If the delivered vehicle materially differs from its inspection record (identity, documents or undisclosed major accident damage), contact us within 24 hours of delivery at {PHONE_DISPLAY} — we will investigate and, where the claim is valid, agree rescission and a full refund against return of the vehicle and documents.</p>
    <h2>How to request a refund</h2><p>Call or WhatsApp {PHONE_DISPLAY} with your deal reference. Finance verifies the payment reference, processes the reversal through the original provider/bank, and confirms completion to you. Partial refunds (e.g. agreed price adjustments) are recorded against the same reference.</p>
  </LegalShell>);
}

export { SERVICES2, FAQS, PARTS, AboutPage, ServicesPageLegacy, ContactPage, BlogPage, ArticlePage, CalculatorPage, DealersPageLegacy, Home2, Home3, InventoryPage, DealerSingle, DealersPage, ServicesPage, ServiceSingle, FaqPage, TeamPage, PricingPage, ShopPage, LegalShell, TermsPage, PrivacyPage, RefundPage };

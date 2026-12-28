import AppBoot from '../components/AppBoot.jsx';

export default function NotFound() {
  return (
    <AppBoot>
      <main className="wrap">
        <h1>Page Not Found</h1>
        <p>The page you are looking for doesn&apos;t exist or has moved.</p>
        <p><a href="/">Go to the homepage</a> · <a href="/cars">Browse cars</a></p>
      </main>
    </AppBoot>
  );
}

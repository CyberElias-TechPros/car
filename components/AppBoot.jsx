'use client';
// Boots the full client app after mount. Server-rendered static SEO content
// (passed as children from server components) shows first for crawlers/no-JS,
// then the interactive storefront takes over (with an error boundary).
import { Component, useEffect, useState } from 'react';
import Storefront from './Storefront.jsx';

class ErrorBoundary extends Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  render() {
    if (this.state.err) return (<main className="wrap"><div className="card"><h1>Something went wrong</h1><p>Please reload the page. If it keeps happening, call us on +234 905 862 8386.</p><button className="btn" onClick={() => location.reload()}>Reload</button></div></main>);
    return this.props.children;
  }
}

export default function AppBoot({ children }) {
  const [booted, setBooted] = useState(false);
  useEffect(() => {
    setBooted(true);
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);
  return booted ? <ErrorBoundary><Storefront /></ErrorBoundary> : <>{children}</>;
}

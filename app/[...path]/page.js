import AppBoot from '../../components/AppBoot.jsx';

// Every other route (about, services, blog, sell, calculator, FAQ, team,
// pricing, shop, legal, and the buyer/vendor/inspector/admin portals) is
// served by the full client storefront, which reads the clean path or the
// legacy #/hash route and renders the matching view.
export default function CatchAllPage() {
  return <AppBoot />;
}

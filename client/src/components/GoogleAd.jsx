// One responsive Google ad unit, labelled "Advertisement". Renders nothing unless the learner
// is an adult who agreed to ads and an ad unit is configured.
import { useEffect, useRef } from 'react';
import { useAdsState, loadAdSense } from '../lib/ads.js';

export default function GoogleAd({ className = '' }) {
  const ads = useAdsState();
  const ref = useRef(null);
  const pushed = useRef(false);
  useEffect(() => {
    if (!ads?.on || !ads.client || !ads.slot || pushed.current || !ref.current) return;
    loadAdSense(ads.client);
    pushed.current = true;
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch { /* ad blockers */ }
  }, [ads]);
  if (!ads?.on || !ads.client || !ads.slot) return null;
  return (
    <aside className={`google-ad ${className}`} aria-label="Advertisement">
      <span className="sponsor-label">Advertisement</span>
      <ins ref={ref} className="adsbygoogle" style={{ display: 'block' }} data-ad-client={ads.client} data-ad-slot={ads.slot} data-ad-format="auto" data-full-width-responsive="true" />
    </aside>
  );
}

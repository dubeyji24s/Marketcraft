// Google AdSense, only for grown-up accounts whose owner confirmed they are 18+ and agreed.
// Ads are always non-personalised. Rewarding views or clicks of Google ads is never done
// (it breaks AdSense rules), so these ads have no XP button.
import { useEffect, useState } from 'react';
import { api } from './api.js';

let cache = null; // one request per page load, shared by every slot
const listeners = new Set();
export function loadAdsState(force = false) {
  if (force || !cache) cache = api.get('/auth/ads').catch(() => ({ available: false, on: false }));
  cache.then((s) => listeners.forEach((fn) => fn(s)));
  return cache;
}
export function useAdsState() {
  const [state, setState] = useState(null);
  useEffect(() => {
    if (__PREVIEW__) return undefined; // the preview never loads real ads
    listeners.add(setState);
    loadAdsState().then(setState);
    return () => listeners.delete(setState);
  }, []);
  return state;
}

let scriptFor = null;
export function loadAdSense(client) {
  if (scriptFor === client) return;
  scriptFor = client;
  window.adsbygoogle = window.adsbygoogle || [];
  window.adsbygoogle.requestNonPersonalizedAds = 1;
  const s = document.createElement('script');
  s.async = true;
  s.crossOrigin = 'anonymous';
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
  document.head.appendChild(s);
}

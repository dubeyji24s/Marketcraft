// Settings card: turn Google ads on or off (grown-up accounts, only when ads are enabled on the site).
import { useState } from 'react';
import { useAuth } from '../store/auth.js';
import { useUI } from '../store/ui.js';
import { useAdsState } from '../lib/ads.js';
import { saveAdsChoice } from './AdsConsent.jsx';

export default function AdsSettings() {
  const role = useAuth((s) => s.user?.role);
  const ads = useAdsState();
  const [adult, setAdult] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!['adult', 'professional'].includes(role) || !ads?.available) return null;
  async function set(consent) {
    setBusy(true);
    try {
      await saveAdsChoice(consent, consent && adult);
      useUI.getState().toast(consent ? 'Thanks! Ads help keep Marketcraft free.' : 'Ads are off.', 'success');
    } catch (e) {
      useUI.getState().toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="card stack" style={{ '--gap': '10px' }}>
      <h2 style={{ margin: 0 }}>Ads</h2>
      <p className="muted small" style={{ margin: 0 }}>Non-personalised Google ads on grown-up pages help keep Marketcraft free. Ads are {ads.on ? <b>on</b> : <b>off</b>}.</p>
      {ads.on ? (
        <button type="button" className="btn" disabled={busy} onClick={() => set(false)}>Turn ads off</button>
      ) : (
        <div className="row">
          <label className="checkbox"><input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} /> <span>I am 18 or older.</span></label>
          <button type="button" className="btn btn-primary" disabled={!adult || busy} onClick={() => set(true)}>Allow ads</button>
        </div>
      )}
    </section>
  );
}

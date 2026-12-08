// Asked once, only on grown-up accounts and only when Google ads are switched on for the site.
// Saying no is always fine; the choice can be changed in Settings.
import { useState } from 'react';
import { api } from '../lib/api.js';
import { useAuth } from '../store/auth.js';
import { useUI } from '../store/ui.js';
import { useAdsState, loadAdsState } from '../lib/ads.js';
import { IconTile } from './Icon.jsx';

export async function saveAdsChoice(consent, adult18) {
  const r = await api.patch('/auth/ads', { consent, adult18 });
  useAuth.setState({ user: r.user });
  await loadAdsState(true);
  return r;
}

export default function AdsConsent() {
  const role = useAuth((s) => s.user?.role);
  const ads = useAdsState();
  const [adult, setAdult] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!['adult', 'professional'].includes(role) || !ads?.available || ads.asked) return null;
  async function choose(consent) {
    setBusy(true);
    try {
      await saveAdsChoice(consent, consent && adult);
    } catch (e) {
      useUI.getState().toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="ads-consent" role="dialog" aria-modal="true" aria-labelledby="ads-consent-title">
      <div className="card ads-consent-card stack" style={{ '--gap': '12px' }}>
        <IconTile name="heart" tone="pink" size={48} />
        <h2 id="ads-consent-title" style={{ margin: 0 }}>Help keep Marketcraft free</h2>
        <p className="small" style={{ margin: 0 }}>Marketcraft can show a few <b>Google ads</b> on grown-up pages. They are <b>not personalised</b>: we never use your lessons, scores or profile to choose them. Google may use cookies to count views and stop fraud.</p>
        <label className="checkbox"><input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} /> <span>I am 18 or older.</span></label>
        <div className="row">
          <button type="button" className="btn btn-primary" disabled={!adult || busy} onClick={() => choose(true)}>Allow ads</button>
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => choose(false)}>No ads, thanks</button>
        </div>
        <p className="small muted" style={{ margin: 0 }}>You can change this anytime in Settings. Junior Creators accounts never see ads.</p>
      </div>
    </div>
  );
}

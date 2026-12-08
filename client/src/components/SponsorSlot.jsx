// A clearly labelled sponsor slot. Ads are chosen by page and topic only, never from personal
// information, and are never shown to Junior Creators. A view is counted once it is actually seen.
import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { useAuth } from '../store/auth.js';
import { Icon } from './Icon.jsx';
import Spotlight from './Spotlight.jsx';
import GoogleAd from './GoogleAd.jsx';

export default function SponsorSlot({ placement, topic = 'general', kind = 'ad', className = '' }) {
  const role = useAuth((s) => s.user?.role);
  const [sponsor, setSponsor] = useState(null);
  const [checked, setChecked] = useState(false);
  const [why, setWhy] = useState(false);
  const [spot, setSpot] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (role === 'kid') return undefined;
    let live = true;
    api.get(`/sponsors?placement=${placement}&topic=${topic}&kind=${kind}`).then((r) => live && setSponsor(r.sponsor)).catch(() => {}).finally(() => live && setChecked(true));
    return () => { live = false; };
  }, [placement, topic, kind, role]);

  useEffect(() => {
    if (!sponsor || !ref.current) return undefined;
    let timer;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) timer = setTimeout(() => { api.post(`/sponsors/${sponsor.id}/impression`).catch(() => {}); io.disconnect(); }, 1000);
      else clearTimeout(timer);
    }, { threshold: 0.5 });
    io.observe(ref.current);
    return () => { clearTimeout(timer); io.disconnect(); };
  }, [sponsor]);

  if (role === 'kid') return null;
  // no direct sponsor bought this spot: Google fills ad spots (never the "example" spots)
  if (!sponsor) return checked && kind === 'ad' && role !== 'admin' ? <GoogleAd className={className} /> : null;
  async function open() {
    let url = sponsor.url;
    try { url = (await api.post(`/sponsors/${sponsor.id}/click`)).url ?? url; } catch { /* still open the link */ }
    window.open(url, '_blank', 'noopener,noreferrer');
  }
  const example = kind === 'example';
  return (
    <aside ref={ref} className={`sponsor ${example ? 'sponsor-example' : ''} ${className}`} style={{ '--sp': sponsor.color }} aria-label={`Sponsored by ${sponsor.name}`}>
      <div className="sponsor-top">
        <span className="sponsor-label">{example ? `Sponsored example · ${sponsor.name}` : 'Sponsored'}</span>
        <button type="button" className="sponsor-why" onClick={() => setWhy(!why)} aria-expanded={why}>Why this ad?</button>
      </div>
      {why && <p className="sponsor-why-text">{sponsor.name} chose to appear on this page{topic !== 'general' ? ` for ${topic} topics` : ''}. We never use your personal information to choose ads, and we don't share it with sponsors.</p>}
      <div className="sponsor-body">
        {sponsor.image && <img src={sponsor.image} alt="" className="sponsor-img" />}
        <div className="sponsor-text">
          <b>{sponsor.headline}</b>
          {sponsor.body && <span className="small">{sponsor.body}</span>}
          {!example && <span className="small muted">{sponsor.name}</span>}
        </div>
        <button type="button" className="btn btn-sm btn-primary sponsor-watch" onClick={() => setSpot(true)}><span className="xp-coin" aria-hidden>XP</span> Watch · +10 XP</button>
        <a href={sponsor.url} target="_blank" rel="sponsored noopener noreferrer" className="btn btn-sm sponsor-cta" onClick={(e) => { e.preventDefault(); open(); }}>
          {sponsor.cta || 'Learn more'} <Icon name="share" size={14} />
        </a>
      </div>
      {spot && <Spotlight sponsor={sponsor} onClose={() => setSpot(false)} />}
      {example && <p className="small muted" style={{ margin: '8px 0 0' }}>Study it: where does the headline sit, what's the one call to action, and how does it show the benefit{sponsor.image ? ' in the picture' : ''}?</p>}
    </aside>
  );
}

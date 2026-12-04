// The 3-tier experience selector: Junior Creators, Growth Accelerator, Executive Pro.
// Grown-up accounts can switch between Growth and Executive at any time; the Junior track
// is reserved for parent-run kid accounts (and kid accounts stay on it).
import { useState } from 'react';
import { api } from '../lib/api.js';
import { useAuth } from '../store/auth.js';
import { useUI } from '../store/ui.js';
import { ROLE_INFO } from './common.jsx';
import { Icon, IconTile, ROLE_ICONS } from './Icon.jsx';

const FEATURES = {
  kid: ['Animated interactive shorts', 'Drag-and-drop ad storyboards', 'Medal Club: win a real medal'],
  adult: ['Explainer shorts & audio walkthroughs', 'Strategy wizard & budget calculator', 'Video pitches with AI feedback'],
  professional: ['Masterclass modules & KPI breakdowns', 'ROI & conversion planners, case studies', 'Executive certificates'],
};

export default function TrackPicker({ onChanged }) {
  const user = useAuth((s) => s.user);
  const refresh = useAuth((s) => s.refresh);
  const [busy, setBusy] = useState(null);
  const grownUp = ['adult', 'professional'].includes(user?.role);

  async function pick(role) {
    if (role === user.role || !grownUp || role === 'kid') return;
    setBusy(role);
    try {
      await api.patch('/auth/track', { role });
      await refresh();
      useUI.getState().toast(`Switched to ${ROLE_INFO[role].label}`, 'success');
      onChanged?.(role);
    } catch (e) {
      useUI.getState().toast(e.message, 'error');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="track-picker" role="radiogroup" aria-label="Choose your track">
      {['kid', 'adult', 'professional'].map((role) => {
        const info = ROLE_INFO[role];
        const on = user?.role === role;
        const locked = !on && (role === 'kid' ? true : !grownUp);
        const [icon, tone] = ROLE_ICONS[role];
        return (
          <button key={role} type="button" role="radio" aria-checked={on} disabled={locked || busy}
            className={`track-card track-${role} ${on ? 'on' : ''} ${locked ? 'locked' : ''}`} onClick={() => pick(role)}>
            <span className="track-top"><IconTile name={icon} tone={tone} size={46} />{on && <span className="chip chip-success"><Icon name="check" size={12} /> Your track</span>}</span>
            <small>{info.tier}</small>
            <b>{info.label}</b>
            <ul>{FEATURES[role].map((f) => <li key={f}>{f}</li>)}</ul>
            {locked && <span className="small muted">{role === 'kid' ? 'For kid accounts run by a parent' : 'For 18+ accounts'}</span>}
            {busy === role && <span className="spinner" />}
          </button>
        );
      })}
    </div>
  );
}

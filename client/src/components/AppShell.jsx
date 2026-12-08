import { useEffect, useState } from 'react';
import { NavLink, Outlet, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../store/auth.js';
import { useUI } from '../store/ui.js';
import { Loading, ROLE_INFO } from './common.jsx';
import { Brand, APP_NAME } from './Brand.jsx';
import { Icon } from './Icon.jsx';
import AdsConsent from './AdsConsent.jsx';

const ITEMS = {
  home: { to: '/app', label: 'Home', icon: 'home', end: true },
  course: { to: '/app/course', label: 'My Course', icon: 'map' },
  library: { to: '/app/learn', label: 'Library', icon: 'learn' },
  toolkit: { to: '/app/toolkit', label: 'Toolkit', icon: 'zap' },
  storyboard: { to: '/app/storyboard', label: 'Storyboard', icon: 'image' },
  medals: { to: '/app/medals', label: 'Medal Club', icon: 'medal' },
  detective: { to: '/app/detective', label: 'Poster Detective', icon: 'search' },
  launch: { to: '/app/launch', label: 'Launch Sim', icon: 'rocket' },
  ideas: { to: '/app/ideas', label: 'Ideas', icon: 'ideas' },
  interviews: { to: '/app/interviews', label: 'Interviews', icon: 'interviews' },
  studio: { to: '/app/studio', label: 'Studio', icon: 'studio' },
  showcase: { to: '/app/showcase', label: 'Showcase', icon: 'showcase' },
  certificates: { to: '/app/certificates', label: 'Certificates', icon: 'certificates' },
  ambassador: { to: '/app/ambassador', label: 'Ambassador', icon: 'ambassador' },
  lab: { to: '/app/lab', label: 'My Lab', icon: 'lab' },
  admin: { to: '/app/admin', label: 'Admin', icon: 'admin' },
};
// Each track gets its own menu: juniors see creative tools first; grown-ups see the toolkit.
const MENUS = {
  kid: ['home', 'course', 'detective', 'launch', 'storyboard', 'lab', 'medals', 'studio', 'showcase', 'ideas', 'library', 'interviews', 'certificates'],
  adult: ['home', 'course', 'launch', 'toolkit', 'lab', 'library', 'ideas', 'interviews', 'studio', 'showcase', 'certificates', 'ambassador'],
  professional: ['home', 'course', 'launch', 'toolkit', 'lab', 'library', 'interviews', 'studio', 'ideas', 'showcase', 'certificates', 'ambassador'],
  admin: ['home', 'course', 'launch', 'toolkit', 'lab', 'detective', 'storyboard', 'medals', 'library', 'ideas', 'interviews', 'studio', 'showcase', 'certificates', 'ambassador', 'admin'],
};
const NAV = Object.values(ITEMS);

export function usePublicTheme() {
  useEffect(() => {
    document.documentElement.dataset.theme = 'public';
  }, []);
}

function VerifyEmailBanner() {
  const { resendVerification, refreshVerification } = useAuth();
  const toast = useUI((s) => s.toast);
  const [busy, setBusy] = useState(false);
  async function run(fn, ok) {
    setBusy(true);
    try {
      const r = await fn();
      if (ok) toast(typeof ok === 'function' ? ok(r) : ok, 'success');
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="alert alert-info row spread small" role="status">
      <span>📧 Please verify your email address. We sent you a link when you signed up.</span>
      <span className="row">
        <button className="btn btn-sm" disabled={busy} onClick={() => run(resendVerification, 'Verification email sent!')}>Resend email</button>
        <button className="btn btn-sm btn-primary" disabled={busy} onClick={() => run(refreshVerification, (u) => (u.emailVerified ? 'Email verified. Thanks!' : 'Not verified yet. Click the link in the email first.'))}>I've verified</button>
      </span>
    </div>
  );
}

/** Route guard + themed application shell. The role theme is applied only after auth. */
export default function AppShell() {
  const { user, status, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) document.documentElement.dataset.theme = user.role;
  }, [user]);

  // Healthy habits for juniors: a friendly break reminder after 25 minutes, then every 25 minutes.
  const isKid = user?.role === 'kid';
  useEffect(() => {
    if (!isKid) return undefined;
    const t = setInterval(() => useUI.getState().toast('🧃 Great work! Time for a quick stretch or a drink of water. Your progress is saved.', 'info'), 25 * 60 * 1000);
    return () => clearInterval(t);
  }, [isKid]);

  useEffect(() => {
    const page = NAV.find((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)));
    document.title = page && !page.end ? `${page.label} · ${APP_NAME}` : APP_NAME;
    // On phones the bottom menu scrolls sideways: keep the current page's button in view.
    requestAnimationFrame(() => {
      const bar = document.querySelector('.sidebar');
      const active = bar?.querySelector('.nav-link.active');
      if (bar && active && bar.scrollWidth > bar.clientWidth) {
        bar.scrollTo({ left: active.offsetLeft - (bar.clientWidth - active.offsetWidth) / 2, behavior: 'smooth' });
      }
    });
  }, [location.pathname]);

  if (status !== 'ready') return <Loading label="Loading your academy…" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  // first visit: take the quick personalisation test (admins skip it)
  if (!user.personal && user.role !== 'admin' && !location.pathname.startsWith('/app/personalize')) return <Navigate to="/app/personalize" replace />;

  const nav = (MENUS[user.role] ?? MENUS.adult).map((k) => ITEMS[k]);
  const roleInfo = ROLE_INFO[user.role] ?? { label: 'Admin', emoji: '🛠️' };

  async function onLogout() {
    await logout();
    navigate('/');
  }

  return (
    <div className="shell">
      <a href="#main" className="skip-link">Skip to content</a>
      <nav className="sidebar" aria-label="Main">
        <Brand to="/app" />
        {nav.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span className="nav-icon" aria-hidden><Icon name={n.icon} size={18} /></span>
            <span>{n.label}</span>
          </NavLink>
        ))}
        <div className="sidebar-foot">
          <NavLink to="/app/rewards" className="xp-wallet" title="Your XP: earn it, then spend it on premium tools" style={{ marginBottom: 10 }}>
            <span className="xp-coin" aria-hidden>XP</span>{Math.max(0, (user.xp ?? 0) - (user.xpSpent ?? 0)).toLocaleString()} XP
          </NavLink>
          <NavLink to="/app/settings" className="sidebar-user">
            <span className="avatar" aria-hidden>{user.name.slice(0, 1).toUpperCase()}</span>
            <span>
              <b>{user.name}</b>
              <span className="muted small" style={{ display: 'block' }}>{roleInfo.label}</span>
            </span>
          </NavLink>
          <button className="btn btn-ghost btn-sm" style={{ marginTop: 10, width: '100%' }} onClick={onLogout}>Log out</button>
        </div>
      </nav>
      <main className="main" id="main">
        <div className="topbar">
          <Brand to="/app" compact style={{ margin: 0 }} />
          <span className="row">
            <NavLink to="/app/rewards" className="xp-wallet" aria-label="XP rewards"><span className="xp-coin" aria-hidden>XP</span>{Math.max(0, (user.xp ?? 0) - (user.xpSpent ?? 0)).toLocaleString()}</NavLink>
            <NavLink to="/app/settings" className="avatar" aria-label="Account settings">{user.name.slice(0, 1).toUpperCase()}</NavLink>
          </span>
        </div>
        {!user.emailVerified && user.provider === 'password' && <VerifyEmailBanner />}
        <AdsConsent />
        <div key={location.pathname} className="page-enter">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

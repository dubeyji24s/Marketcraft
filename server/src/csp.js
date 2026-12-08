// Content Security Policy, shared by the Express server and the Firebase Hosting headers
// (scripts/prepare-firebase.mjs), so both deployments block the same things.
// Google AdSense hosts are added only when an AdSense publisher ID is configured.
const ADS = {
  scriptSrc: ['https://pagead2.googlesyndication.com', 'https://*.googlesyndication.com', 'https://*.google.com', 'https://*.gstatic.com', 'https://*.doubleclick.net', 'https://*.adtrafficquality.google'],
  connectSrc: ['https://*.googlesyndication.com', 'https://*.google.com', 'https://*.doubleclick.net', 'https://*.adtrafficquality.google'],
  imgSrc: ['https:'],
  frameSrc: ['https://*.googlesyndication.com', 'https://*.doubleclick.net', 'https://*.google.com', 'https://*.adtrafficquality.google'],
};

export function cspDirectives({ ads = false, emulator = [] } = {}) {
  const add = (key, list) => [...list, ...(ads ? ADS[key] ?? [] : [])];
  return {
    defaultSrc: ["'self'"],
    scriptSrc: add('scriptSrc', ["'self'", 'https://apis.google.com']),
    connectSrc: add('connectSrc', ["'self'", 'https://identitytoolkit.googleapis.com', 'https://securetoken.googleapis.com', 'https://www.googleapis.com', 'https://image.pollinations.ai', ...emulator]),
    imgSrc: add('imgSrc', ["'self'", 'data:', 'blob:', 'https://lh3.googleusercontent.com']),
    mediaSrc: ["'self'", 'blob:'],
    frameSrc: add('frameSrc', ['https://www.youtube-nocookie.com', 'https://player.vimeo.com', 'https://www.loom.com', 'https://*.firebaseapp.com', 'https://*.web.app', 'https://accounts.google.com', ...emulator]),
    styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
    fontSrc: ["'self'", 'https://fonts.gstatic.com'],
    objectSrc: ["'none'"],
    baseUri: ["'self'"],
    formAction: ["'self'"],
    frameAncestors: ["'self'"],
  };
}

/** The same policy as one header string (for firebase.json). */
export function cspHeader(opts) {
  const kebab = (k) => k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
  return [...Object.entries(cspDirectives(opts)).map(([k, v]) => `${kebab(k)} ${v.join(' ')}`), 'upgrade-insecure-requests'].join('; ');
}

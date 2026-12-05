// Reads a public website's title, description and headings so the Connection Coach can learn
// about a learner's business. Free (no search API). Hardened against SSRF:
//  - https only, standard port only;
//  - every DNS answer (including after redirects) must be a public address — checked inside the
//    socket's lookup, so the address we validate is the address we connect to (no DNS rebinding);
//  - at most 3 redirects, 6 s timeout, 600 KB of HTML, text/html only.
import https from 'node:https';
import dns from 'node:dns';
import net from 'node:net';

const MAX_BYTES = 600_000;
const TIMEOUT_MS = 6000;

class SiteError extends Error {
  constructor(publicMessage) {
    super(publicMessage);
    this.publicMessage = publicMessage;
  }
}

export function isPublicAddress(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    if (a === 10 || a === 127 || a === 0 || a >= 224) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 100 && b >= 64 && b <= 127) return false; // carrier-grade NAT
    if (a === 192 && b === 0) return false;
    if (a === 198 && (b === 18 || b === 19)) return false;
    return true;
  }
  if (net.isIPv6(ip)) {
    const x = ip.toLowerCase();
    if (x === '::' || x === '::1') return false;
    if (x.startsWith('fc') || x.startsWith('fd') || x.startsWith('fe8') || x.startsWith('fe9') || x.startsWith('fea') || x.startsWith('feb') || x.startsWith('ff')) return false;
    const mapped = x.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPublicAddress(mapped[1]);
    return true;
  }
  return false;
}

function safeLookup(hostname, options, cb) {
  dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return cb(err);
    const list = Array.isArray(addresses) ? addresses : [{ address: addresses, family: options.family }];
    const bad = list.find((a) => !isPublicAddress(a.address));
    if (bad || !list.length) return cb(new SiteError('That address points to a private network, so we can\'t read it.'));
    if (options.all) return cb(null, list);
    cb(null, list[0].address, list[0].family);
  });
}

function checkUrl(raw) {
  let u;
  try { u = new URL(raw); } catch { throw new SiteError('That doesn\'t look like a website address.'); }
  if (u.protocol !== 'https:') throw new SiteError('Use the https:// address of your website.');
  if (u.port && u.port !== '443') throw new SiteError('Only standard website addresses are supported.');
  if (u.username || u.password) throw new SiteError('That address isn\'t supported.');
  if (net.isIP(u.hostname.replace(/^\[|\]$/g, ''))) throw new SiteError('Use your website\'s name, not a number address.');
  if (!u.hostname.includes('.') || /\.(local|internal|localhost)$/i.test(u.hostname)) throw new SiteError('That address isn\'t a public website.');
  return u;
}

function get(u) {
  return new Promise((resolve, reject) => {
    const req = https.get(u, { lookup: safeLookup, timeout: TIMEOUT_MS, headers: { 'user-agent': 'MarketcraftSiteReader/1.0 (+learning app)', accept: 'text/html' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve({ redirect: new URL(res.headers.location, u).toString() });
      }
      if (res.statusCode !== 200) { res.resume(); return reject(new SiteError(`The website answered with an error (${res.statusCode}).`)); }
      if (!/text\/html/i.test(res.headers['content-type'] ?? '')) { res.resume(); return reject(new SiteError('That address isn\'t a web page.')); }
      let size = 0;
      const chunks = [];
      res.on('data', (c) => {
        size += c.length;
        if (size > MAX_BYTES) { res.destroy(); resolve({ html: Buffer.concat(chunks).toString('utf8') }); return; }
        chunks.push(c);
      });
      res.on('end', () => resolve({ html: Buffer.concat(chunks).toString('utf8') }));
      res.on('error', reject);
    });
    req.on('timeout', () => req.destroy(new SiteError('The website took too long to answer.')));
    req.on('error', (e) => reject(e instanceof SiteError ? e : new SiteError(e.publicMessage ?? 'We couldn\'t reach that website.')));
  });
}

const decode = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, '\'').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/\s+/g, ' ').trim();

export function parseHtml(html) {
  const meta = (name) => html.match(new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]*content=["']([^"']*)["']`, 'i'))?.[1] ?? html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:name|property)=["']${name}["']`, 'i'))?.[1];
  const title = decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? meta('og:title') ?? '').slice(0, 200);
  const description = decode(meta('description') ?? meta('og:description') ?? '').slice(0, 400);
  const headings = [...html.matchAll(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi)].map((m) => decode(m[1])).filter((h) => h.length > 2 && h.length < 160).slice(0, 12);
  return { title, description, headings };
}

export async function readSite(raw) {
  let u = checkUrl(raw);
  for (let i = 0; i < 4; i++) {
    const r = await get(u);
    if (r.redirect) { u = checkUrl(r.redirect); continue; }
    const parsed = parseHtml(r.html);
    if (!parsed.title && !parsed.description && !parsed.headings.length) throw new SiteError('We read the page but found no text to learn from.');
    return { url: u.toString(), ...parsed };
  }
  throw new SiteError('That website redirects too many times.');
}

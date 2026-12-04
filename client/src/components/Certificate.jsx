import { forwardRef } from 'react';
import { downloadBlob } from '../lib/download.js';

const W = 1100;
const H = 780;

function fmtDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
}

// One design per track: playful Junior Creators, clean Growth Accelerator, black-and-gold Executive Pro.
const THEMES = {
  junior: { paper: '#fffaf0', ink: '#2a0f5c', soft: '#6b5b8a', band: ['#ff7aa8', '#7c3aed'], accent2: '#ffd23f', label: 'JUNIOR CREATORS', line: '#f1e4ff' },
  growth: { paper: '#fbfdff', ink: '#0c1530', soft: '#52607a', band: ['#2dd4bf', '#4f46e5'], accent2: '#38bdf8', label: 'GROWTH ACCELERATOR', line: '#dbe7f5' },
  executive: { paper: '#0d0b08', ink: '#f6ecd2', soft: '#c9b993', band: ['#8a6420', '#f1d48a'], accent2: '#d4af37', label: 'EXECUTIVE PRO', line: '#3a2f1a' },
};
const RUBRIC_LINE = { junior: 'message · who it\'s for · why it\'s awesome · looks & energy', growth: 'clarity · audience · value · visuals', executive: 'clarity · audience · value · visuals · measurable outcome & ROI' };

/** Printable, self-contained SVG certificate (no external assets, so it rasterizes cleanly). */
export const Certificate = forwardRef(function Certificate({ cert }, ref) {
  const th = THEMES[cert.track] ?? THEMES.growth;
  const accent = cert.track ? th.band[0] : cert.color || '#ff5da2';
  const gold = cert.tier === 'Distinction' || cert.track === 'executive';
  const medal = gold ? '#F5B700' : accent;
  const serif = cert.track === 'executive' ? "'Playfair Display', Georgia, serif" : "Georgia, 'Times New Roman', serif";
  const sans = "'Outfit', 'Helvetica Neue', Arial, sans-serif";
  const course = cert.kind === 'course';

  return (
    <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Certificate of Completion for ${cert.recipientName}`}>
      <defs>
        <linearGradient id="band" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={th.band[0]} />
          <stop offset="1" stopColor={th.band[1]} />
        </linearGradient>
        <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={accent} />
          <stop offset="1" stopColor={th.accent2} />
        </linearGradient>
        <radialGradient id="medal" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fff7d1" />
          <stop offset="0.45" stopColor={medal} />
          <stop offset="1" stopColor="#7a4d00" />
        </radialGradient>
        <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.4" fill={accent} opacity="0.18" />
        </pattern>
      </defs>

      <rect width={W} height={H} fill={th.paper} />
      <rect width={W} height={H} fill="url(#dots)" />
      <rect x="22" y="22" width={W - 44} height={H - 44} rx="22" fill="none" stroke="url(#band)" strokeWidth="10" />
      <rect x="44" y="44" width={W - 88} height={H - 88} rx="14" fill="none" stroke={accent} strokeWidth="2" strokeDasharray="2 8" strokeLinecap="round" />

      {/* corner bursts */}
      {[[60, 60], [W - 60, 60], [60, H - 60], [W - 60, H - 60]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle r="16" fill="url(#accent)" />
          <text y="6" textAnchor="middle" fontSize="16" fill="#fff">★</text>
        </g>
      ))}

      <text x={W / 2} y="118" textAnchor="middle" fontFamily={sans} fontWeight="800" fontSize="22" letterSpacing="8" fill={th.band[1]}>MARKETCRAFT</text>
      <text x={W / 2} y="146" textAnchor="middle" fontFamily={sans} fontWeight="700" fontSize="14" letterSpacing="5" fill={th.soft}>{th.label} TRACK</text>
      <text x={W / 2} y="200" textAnchor="middle" fontFamily={serif} fontSize="54" fontWeight="700" fill={th.ink}>Certificate of Completion</text>
      <rect x={W / 2 - 140} y="214" width="280" height="6" rx="3" fill="url(#accent)" />

      <text x={W / 2} y="276" textAnchor="middle" fontFamily={sans} fontSize="20" fill={th.soft}>This certifies that</text>
      <text x={W / 2} y="350" textAnchor="middle" fontFamily={serif} fontStyle="italic" fontSize="60" fill={th.ink}>{cert.recipientName}</text>
      <line x1={W / 2 - 300} x2={W / 2 + 300} y1="370" y2="370" stroke={th.line} strokeWidth="2" />

      <text x={W / 2} y="416" textAnchor="middle" fontFamily={sans} fontSize="20" fill={th.soft}>
        {course ? `has completed all ${cert.days ?? ''} days of the personalised Marketcraft course` : cert.kind === 'ambassador' ? 'has completed the professional Brand Ambassador Mission' : 'has successfully completed the hands-on marketing challenge'}
      </text>
      <text x={W / 2} y="456" textAnchor="middle" fontFamily={sans} fontWeight="800" fontSize={cert.challengeTitle?.length > 46 ? 24 : 30} fill={th.ink}>“{cert.challengeTitle}”</text>
      <text x={W / 2} y="494" textAnchor="middle" fontFamily={sans} fontSize="18" fill={th.soft}>
        {course ? 'lessons · real-world decisions · daily projects · practice quizzes' : `scoring ${cert.score}% on the Marketcraft rubric: ${cert.kind === 'ambassador' ? 'clarity · audience · value · visuals · brand & disclosure' : RUBRIC_LINE[cert.track] ?? RUBRIC_LINE.growth}`}
      </text>

      {/* badge medal */}
      <g transform={`translate(${W / 2} 586)`}>
        <path d="M -40 30 L -58 100 L -30 86 L -14 108 L 0 40 Z" fill={accent} opacity="0.9" />
        <path d="M 40 30 L 58 100 L 30 86 L 14 108 L 0 40 Z" fill={th.band[1]} opacity="0.9" />
        <circle r="66" fill="url(#medal)" stroke="#fff" strokeWidth="5" />
        <circle r="54" fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="2" strokeDasharray="3 5" />
        <text y="-8" textAnchor="middle" fontFamily={sans} fontWeight="800" fontSize="15" fill="#2a1600">{course ? 'GRADUATE' : cert.tier === 'Distinction' ? 'DISTINCTION' : 'CERTIFIED'}</text>
        <path d="M0 4l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z" fill="#fff" opacity="0.92" />
      </g>
      <text x={W / 2} y="722" textAnchor="middle" fontFamily={sans} fontWeight="700" fontSize="18" fill={th.band[1]}>Badge earned: {cert.badge}</text>

      <g fontFamily={sans} fill={th.soft} fontSize="16">
        <text x="140" y="620" textAnchor="middle" fontWeight="700" fill={th.ink}>{fmtDate(cert.issuedAt)}</text>
        <line x1="60" x2="220" y1="632" y2="632" stroke={th.line} strokeWidth="2" />
        <text x="140" y="656" textAnchor="middle">Date of completion</text>

        <text x={W - 140} y="620" textAnchor="middle" fontWeight="700" fill={th.ink} fontFamily="monospace">{cert.verifyCode}</text>
        <line x1={W - 220} x2={W - 60} y1="632" y2="632" stroke={th.line} strokeWidth="2" />
        <text x={W - 140} y="656" textAnchor="middle">Verification code</text>
      </g>
    </svg>
  );
});

/** Rasterize the SVG to a PNG and trigger a download. */
export async function downloadCertificatePng(svgEl, filename) {
  const xml = new XMLSerializer().serializeToString(svgEl);
  const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = W * scale;
    canvas.height = H * scale;
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
    await downloadBlob(blob, filename);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function downloadCertificateSvg(svgEl, filename) {
  const xml = new XMLSerializer().serializeToString(svgEl);
  return downloadBlob(new Blob([xml], { type: 'image/svg+xml' }), filename);
}

// Practice-mode watermark: anything exported from the Practice Lab is stamped "PRACTICE",
// so practice work on made-up brands can't be passed off as a real ad.
let on = false;
export const setPracticeWatermark = (v) => { on = Boolean(v); };
export const practiceWatermarkOn = () => on;

export function drawWatermark(ctx, W, H) {
  if (!on) return;
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = Math.max(2, W / 400);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${Math.round(Math.min(W, H) / 7)}px Outfit, system-ui, sans-serif`;
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-Math.atan2(H, W));
  ctx.strokeText('PRACTICE', 0, 0);
  ctx.fillText('PRACTICE', 0, 0);
  ctx.globalAlpha = 0.5;
  ctx.font = `600 ${Math.round(Math.min(W, H) / 32)}px Outfit, system-ui, sans-serif`;
  ctx.fillText('Marketcraft Practice Lab · made-up brand', 0, Math.min(W, H) / 9);
  ctx.restore();
}

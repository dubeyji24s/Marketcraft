// Floating "+XP" bursts: a gold coin that rises and fades whenever XP is earned.
import { useUI } from '../store/ui.js';

export default function XpPops() {
  const pops = useUI((s) => s.xpPops);
  return (
    <div className="xp-pops" aria-live="polite">
      {pops.map((p, i) => (
        <div key={p.id} className="xp-pop" style={{ '--i': i }}>
          <span className="xp-coin" aria-hidden>XP</span>
          <b>+{p.amount} XP</b>
          {p.label && <small>{p.label}</small>}
        </div>
      ))}
    </div>
  );
}

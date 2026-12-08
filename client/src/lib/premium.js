import { useApi } from './useApi.js';
import { useAuth } from '../store/auth.js';
import { PREMIUM, PREMIUM_COST } from '@play';

export { PREMIUM, PREMIUM_COST };

/** XP wallet + which premium tools this learner has unlocked. */
export function usePremium() {
  const { data, reload, setData } = useApi('/play/premium');
  const user = useAuth((s) => s.user); // shown until the wallet loads, so it never flashes 0
  const xp = data?.xp ?? user?.xp ?? 0;
  const spent = data?.spent ?? user?.xpSpent ?? 0;
  const unlocked = data?.unlocked ?? user?.premium ?? [];
  return {
    loading: !data,
    balance: data?.balance ?? Math.max(0, xp - spent),
    xp,
    spent,
    has: (id) => unlocked.includes(id),
    unlocked,
    reload,
    setData,
  };
}

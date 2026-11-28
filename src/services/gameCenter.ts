import { Alert, Platform } from 'react-native';
import { strings } from '../i18n';
import GameCenter from '../../modules/game-center';
import { useAppStore } from '../state/appStore';

/**
 * Leaderboard ids. Both must exist in App Store Connect (Features → Game Center):
 * - auryn.best: classic, all-time best score, "high score" sort.
 * - auryn.daily: daily challenge score, a *recurring* leaderboard that resets every day.
 */
export const LEADERBOARDS = { best: 'auryn.best', daily: 'auryn.daily' } as const;

/** Game Center exists only in iOS builds that include the native module (not Expo Go, not Android). */
export const gameCenterAvailable = Platform.OS === 'ios' && GameCenter !== null;

let started = false;

/** GameKit can stay silent (no account, app not set up in App Store Connect): never wait forever. */
const withTimeout = (p: Promise<boolean>, ms = 8000) => Promise.race([p, new Promise<boolean>((resolve) => setTimeout(() => resolve(false), ms))]);

/**
 * Signs in once at launch (Apple shows its own banner or sheet), then submits scores as they
 * are earned: the classic best when a run ends, each daily result when the day is finished.
 * Everything is fire-and-forget; Game Center being off never affects play.
 */
export function startGameCenter() {
  if (!gameCenterAvailable || !GameCenter || started) return;
  started = true;
  const gc = GameCenter;
  withTimeout(gc.authenticate())
    .then((ok) => {
      if (!ok) return;
      const s = useAppStore.getState();
      if (s.stats.bestScore > 0) gc.submitScore(s.stats.bestScore, [LEADERBOARDS.best]).catch(() => {});
    })
    .catch(() => {});

  useAppStore.subscribe((st, prev) => {
    if (!gc.isAuthenticated()) return;
    // A classic run just ended (game over, or replaced by a new one): post the best.
    if (st.stats.gamesFinished !== prev.stats.gamesFinished && st.stats.bestScore > 0) {
      gc.submitScore(st.stats.bestScore, [LEADERBOARDS.best]).catch(() => {});
    }
    const last = st.daily.last;
    if (last && last !== prev.daily.last) gc.submitScore(last.score, [LEADERBOARDS.daily]).catch(() => {});
  });
}

/** Opens Game Center's own leaderboard screen; explains how to turn it on when it can't. */
export function showLeaderboard(id: string | null = null): Promise<boolean> {
  if (!gameCenterAvailable || !GameCenter) return Promise.resolve(false);
  const gc = GameCenter;
  return (gc.isAuthenticated() ? Promise.resolve(true) : withTimeout(gc.authenticate()))
    .then((ok) => (ok ? gc.showLeaderboard(id) : false))
    .catch(() => false)
    .then((shown) => {
      if (!shown) {
        const t = strings(useAppStore.getState().settings.language);
        Alert.alert(t.leaderboard.unavailableTitle, t.leaderboard.unavailableBody, [{ text: t.leaderboard.ok }]);
      }
      return shown;
    });
}

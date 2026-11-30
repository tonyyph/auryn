import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { LogBox, View } from 'react-native';
import { dateKey, emptyStats, scriptedRng, seededRng, type Board } from '../engine';
import { PRESETS } from '../dev/presets';
import { setSoundLog } from '../feedback/feedback';
import { homeIntro } from '../components/home/intro';
import { emptyDaily, emptyOnboarding } from '../persistence/schema';
import { showLeaderboard } from '../services/gameCenter';
import { setRng, useAppStore } from '../state/appStore';

/**
 * Development deep links for simulator checks, e.g.
 *   auryn://dev?preset=nearWin&moves=left
 *   auryn://dev?screen=settings&lang=vi
 *   auryn://dev?reset=stats&screen=stats
 *   auryn://dev?preset=store-combo&sfxlog=1   (store captures: planned spawns + sound log)
 * Production builds redirect home without reading any parameter.
 */
export default function Dev() {
  if (!__DEV__) return <Redirect href="/" />;
  return <DevLink />;
}

function DevLink() {
  const p = useLocalSearchParams<{ preset?: string; screen?: string; lang?: string; moves?: string; reset?: string; pad?: string; rm?: string; seed?: string; burst?: string; undo?: string; sfxlog?: string; daily?: string; charge?: string; gc?: string; still?: string; state?: string; theme?: string }>();
  useEffect(() => {
    const s = useAppStore.getState();
    if (p.lang === 'en' || p.lang === 'vi') s.updateSettings({ language: p.lang });
    if (p.pad) s.updateSettings({ directionPad: p.pad === '1' });
    if (p.theme === 'arcade' || p.theme === 'aurora' || p.theme === 'sunset') s.updateSettings({ theme: p.theme });
    if (p.rm) s.updateSettings({ reduceMotion: p.rm === '1' });
    if (p.reset === 'stats') useAppStore.setState({ stats: emptyStats(), onboarding: emptyOnboarding() });
    if (p.seed) setRng(scriptedRng([0, 0.5]));
    if (p.sfxlog) {
      setSoundLog(p.sfxlog === '1');
      // Store captures: keep dev warning toasts out of the recorded frames.
      LogBox.ignoreAllLogs(p.sfxlog === '1');
    }
    const preset = p.preset ? PRESETS[p.preset] : undefined;
    if (preset?.rng !== undefined) setRng(seededRng(preset.rng));
    if (preset) s.loadSession(preset.session, preset.stats);
    if (p.preset === 'new') s.newGame();
    // daily=1: today's challenge. daily=end: today's challenge one move from its end (then swipe right).
    // daily=reset: forget today's result so it can be played again.
    if (p.daily) {
      const today = dateKey(new Date());
      if (p.daily === 'reset' || p.daily === 'end') useAppStore.setState((st) => ({ daily: { ...st.daily, session: null, last: st.daily.last?.key === today ? null : st.daily.last } }));
      useAppStore.getState().leaveDaily();
      if (p.daily !== 'reset' && useAppStore.getState().enterDaily(today) && p.daily === 'end') {
        useAppStore.setState((st) => ({ session: { ...st.session, board: DAILY_END } }));
      }
    }
    // still=1: Home shows its resting hero layout (stable screenshots); still=0 restores the intro.
    if (p.still) {
      homeIntro.still = p.still === '1';
      homeIntro.playedFor = null;
    }
    // state=fresh|resume|daily: the Home acceptance states. (Daily done: daily=end&moves=right.)
    if (p.state === 'fresh') {
      useAppStore.setState({ stats: emptyStats(), daily: emptyDaily(), onboarding: emptyOnboarding() });
      s.newGame();
    }
    if (p.state === 'resume' || p.state === 'daily') {
      const today = dateKey(new Date());
      useAppStore.setState((st) => ({ daily: { ...st.daily, session: null, last: st.daily.last?.key === today ? null : st.daily.last } }));
    }
    // gc=show: open the Game Center leaderboards (or the 'not on' explanation).
    if (p.gc === 'show') showLeaderboard();
    // charge=N: set the aurora meter (20 = full).
    if (p.charge) useAppStore.setState((st) => ({ session: { ...st.session, board: { ...st.session.board, charge: Number(p.charge) } } }));
    const screen = p.screen ?? (preset || p.preset === 'new' || (p.daily && p.daily !== 'reset') ? 'game' : undefined);
    const target = screen === 'help' ? '/game?help=1' : screen === 'game' ? '/game' : screen === 'stats' ? '/stats' : screen === 'settings' ? '/settings' : screen === 'preview' ? '/preview' : screen === 'missions' ? '/?missions=1' : screen === 'result' ? '/?result=1' : screen === 'result-share' ? '/?result=share' : '/';
    // Start from a clean stack: a cold launch may already have pushed the game under this link,
    // and a second mounted board would play every sound twice.
    // Only when there is something to dismiss: dismissAll on a lone screen reports POP_TO_TOP.
    try {
      if (router.canDismiss()) router.dismissAll();
    } catch {
      // ignore: nothing to dismiss
    }
    router.replace(target);
    if (p.moves && target.startsWith('/game')) {
      // Moves are fed through the store after the board mounts, spaced like quick swipes.
      const list = p.moves.split(',') as ('up' | 'down' | 'left' | 'right')[];
      list.forEach((d, i) => setTimeout(() => useAppStore.getState().move(d), 700 + i * (p.burst ? 40 : 260)));
      // undo=1: undo 50 ms after the last move, i.e. in the middle of its slide.
      if (p.undo) setTimeout(() => useAppStore.getState().undo(), 700 + (list.length - 1) * (p.burst ? 40 : 260) + 50);
    }
  }, [p.preset, p.screen, p.lang, p.moves, p.reset, p.pad, p.rm, p.seed, p.burst, p.undo, p.sfxlog, p.daily, p.charge, p.gc, p.still, p.state, p.theme]);
  return <View />;
}

/** One swipe right from game over: the last cell gets a 2 or 4 with no partner. */
const DAILY_END: Board = {
  size: 4,
  score: 18244,
  moves: 912,
  nextId: 40,
  tiles: [
    [4, 2, 4, 2],
    [2, 1024, 2, 4],
    [8, 32, 512, 32],
    [8, 16, 8, 0],
  ].flatMap((row, r) => row.flatMap((v, c) => (v ? [{ id: r * 4 + c + 1, value: v, row: r, col: c }] : []))),
};

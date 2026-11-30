import { create } from 'zustand';
import {
  dailyKeyOf,
  dateKey,
  missionsToday,
  trackMissions,
  type MissionEvent,
  type MissionsState,
  dailyResultOf,
  dailyRng,
  defaultRng,
  emptyStats,
  isGameOver,
  newDailySession,
  nextStreak,
  newSession,
  playMove,
  startNewGame,
  undoMove,
  type Direction,
  type MoveResult,
  type Rng,
  type Session,
  type Stats,
  type Tile,
  lightUp as lightUpTile,
  type Challenge,
} from '../engine';
import { defaultSettings, emptyDaily, emptyOnboarding, type DailyState, type Language, type Onboarding, type Settings } from '../persistence/schema';
import { loadAll, writers } from '../persistence/storage';

/**
 * How the board should get from what it shows to the committed state.
 * - move: animate `result` (slide, then resolve merges and the spawn).
 * - reset: snap to the committed board (undo, new game, restore). `fresh` = fade tiles in.
 */
export type BoardTransition =
  | { seq: number; kind: 'move'; result: MoveResult }
  | { seq: number; kind: 'reset'; fresh: boolean }
  /** A tile cleared by the aurora: it bursts into light where it stood. */
  | { seq: number; kind: 'blast'; tile: Tile };

/** After this many valid moves the swipe hint retires for good. */
export const HINT_MOVES = 3;

export interface AppState {
  hydrated: boolean;
  session: Session;
  stats: Stats;
  settings: Settings;
  onboarding: Onboarding;
  /** Set when the board reaches 2048 for the first time in this game; cleared when dismissed. */
  winPending: boolean;
  transition: BoardTransition;
  /** Which game the board is showing. The other one waits in `parked`. */
  mode: 'classic' | 'daily';
  /** The classic game, put aside while the daily challenge is on the board. */
  parked: Session | null;
  daily: DailyState;
  missions: MissionsState;
  /** Bumped when missions complete, so the game can say so. */
  missionDone: { seq: number; ids: string[] } | null;

  hydrate(fallbackLanguage: Language): Promise<void>;
  /** Returns the move result; `changed` is false for an invalid swipe. */
  move(direction: Direction): MoveResult;
  undo(): void;
  newGame(): void;
  dismissWin(): void;
  updateSettings(patch: Partial<Settings>): void;
  updateOnboarding(patch: Partial<Onboarding>): void;
  resetStats(): void;
  /**
   * Puts the day's challenge on the board (starting or resuming it). Returns false when
   * today's challenge is already finished.
   */
  enterDaily(today: string): boolean;
  /** Remembers a friend's score to beat on that day's board (the latest link wins). */
  setRival(challenge: Challenge): void;
  /** Back to the classic game, keeping an unfinished daily for later. */
  leaveDaily(): void;
  /** Rolls missions over to `today` if the day has changed. */
  refreshMissions(today: string): void;
  /** Spends a full aurora meter to clear one tile. False when not allowed. */
  lightUp(tileId: number): boolean;
  /** Dev-only: replace the session (preview presets). */
  loadSession(session: Session, stats?: Partial<Stats>): void;
}

/** Applies mission events (rolling over to today first) and reports what they completed. */
function track(s: AppState, events: MissionEvent[]): Pick<AppState, 'missions' | 'missionDone'> {
  let missions = missionsToday(s.missions, dateKey(new Date()));
  const ids: string[] = [];
  for (const e of events) {
    const out = trackMissions(missions, e);
    missions = out.state;
    ids.push(...out.completed);
  }
  return { missions, missionDone: ids.length ? { seq: (s.missionDone?.seq ?? 0) + 1, ids } : s.missionDone };
}

let rng: Rng = defaultRng;
/** Tests inject a seeded rng. */
export const setRng = (r: Rng) => {
  rng = r;
};

export const useAppStore = create<AppState>()((set, get) => ({
  hydrated: false,
  session: newSession(defaultRng),
  stats: emptyStats(),
  settings: defaultSettings('en'),
  onboarding: emptyOnboarding(),
  winPending: false,
  transition: { seq: 0, kind: 'reset', fresh: true },
  mode: 'classic',
  parked: null,
  daily: emptyDaily(),
  missions: missionsToday(null, dateKey(new Date())),
  missionDone: null,

  async hydrate(fallbackLanguage) {
    const saved = await loadAll(fallbackLanguage);
    const session = saved.session ?? newSession(rng);
    set((s) => ({
      hydrated: true,
      session,
      stats: saved.stats,
      settings: saved.settings,
      onboarding: saved.onboarding,
      daily: saved.daily,
      missions: missionsToday(saved.missions, dateKey(new Date())),
      mode: 'classic',
      parked: null,
      // A restored game never replays its celebration: the flag was saved when it fired.
      winPending: false,
      transition: { seq: s.transition.seq + 1, kind: 'reset', fresh: true },
    }));
    if (!saved.session) writers.session.save(session);
    if (saved.firstLaunch) writers.settings.save(saved.settings);
  },

  move(direction) {
    const s = get();
    const day = s.mode === 'daily' ? dailyKeyOf(s.session) : null;
    if (day) {
      // Daily: shared spawns, no undo, and the classic statistics stay untouched.
      if (s.daily.last?.key === day) {
        const board = s.session.board;
        return { direction, changed: false, before: board, after: board, motions: [], merges: [], spawned: null, scoreGained: 0 };
      }
      const out = playMove(s.session, s.stats, direction, dailyRng(day, s.session.board.moves));
      if (!out.result.changed) return out.result;
      const session = { ...out.session, undo: null };
      let daily = s.daily;
      if (isGameOver(session.board)) {
        const streak = nextStreak(s.daily.last, day);
        daily = {
          session: null,
          last: dailyResultOf(day, session.board, streak),
          best: Math.max(s.daily.best, session.board.score),
          longest: Math.max(s.daily.longest, streak),
          played: s.daily.played + 1,
          rival: s.daily.rival,
        };
      }
      const events: MissionEvent[] = [{ type: 'move', result: out.result }];
      if (daily !== s.daily) events.push({ type: 'daily' });
      set({
        session,
        daily,
        ...track(s, events),
        winPending: s.winPending || out.celebrate,
        transition: { seq: s.transition.seq + 1, kind: 'move', result: out.result },
      });
      return out.result;
    }
    const out = playMove(s.session, s.stats, direction, rng);
    if (!out.result.changed) return out.result;
    const hintMoves = Math.min(HINT_MOVES, s.onboarding.hintMoves + 1);
    set({
      session: out.session,
      stats: out.stats,
      ...track(s, [{ type: 'move', result: out.result }]),
      winPending: s.winPending || out.celebrate,
      onboarding: hintMoves === s.onboarding.hintMoves ? s.onboarding : { ...s.onboarding, hintMoves },
      transition: { seq: s.transition.seq + 1, kind: 'move', result: out.result },
    });
    return out.result;
  },

  undo() {
    const s = get();
    if (!s.session.undo || s.mode === 'daily') return;
    const out = undoMove(s.session, s.stats);
    set({
      session: out.session,
      stats: out.stats,
      winPending: false,
      transition: { seq: s.transition.seq + 1, kind: 'reset', fresh: false },
    });
  },

  newGame() {
    const s = get();
    if (s.mode === 'daily') return;
    const out = startNewGame(s.session, s.stats, rng);
    set({
      session: out.session,
      stats: out.stats,
      winPending: false,
      transition: { seq: s.transition.seq + 1, kind: 'reset', fresh: true },
    });
  },

  enterDaily(today) {
    const s = get();
    if (s.daily.last?.key === today) return false;
    if (s.mode === 'daily' && dailyKeyOf(s.session) === today) return true;
    // Resume today's unfinished run; a run left over from an earlier day is dropped.
    const saved = s.daily.session && dailyKeyOf(s.daily.session) === today ? s.daily.session : null;
    set({
      mode: 'daily',
      parked: s.mode === 'classic' ? s.session : s.parked,
      session: saved ?? newDailySession(today, s.daily.best),
      winPending: false,
      transition: { seq: s.transition.seq + 1, kind: 'reset', fresh: true },
    });
    return true;
  },

  setRival(challenge) {
    set((s) => ({ daily: { ...s.daily, rival: challenge } }));
  },

  leaveDaily() {
    const s = get();
    if (s.mode !== 'daily') return;
    const finished = s.daily.last?.key === dailyKeyOf(s.session);
    set({
      mode: 'classic',
      session: s.parked ?? newSession(rng, undefined, s.stats.bestScore),
      parked: null,
      // A run with no moves isn't progress: keep nothing, so Home doesn't offer to "continue" it.
      daily: { ...s.daily, session: finished || s.session.board.moves === 0 ? null : s.session },
      winPending: false,
      transition: { seq: s.transition.seq + 1, kind: 'reset', fresh: true },
    });
  },

  lightUp(tileId) {
    const s = get();
    const tile = s.session.board.tiles.find((t) => t.id === tileId);
    const board = lightUpTile(s.session.board, tileId);
    if (!board || !tile) return false;
    // Not undoable: the power is spent, and undo must never refill it.
    set({ session: { ...s.session, board, undo: null }, ...track(s, [{ type: 'aurora' }]), transition: { seq: s.transition.seq + 1, kind: 'blast', tile } });
    return true;
  },

  refreshMissions(today) {
    const s = get();
    const missions = missionsToday(s.missions, today);
    if (missions !== s.missions) set({ missions });
  },

  dismissWin() {
    set({ winPending: false });
  },

  updateSettings(patch) {
    set((s) => ({ settings: { ...s.settings, ...patch } }));
  },

  updateOnboarding(patch) {
    set((s) => ({ onboarding: { ...s.onboarding, ...patch } }));
  },

  resetStats() {
    // Best score restarts from the game on the board, so it is never below the visible score.
    set((s) => ({ stats: { ...emptyStats(), bestScore: s.session.board.score, largestTile: 0 } }));
  },

  loadSession(session, stats) {
    set((s) => ({
      session,
      stats: { ...s.stats, ...stats },
      winPending: false,
      transition: { seq: s.transition.seq + 1, kind: 'reset', fresh: true },
    }));
  },
}));

// Persistence: every committed change is queued; the writer keeps only the latest snapshot.
useAppStore.subscribe((state, prev) => {
  if (!state.hydrated) return;
  // The classic game is saved whether it is on the board or parked behind the daily.
  const classic = state.mode === 'daily' ? state.parked : state.session;
  const prevClassic = prev.mode === 'daily' ? prev.parked : prev.session;
  if (classic && classic !== prevClassic) writers.session.save(classic);
  const finishedToday = state.mode === 'daily' && state.daily.last?.key === dailyKeyOf(state.session);
  const dailySession = state.mode === 'daily' && !finishedToday ? state.session : state.daily.session;
  if (state.daily !== prev.daily || (state.mode === 'daily' && state.session !== prev.session)) writers.daily.save({ ...state.daily, session: dailySession });
  if (state.stats !== prev.stats) writers.stats.save(state.stats);
  if (state.settings !== prev.settings) writers.settings.save(state.settings);
  if (state.onboarding !== prev.onboarding) writers.onboarding.save(state.onboarding);
  if (state.missions !== prev.missions) writers.missions.save(state.missions);
});

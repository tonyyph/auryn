import { SKIN_IDS, type SkinId } from '../theme/skins';
import { AURORA_MAX, parseChallenge, type Challenge, dailyKeyOf, missionById, type MissionsState, dayNumber, emptyStats, type Board, type DailyResult, type Session, type Stats, type Tile } from '../engine';

export const SCHEMA_VERSION = 1;

export interface Envelope<T> {
  v: number;
  data: T;
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isNat = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0;
const isPow2 = (x: unknown): x is number => isNat(x) && x >= 2 && (x & (x - 1)) === 0;

/** Opens a versioned envelope. Unknown versions are treated as missing data. */
export function unwrap(raw: string | null): unknown {
  if (!raw) return undefined;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isObj(parsed) || parsed.v !== SCHEMA_VERSION) return undefined;
    return parsed.data;
  } catch {
    return undefined;
  }
}

export const wrap = <T>(data: T) => JSON.stringify({ v: SCHEMA_VERSION, data } satisfies Envelope<T>);

export function parseBoard(x: unknown): Board | null {
  if (!isObj(x) || x.size !== 4 || !Array.isArray(x.tiles)) return null;
  if (!isNat(x.score) || !isNat(x.moves) || !isNat(x.nextId)) return null;
  const size = x.size;
  const ids = new Set<number>();
  const cells = new Set<number>();
  const tiles: Tile[] = [];
  for (const t of x.tiles) {
    if (!isObj(t) || !isNat(t.id) || !isPow2(t.value) || !isNat(t.row) || !isNat(t.col)) return null;
    if (t.row >= size || t.col >= size || t.id >= x.nextId) return null;
    const cell = t.row * size + t.col;
    if (ids.has(t.id) || cells.has(cell)) return null;
    ids.add(t.id);
    cells.add(cell);
    tiles.push({ id: t.id, value: t.value, row: t.row, col: t.col });
  }
  if (tiles.length === 0) return null;
  // Boards saved before the aurora meter have no charge: they simply start empty.
  return { size, tiles, score: x.score, moves: x.moves, nextId: x.nextId, ...(isNat(x.charge) ? { charge: Math.min(AURORA_MAX, x.charge) } : {}) };
}

/** A session is all-or-nothing: if any part is corrupt we start a fresh game. */
export function parseSession(x: unknown): Session | null {
  if (!isObj(x) || typeof x.gameId !== 'string') return null;
  const board = parseBoard(x.board);
  if (!board) return null;
  // A broken undo snapshot only costs the undo, not the game.
  const undo = x.undo == null ? null : parseBoard(x.undo);
  const flag = (k: string) => x[k] === true;
  return {
    gameId: x.gameId,
    board,
    undo: undo && undo.nextId <= board.nextId ? undo : null,
    celebrated: flag('celebrated'),
    finishCounted: flag('finishCounted'),
    winCounted: flag('winCounted'),
    // Missing → assume the current score was already the best, so no false "new best".
    bestAtStart: isNat(x.bestAtStart) ? x.bestAtStart : board.score,
  };
}

/** Stats recover field by field: one bad number does not wipe the rest. */
export function parseStats(x: unknown): Stats {
  const base = emptyStats();
  if (!isObj(x)) return base;
  const out = { ...base };
  for (const k of Object.keys(base) as (keyof Stats)[]) {
    const v = x[k];
    if (isNat(v)) out[k] = v;
  }
  return out;
}

export type Language = 'en' | 'vi';

export interface Settings {
  sound: boolean;
  haptics: boolean;
  /** A local reminder for the daily challenge. Only on once the system allowed notifications. */
  reminders: boolean;
  /** The player's own choice; the system setting is applied on top and cannot be overridden. */
  reduceMotion: boolean;
  language: Language;
  /** Shows a four-way pad under the board for players who prefer buttons to swipes. */
  directionPad: boolean;
  /** The look: materials only, never rules or layout. */
  theme: SkinId;
}

export const defaultSettings = (language: Language): Settings => ({
  sound: true,
  haptics: true,
  reminders: false,
  reduceMotion: false,
  language,
  directionPad: false,
  theme: 'arcade',
});

export function parseSettings(x: unknown, fallbackLanguage: Language): Settings {
  const base = defaultSettings(fallbackLanguage);
  if (!isObj(x)) return base;
  const bool = (k: keyof Settings) => (typeof x[k] === 'boolean' ? (x[k] as boolean) : (base[k] as boolean));
  return {
    sound: bool('sound'),
    haptics: bool('haptics'),
    reminders: bool('reminders'),
    reduceMotion: bool('reduceMotion'),
    directionPad: bool('directionPad'),
    language: x.language === 'en' || x.language === 'vi' ? x.language : base.language,
    theme: SKIN_IDS.includes(x.theme as SkinId) ? (x.theme as SkinId) : base.theme,
  };
}

/** One-time onboarding marks. */
export interface Onboarding {
  /** Valid moves seen with the swipe hint visible; the hint retires after a few. */
  hintMoves: number;
  /** The daily result has offered the reminder once; it doesn't ask again. */
  reminderAsked: boolean;
  /** When the store review prompt was last requested (epoch ms), 0 for never. */
  reviewAskedAt: number;
  /** The one-time notice that the app icon follows the theme has been shown. */
  iconNoticeShown: boolean;
}

export const emptyOnboarding = (): Onboarding => ({ hintMoves: 0, reminderAsked: false, reviewAskedAt: 0, iconNoticeShown: false });

export function parseOnboarding(x: unknown): Onboarding {
  if (!isObj(x)) return emptyOnboarding();
  return {
    hintMoves: isNat(x.hintMoves) ? x.hintMoves : 0,
    reminderAsked: x.reminderAsked === true,
    reviewAskedAt: isNat(x.reviewAskedAt) ? x.reviewAskedAt : 0,
    iconNoticeShown: x.iconNoticeShown === true,
  };
}

/** Daily challenge progress, kept apart from the classic game and its statistics. */
export interface DailyState {
  /** The day's game in progress (only while not finished). */
  session: Session | null;
  /** The most recently finished day: today's result, and the source of the streak. */
  last: DailyResult | null;
  /** Best daily score ever. */
  best: number;
  /** Longest streak ever reached. */
  longest: number;
  /** Days finished, all time. */
  played: number;
  /** A friend's score to beat on that day's board, from a challenge link. */
  rival: Challenge | null;
}

export const emptyDaily = (): DailyState => ({ session: null, last: null, best: 0, longest: 0, played: 0, rival: null });

const isKey = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);

function parseDailyResult(x: unknown): DailyResult | null {
  if (!isObj(x) || !isKey(x.key) || !isNat(x.score) || !isNat(x.top) || !isNat(x.moves) || !isNat(x.streak)) return null;
  if (!Array.isArray(x.grid) || x.grid.length !== 16 || !x.grid.every((v) => v === 0 || isPow2(v))) return null;
  return { key: x.key, day: dayNumber(x.key), score: x.score, top: x.top, moves: x.moves, grid: x.grid as number[], streak: Math.max(1, x.streak) };
}

export function parseDaily(x: unknown): DailyState {
  if (!isObj(x)) return emptyDaily();
  const session = parseSession(x.session);
  const last = parseDailyResult(x.last);
  return {
    // Only a daily game belongs here.
    session: session && dailyKeyOf(session) ? session : null,
    last,
    best: isNat(x.best) ? x.best : 0,
    // Saves from before these totals existed: the last result is the best evidence there is.
    longest: Math.max(isNat(x.longest) ? x.longest : 0, last?.streak ?? 0),
    played: Math.max(isNat(x.played) ? x.played : 0, last ? 1 : 0),
    rival: isObj(x.rival) ? parseChallenge({ d: x.rival.key, s: x.rival.score, t: x.rival.top }) : null,
  };
}

/** Today's missions. Anything unknown or malformed is dropped; the store refills for today. */
export function parseMissions(x: unknown): MissionsState | null {
  if (!isObj(x) || !isKey(x.key) || !Array.isArray(x.ids) || !isObj(x.progress)) return null;
  const ids = x.ids.filter((id): id is string => typeof id === 'string' && missionById(id) !== undefined);
  if (ids.length === 0) return null;
  const progress: Record<string, number> = {};
  for (const id of ids) {
    const v = (x.progress as Record<string, unknown>)[id];
    if (isNat(v)) progress[id] = v;
  }
  return { key: x.key, ids, progress };
}

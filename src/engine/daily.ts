import { maxTile, newBoard } from './board';
import { seededRng } from './rng';
import type { Session } from './session';
import type { Board, Rng } from './types';

/**
 * Daily challenge: one board per calendar day, the same for every player.
 *
 * Fairness comes from two seeds: the starting board is drawn from the day's seed, and the
 * tile spawned after the N-th move is drawn from (day, N). Two players who make the same
 * moves always see the same tiles, whatever order they took breaks in.
 */

/** Day #1. */
export const DAILY_EPOCH = '2026-11-28';
const GAME_PREFIX = 'daily-';

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar day as YYYY-MM-DD: the challenge rolls over at the player's midnight. */
export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const toUtcDay = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
};

export const dayNumber = (key: string) => toUtcDay(key) - toUtcDay(DAILY_EPOCH) + 1;

export function previousKey(key: string): string {
  const d = new Date((toUtcDay(key) - 1) * 86400000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** FNV-1a: a stable 32-bit hash, identical on every device. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export const dailySeed = (key: string) => hash(`auryn-daily:${key}`);

/** The rng for the spawn that follows move number `moves` (0-based) on day `key`. */
export const dailyRng = (key: string, moves: number): Rng => seededRng(hash(`auryn-daily:${key}:${moves}`));

export function newDailySession(key: string, bestAtStart: number): Session {
  return {
    gameId: `${GAME_PREFIX}${key}`,
    board: newBoard(seededRng(dailySeed(key))),
    undo: null,
    celebrated: false,
    finishCounted: false,
    winCounted: false,
    bestAtStart,
  };
}

/** The day a session belongs to, or null for a classic game. */
export function dailyKeyOf(session: Session): string | null {
  return session.gameId.startsWith(GAME_PREFIX) ? session.gameId.slice(GAME_PREFIX.length) : null;
}

export interface DailyResult {
  key: string;
  day: number;
  score: number;
  top: number;
  moves: number;
  /** Final board, row by row; 0 = empty. */
  grid: number[];
  /** Consecutive days finished, including this one. */
  streak: number;
}

export function dailyResultOf(key: string, board: Board, streak: number): DailyResult {
  const grid = Array.from({ length: board.size * board.size }, () => 0);
  for (const t of board.tiles) grid[t.row * board.size + t.col] = t.value;
  return { key, day: dayNumber(key), score: board.score, top: maxTile(board), moves: board.moves, grid, streak };
}

/** Streak after finishing `key`, given the last finished result. */
export function nextStreak(last: Pick<DailyResult, 'key' | 'streak'> | null, key: string): number {
  if (!last) return 1;
  if (last.key === key) return last.streak;
  return last.key === previousKey(key) ? last.streak + 1 : 1;
}

/** The streak still alive on `today`: finished today or yesterday, else 0. */
export function currentStreak(last: Pick<DailyResult, 'key' | 'streak'> | null, today: string): number {
  return last && (last.key === today || last.key === previousKey(today)) ? last.streak : 0;
}

/** One emoji per cell, by tile colour family: slate, emerald/ice, violet, gold, beyond. */
export function cellEmoji(value: number): string {
  if (value === 0) return '⬛';
  if (value <= 16) return '🟦';
  if (value <= 128) return '🟩';
  if (value <= 1024) return '🟪';
  if (value === 2048) return '🟨';
  return '🟧';
}

export function shareGrid(grid: readonly number[], size = 4): string {
  const rows: string[] = [];
  for (let r = 0; r < size; r++) rows.push(grid.slice(r * size, r * size + size).map(cellEmoji).join(''));
  return rows.join('\n');
}

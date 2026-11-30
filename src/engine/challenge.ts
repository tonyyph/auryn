import { dayNumber, type DailyResult } from './daily';

/**
 * A friend's daily result, carried in a link: "I scored S on day D, beat it". The daily board
 * is the same for everyone, so the day, the score and the top tile are all a challenge needs.
 * Nothing in it is trusted beyond being well-formed; it only sets a target to beat.
 */
export interface Challenge {
  key: string;
  score: number;
  top: number;
}

const MAX_SCORE = 10_000_000;
const isKey = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(`${x}T00:00:00Z`));
const nat = (x: unknown) => (typeof x === 'string' && /^\d{1,8}$/.test(x) ? Number(x) : typeof x === 'number' && Number.isInteger(x) && x >= 0 ? x : NaN);
const pow2 = (n: number) => n >= 2 && n <= 131072 && (n & (n - 1)) === 0;

/** From link parameters (`d`, `s`, `t`) or a saved value. Null when anything is off. */
export function parseChallenge(x: { d?: unknown; s?: unknown; t?: unknown } | null | undefined): Challenge | null {
  if (!x || !isKey(x.d) || dayNumber(x.d) < 1) return null;
  const score = nat(x.s);
  const top = nat(x.t);
  if (!(score >= 0 && score <= MAX_SCORE) || !pow2(top)) return null;
  return { key: x.d, score, top };
}

export const challengeOf = (r: Pick<DailyResult, 'key' | 'score' | 'top'>): Challenge => ({ key: r.key, score: r.score, top: r.top });

/** The web path of a challenge; the page there opens the app or points to the store. */
export const challengePath = (c: Challenge) => `/c/${c.key}?s=${c.score}&t=${c.top}`;

/** The in-app route a challenge opens (also the `auryn://` link the web page hands over). */
export const challengeQuery = (c: Challenge) => `d=${c.key}&s=${c.score}&t=${c.top}`;

/**
 * Where the player stands with a challenge today:
 * - open: today's board, not finished yet (maybe started).
 * - played: today's board, already finished: compare.
 * - past / future: another day's board (time zones can put a friend a day ahead).
 */
export type ChallengeStatus = 'open' | 'played' | 'past' | 'future';

export function challengeStatus(c: Challenge, today: string, last: Pick<DailyResult, 'key'> | null): ChallengeStatus {
  if (c.key < today) return 'past';
  if (c.key > today) return 'future';
  return last?.key === today ? 'played' : 'open';
}

export type Versus = 'win' | 'lose' | 'tie';
export const versus = (mine: number, theirs: number): Versus => (mine > theirs ? 'win' : mine < theirs ? 'lose' : 'tie');

import { maxTile, shareGrid, type Board, type DailyResult } from '../engine';
import { formatNumber, type Strings } from '../i18n';
import type { Language } from '../persistence/schema';

/** Everything a share card and its message need, independent of where sharing started. */
export interface ShareData {
  kind: 'daily' | 'milestone' | 'newBest' | 'run';
  score: number;
  top: number;
  /** Final board, row by row; 0 = empty. */
  grid: number[];
  day?: number;
  streak?: number;
}

export function gridOf(board: Board): number[] {
  const grid = Array.from({ length: board.size * board.size }, () => 0);
  for (const t of board.tiles) grid[t.row * board.size + t.col] = t.value;
  return grid;
}

export const shareFromDaily = (r: DailyResult): ShareData => ({ kind: 'daily', score: r.score, top: r.top, grid: r.grid, day: r.day, streak: r.streak });

export function shareFromBoard(board: Board, kind: Exclude<ShareData['kind'], 'daily'>): ShareData {
  return { kind, score: board.score, top: maxTile(board), grid: gridOf(board) };
}

/** The message that travels with the image (or alone, as text). Dailies carry a spoiler-free colour grid. */
export function shareMessage(t: Strings, lang: Language, d: ShareData): string {
  const score = formatNumber(d.score, lang);
  const top = formatNumber(d.top, lang);
  return d.kind === 'daily' ? t.share.textDaily(d.day ?? 1, score, top, d.streak ?? 1, shareGrid(d.grid)) : t.share.textGame(score, top);
}

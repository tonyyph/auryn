import type { Board, Merge } from './types';

/**
 * The aurora meter: Auryn's one twist on the classic rules.
 *
 * Every merge that makes an 8 or more adds one charge, and a swipe that lands two or more
 * merges adds one more. A full meter lets the player "light up" any one tile: it is removed
 * from the board, nothing spawns, the score is unchanged and the meter empties.
 *
 * The charge lives on the board, so undo takes it back together with the move, and a locked
 * board with a full meter is not game over yet.
 */
export const AURORA_MAX = 20;

export function auroraGain(merges: readonly Pick<Merge, 'value'>[]): number {
  const strong = merges.filter((m) => m.value >= 8).length;
  return strong + (merges.length >= 2 ? 1 : 0);
}

export const chargeOf = (board: Board) => board.charge ?? 0;

export const auroraReady = (board: Board) => chargeOf(board) >= AURORA_MAX;

export const chargeAfter = (board: Board, merges: readonly Pick<Merge, 'value'>[]) => Math.min(AURORA_MAX, chargeOf(board) + auroraGain(merges));

/** Removes one tile using a full meter. Null when not allowed. */
export function lightUp(board: Board, tileId: number): Board | null {
  if (!auroraReady(board) || board.tiles.length < 2) return null;
  if (!board.tiles.some((t) => t.id === tileId)) return null;
  return { ...board, tiles: board.tiles.filter((t) => t.id !== tileId), charge: 0 };
}

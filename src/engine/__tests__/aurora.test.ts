import { AURORA_MAX, auroraGain, auroraReady, lightUp } from '../aurora';
import { boardFromValues, isGameOver, move } from '../board';
import { scriptedRng } from '../rng';
import { emptyStats, newSession, playMove, undoMove } from '../session';

const rng = () => scriptedRng([0, 0.5]);

describe('aurora meter', () => {
  it('charges for merges of 8 and up, with a bonus for a multi-merge swipe', () => {
    expect(auroraGain([{ value: 4 }])).toBe(0);
    expect(auroraGain([{ value: 8 }])).toBe(1);
    expect(auroraGain([{ value: 8 }, { value: 16 }])).toBe(3);
    expect(auroraGain([{ value: 4 }, { value: 4 }])).toBe(1);
  });

  it('fills through moves and stops at the top', () => {
    const b = boardFromValues(
      [
        [4, 4, 8, 8],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ],
      { charge: AURORA_MAX - 1 },
    );
    const r = move(b, 'left', rng());
    expect(r.after.charge).toBe(AURORA_MAX);
  });

  it('undo takes the charge back with the board', () => {
    const s0 = { ...newSession(rng()), board: boardFromValues([
      [8, 8, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ]) };
    const played = playMove(s0, emptyStats(), 'left', rng());
    expect(played.session.board.charge).toBe(1);
    expect(undoMove(played.session, played.stats).session.board.charge ?? 0).toBe(0);
  });

  it('lights up one tile: it is removed, the meter empties, nothing spawns', () => {
    const b = boardFromValues(
      [
        [2, 4, 2, 4],
        [4, 2, 4, 2],
        [2, 4, 2, 4],
        [4, 2, 4, 2],
      ],
      { charge: AURORA_MAX },
    );
    expect(auroraReady(b)).toBe(true);
    // A locked board with a full meter is not over: the player can still clear a tile.
    expect(isGameOver(b)).toBe(false);
    const target = b.tiles[5];
    const after = lightUp(b, target.id);
    expect(after).not.toBeNull();
    expect(after!.tiles).toHaveLength(15);
    expect(after!.tiles.find((t) => t.id === target.id)).toBeUndefined();
    expect(after!.charge).toBe(0);
    expect(after!.score).toBe(b.score);
    expect(isGameOver(after!)).toBe(false);
  });

  it('refuses without a full meter, for a missing tile, or for the last tile', () => {
    const b = boardFromValues([
      [2, 0, 0, 0],
      [0, 4, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ]);
    expect(lightUp(b, b.tiles[0].id)).toBeNull();
    const full = { ...b, charge: AURORA_MAX };
    expect(lightUp(full, 999)).toBeNull();
    const single = { ...full, tiles: [full.tiles[0]] };
    expect(lightUp(single, full.tiles[0].id)).toBeNull();
  });
});

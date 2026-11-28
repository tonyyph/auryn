import { maxTile } from '../board';
import { DAILY_EPOCH, dailyKeyOf, dailyResultOf, dailyRng, dateKey, dayNumber, newDailySession, nextStreak, previousKey, shareGrid } from '../daily';
import { emptyStats, playMove } from '../session';

describe('daily challenge', () => {
  it('formats local calendar days and numbers them from the epoch', () => {
    expect(dateKey(new Date(2026, 10, 28, 23, 59))).toBe('2026-11-28');
    expect(dateKey(new Date(2027, 0, 5))).toBe('2027-01-05');
    expect(dayNumber(DAILY_EPOCH)).toBe(1);
    expect(dayNumber('2026-11-29')).toBe(2);
    expect(dayNumber('2027-11-28')).toBe(366);
    expect(previousKey('2027-01-01')).toBe('2026-12-31');
  });

  it('gives everyone the same starting board for a day, and a different one the next day', () => {
    const a = newDailySession('2026-12-03', 0);
    const b = newDailySession('2026-12-03', 0);
    const c = newDailySession('2026-12-04', 0);
    expect(a.board).toEqual(b.board);
    expect(a.board).not.toEqual(c.board);
    expect(dailyKeyOf(a)).toBe('2026-12-03');
    expect(dailyKeyOf({ ...a, gameId: 'classic-1' })).toBeNull();
  });

  it('spawns the same tile for the same move index, so equal play gives equal boards', () => {
    const play = () => {
      let s = newDailySession('2026-12-03', 0);
      for (const d of ['left', 'up', 'right', 'down', 'left', 'up'] as const) {
        s = playMove(s, emptyStats(), d, dailyRng('2026-12-03', s.board.moves)).session;
      }
      return s.board;
    };
    expect(play()).toEqual(play());
  });

  it('summarises a finished board', () => {
    const s = newDailySession('2026-12-03', 0);
    const r = dailyResultOf('2026-12-03', s.board, 4);
    expect(r.day).toBe(dayNumber('2026-12-03'));
    expect(r.top).toBe(maxTile(s.board));
    expect(r.grid).toHaveLength(16);
    expect(r.grid.filter((v) => v > 0)).toHaveLength(s.board.tiles.length);
    expect(r.streak).toBe(4);
  });

  it('continues a streak only from yesterday', () => {
    expect(nextStreak(null, '2026-12-03')).toBe(1);
    expect(nextStreak({ key: '2026-12-02', streak: 3 }, '2026-12-03')).toBe(4);
    expect(nextStreak({ key: '2026-12-01', streak: 3 }, '2026-12-03')).toBe(1);
    // Already counted today: no double count.
    expect(nextStreak({ key: '2026-12-03', streak: 5 }, '2026-12-03')).toBe(5);
  });

  it('draws the board as a colour grid for text sharing', () => {
    const grid = [0, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 0, 0, 0];
    expect(shareGrid(grid)).toBe('⬛🟦🟦🟦\n🟦🟩🟩🟩\n🟪🟪🟪🟨\n🟧⬛⬛⬛');
  });
});

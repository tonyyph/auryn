import { dailyKeyOf, isGameOver, seededRng, type Board } from '../../engine';
import { setRng, useAppStore } from '../appStore';
import { emptyDaily } from '../../persistence/schema';

jest.mock('../../persistence/storage', () => ({
  loadAll: jest.fn(),
  writers: new Proxy({}, { get: () => ({ save: jest.fn(), flush: jest.fn() }) }),
}));

const TODAY = '2026-12-03';

/** A board one move from game over: sliding right leaves one cell whose 2 or 4 has no partner. */
const lockedSoon: Board = {
  size: 4,
  score: 500,
  moves: 40,
  nextId: 20,
  tiles: [
    [4, 2, 4, 2],
    [2, 4, 2, 4],
    [8, 32, 64, 32],
    [8, 16, 8, 0],
  ].flatMap((row, r) => row.flatMap((v, c) => (v ? [{ id: r * 4 + c + 1, value: v, row: r, col: c }] : []))),
};

describe('daily mode in the store', () => {
  beforeEach(() => {
    setRng(seededRng(1));
    useAppStore.getState().newGame();
    useAppStore.setState({ mode: 'classic', parked: null, daily: emptyDaily() });
  });

  it('parks the classic game, plays the daily, and brings the classic game back intact', () => {
    const classic = useAppStore.getState().session;
    const stats = useAppStore.getState().stats;
    expect(useAppStore.getState().enterDaily(TODAY)).toBe(true);
    const s = useAppStore.getState();
    expect(s.mode).toBe('daily');
    expect(s.parked).toBe(classic);
    expect(dailyKeyOf(s.session)).toBe(TODAY);

    for (const d of ['left', 'up', 'right', 'down'] as const) useAppStore.getState().move(d);
    expect(useAppStore.getState().session.undo).toBeNull();
    expect(useAppStore.getState().stats).toBe(stats);
    const played = useAppStore.getState().session;

    useAppStore.getState().leaveDaily();
    expect(useAppStore.getState().session).toBe(classic);
    expect(useAppStore.getState().daily.session).toBe(played);

    // Coming back resumes the same run.
    useAppStore.getState().enterDaily(TODAY);
    expect(useAppStore.getState().session).toBe(played);
  });

  it('records the result and streak at game over, then refuses a second run that day', () => {
    useAppStore.getState().enterDaily(TODAY);
    useAppStore.setState((s) => ({ session: { ...s.session, board: lockedSoon }, daily: { ...s.daily, last: { key: '2026-12-02', day: 6, score: 1, top: 2, moves: 1, grid: Array(16).fill(0), streak: 2 } } }));
    useAppStore.getState().setRival({ key: TODAY, score: 5, top: 4 });
    useAppStore.getState().move('right');
    const s = useAppStore.getState();
    expect(isGameOver(s.session.board)).toBe(true);
    expect(s.daily.last?.key).toBe(TODAY);
    expect(s.daily.last?.streak).toBe(3);
    expect(s.daily.longest).toBe(3);
    expect(s.daily.played).toBe(1);
    expect(s.daily.rival).toEqual({ key: TODAY, score: 5, top: 4 });
    expect(s.daily.best).toBe(s.session.board.score);

    useAppStore.getState().leaveDaily();
    expect(useAppStore.getState().daily.session).toBeNull();
    expect(useAppStore.getState().enterDaily(TODAY)).toBe(false);
  });

  it('blocks undo and restart during the daily', () => {
    useAppStore.getState().enterDaily(TODAY);
    useAppStore.getState().move('left');
    const before = useAppStore.getState().session;
    useAppStore.getState().undo();
    useAppStore.getState().newGame();
    expect(useAppStore.getState().session).toBe(before);
  });
});

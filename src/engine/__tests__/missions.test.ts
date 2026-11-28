import { boardFromValues, move } from '../board';
import { isDone, missionById, missionsFor, missionsToday, trackMissions, type MissionsState } from '../missions';
import { scriptedRng } from '../rng';

const custom = (ids: string[]): MissionsState => ({ key: '2026-12-03', ids, progress: {} });

describe('daily missions', () => {
  it('picks the same three missions of different kinds for a given day', () => {
    const a = missionsFor('2026-12-03');
    expect(a).toEqual(missionsFor('2026-12-03'));
    expect(a.ids).toHaveLength(3);
    expect(new Set(a.ids.map((id) => missionById(id)!.kind)).size).toBe(3);
    // Over a month, days do not all share one set.
    const sets = new Set(Array.from({ length: 30 }, (_, i) => missionsFor(`2026-12-${String(i + 1).padStart(2, '0')}`).ids.join()));
    expect(sets.size).toBeGreaterThan(5);
  });

  it('keeps today and replaces yesterday', () => {
    const today = { ...missionsFor('2026-12-03'), progress: { x: 1 } };
    expect(missionsToday(today, '2026-12-03')).toBe(today);
    expect(missionsToday(today, '2026-12-04').key).toBe('2026-12-04');
  });

  it('tracks tiles, combos, score and merge counts from moves', () => {
    const b = boardFromValues(
      [
        [128, 128, 2, 2],
        [4, 4, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ],
      { score: 9000 },
    );
    const result = move(b, 'left', scriptedRng([0, 0.5]));
    const { state, completed } = trackMissions(custom(['tile256', 'combo3', 'score10k', 'merges100']), { type: 'move', result });
    expect(state.progress.tile256).toBe(256);
    expect(state.progress.combo3).toBe(3);
    expect(state.progress.score10k).toBe(9000 + 256 + 4 + 8);
    expect(state.progress.merges100).toBe(3);
    expect(completed.sort()).toEqual(['combo3', 'tile256']);
    expect(isDone(state, 'tile256')).toBe(true);
  });

  it('completes event missions once and never reports them again', () => {
    let s = custom(['daily', 'aurora']);
    const first = trackMissions(s, { type: 'aurora' });
    expect(first.completed).toEqual(['aurora']);
    s = first.state;
    expect(trackMissions(s, { type: 'aurora' }).completed).toEqual([]);
    expect(trackMissions(s, { type: 'daily' }).completed).toEqual(['daily']);
  });
});

import { emptyStats } from '../../engine';
import { emptyDaily, emptyOnboarding } from '../../persistence/schema';
import { REVIEW_GAP_MS, shouldAskForReview } from '../review';

const NOW = Date.UTC(2026, 11, 1);
const base = { stats: emptyStats(), daily: emptyDaily(), onboarding: emptyOnboarding() };
const result = (streak: number) => ({ key: '2026-12-01', day: 4, score: 1, top: 2, moves: 1, grid: Array(16).fill(0), streak });

describe('shouldAskForReview', () => {
  it('asks after 2048 even early on', () => {
    expect(shouldAskForReview('milestone', base, NOW)).toBe(true);
  });

  it('a new best only counts after a few runs', () => {
    expect(shouldAskForReview('newBest', { ...base, stats: { ...emptyStats(), gamesFinished: 1 } }, NOW)).toBe(false);
    expect(shouldAskForReview('newBest', { ...base, stats: { ...emptyStats(), gamesFinished: 3 } }, NOW)).toBe(true);
  });

  it('a streak counts from three days', () => {
    expect(shouldAskForReview('streak', { ...base, daily: { ...emptyDaily(), last: result(2) } }, NOW)).toBe(false);
    expect(shouldAskForReview('streak', { ...base, daily: { ...emptyDaily(), last: result(3) } }, NOW)).toBe(true);
  });

  it('waits months between requests', () => {
    const asked = (at: number) => ({ ...base, onboarding: { ...emptyOnboarding(), reviewAskedAt: at } });
    expect(shouldAskForReview('milestone', asked(NOW - 10 * 86400000), NOW)).toBe(false);
    expect(shouldAskForReview('milestone', asked(NOW - REVIEW_GAP_MS - 1), NOW)).toBe(true);
  });
});

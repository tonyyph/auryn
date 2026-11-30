import { challengePath, challengeQuery, challengeStatus, parseChallenge, versus } from '../challenge';

describe('parseChallenge', () => {
  it('reads link parameters', () => {
    expect(parseChallenge({ d: '2026-12-01', s: '1234', t: '128' })).toEqual({ key: '2026-12-01', score: 1234, top: 128 });
  });

  it('rejects anything malformed', () => {
    expect(parseChallenge({ d: '2026-13-45', s: '1', t: '2' })).toBeNull();
    expect(parseChallenge({ d: '2020-01-01', s: '1', t: '2' })).toBeNull(); // before day #1
    expect(parseChallenge({ d: '2026-12-01', s: '-5', t: '2' })).toBeNull();
    expect(parseChallenge({ d: '2026-12-01', s: '12', t: '3' })).toBeNull();
    expect(parseChallenge({ d: '2026-12-01', s: '99999999999', t: '2' })).toBeNull();
    expect(parseChallenge({ d: '2026-12-01' })).toBeNull();
    expect(parseChallenge(null)).toBeNull();
  });

  it('round-trips through the link', () => {
    const c = { key: '2026-12-01', score: 2048, top: 256 };
    expect(challengePath(c)).toBe('/c/2026-12-01?s=2048&t=256');
    const q = Object.fromEntries(new URLSearchParams(challengeQuery(c)));
    expect(parseChallenge(q)).toEqual(c);
  });
});

describe('challengeStatus', () => {
  const c = { key: '2026-12-01', score: 10, top: 4 };
  it('is open today until finished, then played', () => {
    expect(challengeStatus(c, '2026-12-01', null)).toBe('open');
    expect(challengeStatus(c, '2026-12-01', { key: '2026-11-30' })).toBe('open');
    expect(challengeStatus(c, '2026-12-01', { key: '2026-12-01' })).toBe('played');
  });
  it('another day is past or future', () => {
    expect(challengeStatus(c, '2026-12-02', null)).toBe('past');
    expect(challengeStatus(c, '2026-11-30', null)).toBe('future');
  });
});

it('versus', () => {
  expect(versus(5, 3)).toBe('win');
  expect(versus(3, 5)).toBe('lose');
  expect(versus(4, 4)).toBe('tie');
});

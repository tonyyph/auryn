import { en } from '../../i18n/en';
import { planReminders, REMINDER_DAYS, REMINDER_HOUR } from '../reminders';

const t = en.reminder;
const at = (y: number, m: number, d: number, h: number) => new Date(y, m - 1, d, h, 0, 0, 0);

describe('planReminders', () => {
  it('names a live streak today, then falls back to the plain invite', () => {
    const plan = planReminders(at(2026, 12, 1, 9), { key: '2026-11-30', streak: 4 }, t);
    expect(plan).toHaveLength(REMINDER_DAYS);
    expect(plan[0].date).toEqual(at(2026, 12, 1, REMINDER_HOUR));
    expect(plan[0].title).toBe(t.streakTitle(4));
    // Tomorrow the streak is already gone unless today gets played (then this is re-planned).
    expect(plan[1].title).toBe(t.title(5));
    expect(plan[2].date).toEqual(at(2026, 12, 3, REMINDER_HOUR));
  });

  it('skips today once it is finished and carries the streak into tomorrow', () => {
    const plan = planReminders(at(2026, 12, 1, 9), { key: '2026-12-01', streak: 5 }, t);
    expect(plan[0].date).toEqual(at(2026, 12, 2, REMINDER_HOUR));
    expect(plan[0].title).toBe(t.streakTitle(5));
    expect(plan[1].title).toBe(t.title(6));
    expect(plan).toHaveLength(REMINDER_DAYS);
  });

  it('skips a reminder time that has already passed', () => {
    const plan = planReminders(at(2026, 12, 1, 21), null, t);
    expect(plan[0].date).toEqual(at(2026, 12, 2, REMINDER_HOUR));
    expect(plan.map((r) => r.title)).toEqual([t.title(5), t.title(6), t.title(7)]);
  });

  it('a broken streak is never named', () => {
    const plan = planReminders(at(2026, 12, 5, 9), { key: '2026-12-01', streak: 9 }, t);
    expect(plan.some((r) => r.title === t.streakTitle(9))).toBe(false);
  });
});

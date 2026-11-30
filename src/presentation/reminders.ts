import { currentStreak, dateKey, dayNumber, type DailyResult } from '../engine';
import type { Strings } from '../i18n/en';

/** Local time of the reminder: early evening, when a day's run is still easy to fit in. */
export const REMINDER_HOUR = 19;
/** How many future days are scheduled at once. A lapsed player gets a few nudges, then silence. */
export const REMINDER_DAYS = 3;

export interface PlannedReminder {
  date: Date;
  title: string;
  body: string;
}

const at = (now: Date, daysAhead: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysAhead, REMINDER_HOUR, 0, 0, 0);

/**
 * The reminders to have scheduled right now, re-planned whenever the daily result changes, the
 * app goes to the background or the language changes. Nothing for a day already finished or a
 * time already passed. A streak that is still alive on that day is named in the title.
 */
export function planReminders(now: Date, last: Pick<DailyResult, 'key' | 'streak'> | null, t: Strings['reminder']): PlannedReminder[] {
  const today = dateKey(now);
  const plan: PlannedReminder[] = [];
  for (let d = 0; d <= REMINDER_DAYS && plan.length < REMINDER_DAYS; d++) {
    const date = at(now, d);
    const key = dateKey(date);
    if (date.getTime() <= now.getTime()) continue;
    if (last?.key === key) continue;
    // Only today's and tomorrow's reminder can still find the streak alive.
    const streak = d === 0 ? currentStreak(last, today) : d === 1 && last?.key === today ? last.streak : 0;
    plan.push(
      streak > 0
        ? { date, title: t.streakTitle(streak), body: t.streakBody }
        : { date, title: t.title(dayNumber(key)), body: t.body },
    );
  }
  return plan;
}

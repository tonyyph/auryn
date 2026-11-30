import * as StoreReview from 'expo-store-review';
import { Platform } from 'react-native';
import type { Stats } from '../engine';
import type { DailyState, Onboarding } from '../persistence/schema';
import { useAppStore } from '../state/appStore';

/**
 * The store's own rating prompt, asked for only right after a high point and never from a
 * button (Apple's and Google's rules). The system decides whether it actually appears and caps
 * it at a few times a year; on top of that we wait months between requests.
 */
export type ReviewMoment = 'newBest' | 'milestone' | 'streak';

export const REVIEW_GAP_MS = 120 * 24 * 60 * 60 * 1000;
/** Someone who has played this much has seen enough of the game to rate it. */
const MIN_RUNS = 3;
const MIN_STREAK = 3;

export function shouldAskForReview(moment: ReviewMoment, s: { stats: Stats; daily: DailyState; onboarding: Onboarding }, now: number): boolean {
  if (s.onboarding.reviewAskedAt > 0 && now - s.onboarding.reviewAskedAt < REVIEW_GAP_MS) return false;
  switch (moment) {
    case 'milestone':
      return true;
    case 'newBest':
      return s.stats.gamesFinished >= MIN_RUNS;
    case 'streak':
      return (s.daily.last?.streak ?? 0) >= MIN_STREAK;
  }
}

/** Call after the celebration has been closed, so the prompt doesn't land on top of it. */
export function maybeAskForReview(moment: ReviewMoment) {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return;
  const store = useAppStore.getState();
  const now = Date.now();
  if (!shouldAskForReview(moment, store, now)) return;
  StoreReview.isAvailableAsync()
    .then((ok) => {
      if (!ok) return;
      store.updateOnboarding({ reviewAskedAt: now });
      // A beat after the modal's exit animation.
      setTimeout(() => StoreReview.requestReview().catch(() => {}), 700);
    })
    .catch(() => {});
}

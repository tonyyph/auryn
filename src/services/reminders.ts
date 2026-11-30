import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { Platform } from 'react-native';
import { strings } from '../i18n';
import { planReminders } from '../presentation/reminders';
import { useAppStore } from '../state/appStore';

/**
 * Local reminders for the daily challenge. No server and no push token: the next few evenings
 * are scheduled on the device and re-planned whenever something they depend on changes.
 */
export const remindersSupported = Platform.OS === 'ios' || Platform.OS === 'android';

const CHANNEL = 'daily';
const REMINDER_KIND = 'daily-reminder';

// While the app is open the player can already see the daily: don't show a banner on top.
if (remindersSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

const allowed = (p: Notifications.NotificationPermissionsStatus) =>
  p.granted || p.ios?.status === IosAuthorizationStatus.PROVISIONAL;

/** Asks the system for permission (once; later calls just read it). True when allowed. */
async function requestPermission(): Promise<boolean> {
  if (!remindersSupported) return false;
  if (Platform.OS === 'android') {
    // Android 13+ only shows the permission prompt once a channel exists.
    const t = strings(useAppStore.getState().settings.language).reminder;
    await Notifications.setNotificationChannelAsync(CHANNEL, { name: t.channel, importance: AndroidImportance.DEFAULT });
  }
  const current = await Notifications.getPermissionsAsync();
  if (allowed(current)) return true;
  if (!current.canAskAgain) return false;
  return allowed(await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } }));
}

/** Turns the reminder on. False when the system refused (the caller can point to Settings). */
export async function enableReminders(): Promise<boolean> {
  const ok = await requestPermission().catch(() => false);
  const store = useAppStore.getState();
  store.updateOnboarding({ reminderAsked: true });
  if (ok) store.updateSettings({ reminders: true });
  return ok;
}

let chain: Promise<void> = Promise.resolve();

/** Replaces whatever is scheduled with the current plan. Serialized, so calls never interleave. */
export function syncReminders(): Promise<void> {
  if (!remindersSupported) return chain;
  chain = chain.then(run, run);
  return chain;
}

async function run() {
  try {
    const { settings, daily } = useAppStore.getState();
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!settings.reminders) return;
    // Permission can be withdrawn in system Settings at any time; then there's nothing to do.
    if (!allowed(await Notifications.getPermissionsAsync())) return;
    const t = strings(settings.language).reminder;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, { name: t.channel, importance: AndroidImportance.DEFAULT });
    }
    for (const r of planReminders(new Date(), daily.last, t)) {
      await Notifications.scheduleNotificationAsync({
        content: { title: r.title, body: r.body, sound: true, data: { kind: REMINDER_KIND } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.date, channelId: CHANNEL },
      });
    }
  } catch {
    // Reminders are a nicety; a failure here must never reach the game.
  }
}

/**
 * Calls `open` when the player taps a daily reminder: once for the tap that launched the app,
 * then for every later tap. Returns the unsubscribe.
 */
export function onReminderOpened(open: () => void): () => void {
  if (!remindersSupported) return () => {};
  const handle = (r: Notifications.NotificationResponse | null) => {
    if (r?.notification.request.content.data?.kind !== REMINDER_KIND) return;
    Notifications.clearLastNotificationResponse();
    open();
  };
  try {
    handle(Notifications.getLastNotificationResponse());
  } catch {
    // No launch response.
  }
  const sub = Notifications.addNotificationResponseReceivedListener(handle);
  return () => sub.remove();
}

let started = false;

/** After hydration: plan once, then again whenever the daily result, the switch or the language changes. */
export function startReminders() {
  if (!remindersSupported || started) return;
  started = true;
  void syncReminders();
  useAppStore.subscribe((s, prev) => {
    if (s.daily.last !== prev.daily.last || s.settings.reminders !== prev.settings.reminders || s.settings.language !== prev.settings.language) {
      void syncReminders();
    }
  });
}

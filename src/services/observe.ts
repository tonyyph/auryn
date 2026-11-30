import { requireOptionalNativeModule } from 'expo';

/**
 * Error reporting and startup metrics through Expo Observe.
 *
 * Importing `expo-observe` installs a global handler that records unhandled JavaScript errors,
 * and the native side records native crashes. Release builds only dispatch, and only when the
 * native module is in the binary: Expo Go and web don't have it, and there this is a no-op.
 */
type ObserveApi = (typeof import('expo-observe'))['Observe'];

function load(): ObserveApi | null {
  if (!requireOptionalNativeModule('ExpoObserve')) return null;
  try {
    // Required lazily: the package throws at import time when the native module is missing.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require('expo-observe') as typeof import('expo-observe')).Observe;
  } catch {
    return null;
  }
}

const observe = load();

/** Records an error the app caught (an error boundary, a failed load). Never throws. */
export function reportError(error: unknown) {
  try {
    observe?.reportError(error);
  } catch {
    // Reporting must never make things worse.
  }
}

/** Splash gone, saved game loaded: the moment the player can act (the `tti` metric). */
export function markInteractive() {
  try {
    observe?.markInteractive();
  } catch {
    // Metrics are best effort.
  }
}

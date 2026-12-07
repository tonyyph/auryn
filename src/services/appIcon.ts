import { requireOptionalNativeModule } from 'expo';
import type { SkinId } from '../theme/skins';

/**
 * The home-screen icon follows the theme. Arcade (the default theme) is the primary icon;
 * Aurora and Sunset are alternates declared for `expo-alternate-app-icons` in app.json and
 * drawn by tools/generate-assets.mjs.
 *
 * The icon changes only when the player picks a theme, never on launch: iOS shows its own
 * "You have changed the icon" notice on every change, which would be a surprise at startup.
 * Where the native module is missing (Expo Go, web, tests) everything here is a no-op.
 */
interface IconModule {
  supportsAlternateIcons: boolean;
  setAlternateAppIcon(name: string | null): Promise<string | null>;
  getAppIconName(): string | null;
}

const native = requireOptionalNativeModule<IconModule>('ExpoAlternateAppIcons');

/** Icon name per theme; null is the primary icon. Names must match app.json. */
export const THEME_ICONS: Record<SkinId, string | null> = { arcade: null, aurora: 'Aurora', sunset: 'Sunset' };

/** Whether this device can switch the app icon at all. */
export const themeIconsSupported = !!native?.supportsAlternateIcons;

/** The icon currently on the home screen (null = primary), or undefined if unknown. */
export function currentIcon(): string | null | undefined {
  try {
    return native ? native.getAppIconName() : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Sets the icon for a theme. Skips the call when that icon is already showing, so iOS doesn't
 * show its notice for nothing. Never throws: the theme change must not depend on the icon.
 */
export async function applyThemeIcon(theme: SkinId): Promise<boolean> {
  if (!native || !themeIconsSupported) return false;
  const target = THEME_ICONS[theme] ?? null;
  if (currentIcon() === target) return true;
  try {
    await native.setAlternateAppIcon(target);
    return true;
  } catch {
    return false;
  }
}

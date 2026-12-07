import appJson from '../../../app.json';
import { SKIN_IDS } from '../../theme/skins';
import { applyThemeIcon, THEME_ICONS, themeIconsSupported } from '../appIcon';

type IconEntry = { name: string; ios: string; android: { foregroundImage: string } };

const declared = (): IconEntry[] => {
  const entry = (appJson.expo.plugins as unknown[]).find((p) => Array.isArray(p) && p[0] === 'expo-alternate-app-icons') as [string, IconEntry[]] | undefined;
  return entry ? entry[1] : [];
};

describe('theme app icons', () => {
  it('every theme has an icon: the primary or one declared in app.json', () => {
    const names = declared().map((d) => d.name);
    for (const id of SKIN_IDS) {
      const icon = THEME_ICONS[id];
      if (icon !== null) expect(names).toContain(icon);
    }
    // Nothing declared that no theme uses.
    expect(names.sort()).toEqual(SKIN_IDS.map((id) => THEME_ICONS[id]).filter((n): n is string => n !== null).sort());
  });

  it('the default theme uses the primary icon', () => {
    expect(THEME_ICONS.arcade).toBeNull();
  });

  it('is a no-op without the native module (Expo Go, web, tests)', async () => {
    expect(themeIconsSupported).toBe(false);
    await expect(applyThemeIcon('sunset')).resolves.toBe(false);
  });
});

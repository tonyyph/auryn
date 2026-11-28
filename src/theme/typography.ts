import type { TextStyle } from 'react-native';
import { colors } from './colors';
import { skin } from './skins';

/** Game type: a hard ink drop under display text, when the active skin uses one. */
const drop = (y: number): TextStyle => (skin().drop ? { textShadowColor: skin().outline, textShadowOffset: { width: 0, height: y }, textShadowRadius: 0.5 } : {});

/**
 * Two families, both SIL OFL with full Vietnamese coverage (checked in theme.test.ts):
 * Rowdies, a chunky rounded game face, for everything that should feel like the game
 * (titles, score, keycap labels, tile numerals), and Manrope for running text.
 * Rowdies has no tabular figures: numbers that update in place sit left-aligned or
 * centred so a width change never shifts anything else.
 */
export const fonts = {
  regular: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
  heavy: 'Rowdies_700Bold',
  display: 'Rowdies_700Bold',
  displayBold: 'Rowdies_700Bold',
  displayMedium: 'Rowdies_400Regular',
} as const;

/** Tabular figures so scores never change width as digits change. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

/** Stacked Vietnamese capitals (Ế, Ổ) rise well above the cap height: display line heights leave room. */
export const type = {
  wordmark: { fontFamily: fonts.display, fontSize: 15, letterSpacing: 3, color: colors.text.primary } as TextStyle,
  get logo(): TextStyle {
    return { ...({ fontFamily: fonts.display, fontSize: 58, lineHeight: 72, letterSpacing: -1, color: colors.text.primary } as TextStyle), ...drop(4) };
  },
  get display(): TextStyle {
    return { ...({ fontFamily: fonts.display, fontSize: 40, lineHeight: 52, letterSpacing: -0.5, color: colors.text.primary } as TextStyle), ...drop(3) };
  },
  hud: { fontFamily: fonts.displayBold, fontSize: 10.5, lineHeight: 15, letterSpacing: 1.6, color: colors.text.tertiary } as TextStyle,
  eyebrow: { fontFamily: fonts.displayBold, fontSize: 11, lineHeight: 16, letterSpacing: 1.6, color: colors.text.mint } as TextStyle,
  get screenTitle(): TextStyle {
    return { ...({ fontFamily: fonts.display, fontSize: 30, lineHeight: 40, letterSpacing: -0.4, color: colors.text.primary } as TextStyle), ...drop(3) };
  },
  get modalTitle(): TextStyle {
    return { ...({ fontFamily: fonts.display, fontSize: 26, lineHeight: 35, letterSpacing: -0.3, color: colors.text.primary } as TextStyle), ...drop(3) };
  },
  get score(): TextStyle {
    return { ...({ fontFamily: fonts.display, fontSize: 44, lineHeight: 54, letterSpacing: -1, color: colors.text.primary, ...tabular } as TextStyle), ...drop(3) };
  },
  get scoreSecondary(): TextStyle {
    return { ...({ fontFamily: fonts.displayBold, fontSize: 17, lineHeight: 23, color: colors.text.primary, ...tabular } as TextStyle), ...drop(2) };
  },
  get statHero(): TextStyle {
    return { ...({ fontFamily: fonts.display, fontSize: 46, lineHeight: 58, letterSpacing: -1, color: colors.text.primary, ...tabular } as TextStyle), ...drop(3) };
  },
  get statValue(): TextStyle {
    return { ...({ fontFamily: fonts.display, fontSize: 24, lineHeight: 32, color: colors.text.primary, ...tabular } as TextStyle), ...drop(2) };
  },
  body: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22, color: colors.text.secondary } as TextStyle,
  bodyStrong: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: colors.text.primary } as TextStyle,
  button: { fontFamily: fonts.displayBold, fontSize: 14, lineHeight: 20, letterSpacing: 0.6, textTransform: 'uppercase' } as TextStyle,
  label: { fontFamily: fonts.displayBold, fontSize: 10.5, lineHeight: 15, letterSpacing: 1.4, color: colors.text.tertiary } as TextStyle,
  caption: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: colors.text.tertiary } as TextStyle,
  control: { fontFamily: fonts.displayBold, fontSize: 10.5, lineHeight: 14, letterSpacing: 0.8, color: colors.text.secondary, textTransform: 'uppercase' } as TextStyle,
};

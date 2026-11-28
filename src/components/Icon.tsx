import { Image, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { colors } from '../theme';

/**
 * Solid game-UI glyphs: Kenney "Game Icons" (CC0, assets/icons/LICENSE-kenney.txt),
 * white PNGs tinted at draw time. Restart has no Kenney glyph and is drawn to match.
 */
export type IconName =
  | 'back'
  | 'settings'
  | 'undo'
  | 'restart'
  | 'help'
  | 'stats'
  | 'chevronRight'
  | 'arrowRight'
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'spark'
  | 'play'
  | 'trophy'
  | 'plus'
  | 'daily'
  | 'share'
  | 'sound'
  | 'haptics'
  | 'motion'
  | 'pad'
  | 'language'
  | 'theme'
  | 'check';

const GLYPHS: Record<Exclude<IconName, 'restart'>, number> = {
  back: require('../../assets/icons/back.png'),
  settings: require('../../assets/icons/settings.png'),
  undo: require('../../assets/icons/undo.png'),
  help: require('../../assets/icons/help.png'),
  stats: require('../../assets/icons/stats.png'),
  chevronRight: require('../../assets/icons/chevronRight.png'),
  arrowRight: require('../../assets/icons/arrowRight.png'),
  up: require('../../assets/icons/up.png'),
  down: require('../../assets/icons/down.png'),
  left: require('../../assets/icons/left.png'),
  right: require('../../assets/icons/right.png'),
  spark: require('../../assets/icons/spark.png'),
  play: require('../../assets/icons/play.png'),
  trophy: require('../../assets/icons/trophy.png'),
  plus: require('../../assets/icons/plus.png'),
  daily: require('../../assets/icons/daily.png'),
  share: require('../../assets/icons/share.png'),
  sound: require('../../assets/icons/sound.png'),
  haptics: require('../../assets/icons/haptics.png'),
  motion: require('../../assets/icons/motion.png'),
  pad: require('../../assets/icons/pad.png'),
  language: require('../../assets/icons/language.png'),
  theme: require('../../assets/icons/theme.png'),
  check: require('../../assets/icons/check.png'),
};

/** Kenney glyphs fill ≈70% of their canvas; draw the canvas larger so `size` is the glyph size. */
const BLEED = 1.3;

/** `strokeWidth` is accepted for call-site compatibility; solid glyphs have no stroke. */
export function Icon({ name, size = 22, color = colors.text.secondary }: { name: IconName; size?: number; color?: string; strokeWidth?: number }) {
  const canvas = Math.round(size * BLEED);
  const pull = (size - canvas) / 2;
  return (
    <View style={{ width: size, height: size }} pointerEvents="none">
      {name === 'restart' ? (
        // A thick open ring with a solid arrowhead, on Kenney's 100-unit grid and stroke weight.
        <Svg width={canvas} height={canvas} viewBox="-8 -6 116 116" style={{ margin: pull }}>
          <Path d="M78.2 41.7A30 30 0 1 1 55.2 22.5" stroke={color} strokeWidth={15} strokeLinecap="round" fill="none" />
          <Path d="M57.9 6.2 75.5 26 52 39.5Z" fill={color} stroke={color} strokeWidth={3} strokeLinejoin="round" />
        </Svg>
      ) : (
        <Image source={GLYPHS[name]} style={{ width: canvas, height: canvas, margin: pull, tintColor: color }} resizeMode="contain" accessibilityIgnoresInvertColors />
      )}
    </View>
  );
}

/** Brand symbol: two offset squares with a slit of light between them. */
export function BrandMark({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={2.5} y={6.5} width={12} height={12} rx={3.4} fill={colors.aurora.emerald} opacity={0.9} />
      <Rect x={9.5} y={2.5} width={12} height={12} rx={3.4} fill={colors.aurora.lavender} opacity={0.92} />
      <Rect x={9.5} y={6.5} width={5} height={8} fill={colors.aurora.mint} />
    </Svg>
  );
}

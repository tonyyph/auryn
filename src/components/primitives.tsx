import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { feedback } from '../feedback/feedback';
import { alpha, colors, duration, fonts, keyTones, MIN_TOUCH, OUTLINE, radius, skin, space, spring, STROKE, themed, type, type KeyTone } from '../theme';
import { Icon, type IconName } from './Icon';

/** Width of the cartoon outline around game objects (0 when the skin has none). */
export { STROKE } from '../theme';

/**
 * Game type: a hard drop shadow under display text, in a darker shade of what it sits on.
 * Reads as a stroke at a glance, and keeps white labels legible on bright faces.
 */
export const dropText = (color?: string, y = 2): TextStyle => (skin().drop ? { textShadowColor: color ?? OUTLINE, textShadowOffset: { width: 0, height: y }, textShadowRadius: 0.5 } : {});

/** Kept for call sites that want a quiet top highlight on a flat surface. */
export function LuminousEdge({ strength = 0.22, inset = 16 }: { strength?: number; inset?: number }) {
  return (
    <LinearGradient
      pointerEvents="none"
      colors={['rgba(255,255,255,0)', `rgba(255,255,255,${strength})`, `rgba(255,255,255,${strength * 0.5})`, 'rgba(255,255,255,0)']}
      locations={[0, 0.35, 0.65, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={[styles.edge, { left: inset, right: inset }]}
    />
  );
}

/**
 * A game panel: outlined, a blue-violet gradient face, a lit inner rim, sitting on a slab.
 * Every list and card in the app is one of these.
 */
export function Surface({ children, style, radius: r = radius.control, tone = 'raised' }: { children?: ReactNode; style?: StyleProp<ViewStyle>; radius?: number; tone?: 'raised' | 'subtle' | 'overlay' }) {
  const fill = tone === 'subtle' ? ([alpha(colors.panel.top, 0.9), alpha(colors.panel.bottom, 0.9)] as const) : ([colors.panel.top, colors.panel.bottom] as const);
  return (
    <View style={[styles.surface, { borderRadius: r }, style]}>
      <LinearGradient colors={fill} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: r - 1 }]} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.surfaceRim, { borderRadius: r - 1 }]} />
      {children}
    </View>
  );
}

/** A ribbon title that sits across the top edge of a panel or dialog. */
export function Ribbon({ text, tone = keyTones.violet, style }: { text: string; tone?: KeyTone; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.ribbon, { backgroundColor: tone.bottom, boxShadow: `0 4px 0 0 ${tone.depth}` }, style]}>
      <View pointerEvents="none" style={styles.ribbonShine} />
      <Text style={[styles.ribbonText, { color: tone.text }, dropText(tone.depth)]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
        {text}
      </Text>
    </View>
  );
}

export interface KeyProps {
  label: string;
  onPress: () => void;
  tone?: KeyTone;
  disabled?: boolean;
  /** Face height; the slab adds `depth` below it. */
  height?: number;
  depth?: number;
  radius?: number;
  hint?: string;
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  /** Tap feedback (haptic tick). Off for keys that trigger their own cue. */
  tick?: boolean;
  children: ReactNode;
}

/**
 * Game button: a saturated gradient face with a pill of shine across its top, outlined in
 * ink, sitting on a thick slab of its own darker colour. Pressing pushes the face down into
 * the slab on the UI thread (transform only), and it springs back on release.
 */
export function Key({ label, onPress, tone = keyTones.ink, disabled, height = 56, depth = 6, radius: r = radius.button, hint, busy, style, contentStyle, tick = true, children }: KeyProps) {
  const t: KeyTone = disabled ? keyTones.disabled : tone;
  const d = disabled ? 3 : depth;
  const press = useSharedValue(0);
  const faceStyle = useAnimatedStyle(() => ({ transform: [{ translateY: press.get() * (d - 1) }] }));
  const shadeStyle = useAnimatedStyle(() => ({ opacity: press.get() * 0.14 }));
  const inactive = disabled || busy;
  return (
    <Pressable
      onPress={() => {
        if (inactive) return;
        if (tick) feedback.tap();
        onPress();
      }}
      onPressIn={() => {
        if (!inactive) press.set(withTiming(1, { duration: duration.instant }));
      }}
      onPressOut={() => press.set(withSpring(0, spring.press))}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      hitSlop={4}
      style={style}
    >
      <View style={[{ height: height + d, borderRadius: r }, !inactive ? styles.keyDrop : null]}>
        <View style={[styles.slab, { borderRadius: r, backgroundColor: t.depth }]} />
        <Animated.View style={[styles.face, { height, borderRadius: r }, faceStyle]}>
          <LinearGradient colors={[t.top, t.bottom]} style={StyleSheet.absoluteFill} />
          <View pointerEvents="none" style={[styles.shine, { borderRadius: Math.max(6, r - 6) }]} />
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.pressShade, shadeStyle]} />
          <View style={[styles.keyContent, contentStyle]}>{children}</View>
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.faceStroke, { borderRadius: r }]} />
        </Animated.View>
      </View>
    </Pressable>
  );
}

/** Label for a game button: display type, the tone's colour, a drop in the tone's depth. */
export function KeyLabel({ text, tone, size = 16, style, lines = 1, fit = false }: { text: string; tone: KeyTone; size?: number; style?: StyleProp<TextStyle>; lines?: number; fit?: boolean }) {
  return (
    <Text style={[styles.keyLabel, { color: tone.text, fontSize: size, lineHeight: Math.round(size * 1.3) }, dropText(tone.depth), style]} numberOfLines={lines} adjustsFontSizeToFit={fit} minimumFontScale={0.6} maxFontSizeMultiplier={1.3}>
      {text}
    </Text>
  );
}

export function PrimaryButton({ label, onPress, disabled, loading, trailingIcon, accessibilityHint, tone = keyTones.mint }: { label: string; onPress: () => void; disabled?: boolean; loading?: boolean; trailingIcon?: IconName; accessibilityHint?: string; tone?: KeyTone }) {
  const t = disabled ? keyTones.disabled : tone;
  return (
    <Key label={label} onPress={onPress} disabled={disabled} busy={loading} hint={accessibilityHint} tone={tone} height={60} depth={7}>
      {loading ? (
        <ActivityIndicator color={t.text} />
      ) : (
        <View style={styles.row}>
          <KeyLabel text={label} tone={t} size={18} style={styles.upper} />
          {trailingIcon ? <Icon name={trailingIcon} size={18} color={t.text} /> : null}
        </View>
      )}
    </Key>
  );
}

/** Secondary game button (blue). `tone="destructive"` turns it rose. */
export function SecondaryButton({ label, onPress, tone = 'default', disabled, icon }: { label: string; onPress: () => void; tone?: 'default' | 'destructive'; disabled?: boolean; icon?: IconName }) {
  const kt: KeyTone = tone === 'destructive' ? { top: '#F2456A', bottom: '#D02A52', depth: '#8E1534', text: '#FFFFFF' } : keyTones.blue;
  const t = disabled ? keyTones.disabled : kt;
  return (
    <Key label={label} onPress={onPress} disabled={disabled} tone={kt} height={52} depth={6}>
      <View style={styles.row}>
        {icon ? <Icon name={icon} size={18} color={t.text} /> : null}
        <KeyLabel text={label} tone={t} size={15} style={styles.upper} lines={2} />
      </View>
    </Key>
  );
}

/** Text-only action (e.g. "Main menu" under the main keys). */
export function TextButton({ label, onPress, color = colors.text.primary, icon }: { label: string; onPress: () => void; color?: string; icon?: IconName }) {
  const pressed = useSharedValue(0);
  const style = useAnimatedStyle(() => ({ opacity: 1 - pressed.get() * 0.4 }));
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => pressed.set(withTiming(1, { duration: duration.instant }))}
      onPressOut={() => pressed.set(withTiming(0, { duration: duration.fast }))}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
    >
      <Animated.View style={[styles.textButton, style]}>
        {icon ? <Icon name={icon} size={16} color={color} /> : null}
        <Text style={[styles.textButtonLabel, { color }, dropText(OUTLINE, 1.5)]} maxFontSizeMultiplier={1.4}>
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

/** Square game button holding one icon (top bars, dock, direction pad). */
export function IconButton({ icon, label, onPress, disabled, size = 46, tone }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean; size?: number; tone?: KeyTone }) {
  const t = tone ?? keyTones.ink;
  return (
    <Key label={label} onPress={onPress} disabled={disabled} tone={t} height={size} depth={size >= 56 ? 7 : 5} radius={size >= 56 ? 18 : 14} style={{ width: size }}>
      <Icon name={icon} size={size >= 56 ? 24 : 21} color={disabled ? keyTones.disabled.text : t.text} />
    </Key>
  );
}

/** Game dock key: icon above a short label. */
export function ControlButton({ icon, label, onPress, disabled, tone, badge }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean; tone?: KeyTone; badge?: ReactNode }) {
  const t = tone ?? keyTones.ink;
  const shown = disabled ? keyTones.disabled : t;
  return (
    <Key label={label} onPress={onPress} disabled={disabled} tone={t} height={58} depth={7} style={styles.controlHit} contentStyle={styles.control}>
      <Icon name={icon} size={21} color={shown.text} />
      <KeyLabel text={label} tone={shown} size={11} style={styles.upper} />
      {badge ? <View style={styles.badge}>{badge}</View> : null}
    </Key>
  );
}

/** A tilted label slapped on top of something: "NEW BEST!", "MILESTONE". Outlined, game style. */
export function Sticker({ text, tone = keyTones.gold, rotate = -4, style }: { text: string; tone?: KeyTone; rotate?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.sticker, { backgroundColor: tone.bottom, boxShadow: `0 3px 0 0 ${tone.depth}`, transform: [{ rotate: `${rotate}deg` }] }, style]}>
      <Text style={[styles.stickerText, { color: tone.text }, dropText(tone.depth, 1.5)]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
        {text}
      </Text>
    </View>
  );
}

/** Round red notification badge with a count, game style. */
export function Badge({ text, style }: { text: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.badgeDot, style]} pointerEvents="none">
      <Text style={styles.badgeText} allowFontScaling={false}>
        {text}
      </Text>
    </View>
  );
}

export function Label({ children, color }: { children: ReactNode; color?: string }) {
  return (
    <Text style={[type.label, color ? { color } : null]} maxFontSizeMultiplier={1.4}>
      {children}
    </Text>
  );
}

const styles = themed(() => StyleSheet.create({
  edge: { position: 'absolute', top: 0, height: StyleSheet.hairlineWidth * 2 },
  surface: {
    borderWidth: STROKE,
    borderColor: OUTLINE,
    boxShadow: `0 5px 0 0 ${OUTLINE}`,
    marginBottom: 5,
  },
  surfaceRim: { borderWidth: 2, borderColor: colors.panel.rim, borderBottomColor: 'rgba(0,0,0,0.18)' },
  ribbon: {
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: STROKE,
    borderColor: OUTLINE,
    overflow: 'hidden',
  },
  ribbonShine: { position: 'absolute', left: 4, right: 4, top: 2, height: '40%', borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.25)' },
  ribbonText: { fontFamily: fonts.display, fontSize: 15, lineHeight: 20, letterSpacing: 0.6, textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  keyDrop: { boxShadow: '0 8px 14px rgba(5, 4, 30, 0.35)' },
  slab: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderWidth: STROKE, borderColor: OUTLINE },
  face: { overflow: 'hidden' },
  faceStroke: { borderWidth: STROKE, borderColor: OUTLINE },
  shine: { position: 'absolute', top: STROKE + 2, left: STROKE + 5, right: STROKE + 5, height: '36%', backgroundColor: `rgba(255,255,255,${skin().shine})` },
  pressShade: { backgroundColor: '#000' },
  keyContent: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space[4] },
  keyLabel: { fontFamily: fonts.display, letterSpacing: 0.4 },
  upper: { textTransform: 'uppercase' },
  textButton: { minHeight: MIN_TOUCH, flexDirection: 'row', gap: space[2], paddingHorizontal: space[3], alignItems: 'center', justifyContent: 'center' },
  textButtonLabel: { fontFamily: fonts.display, fontSize: 13, letterSpacing: 0.8, textTransform: 'uppercase' },
  controlHit: { flex: 1 },
  control: { gap: 4, paddingHorizontal: space[2] },
  badge: { position: 'absolute', top: 6, right: 8 },
  sticker: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingTop: 4,
    paddingBottom: 3,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: OUTLINE,
    marginBottom: 3,
  },
  stickerText: { fontFamily: fonts.display, fontSize: 11, lineHeight: 15, letterSpacing: 0.8 },
  badgeDot: {
    position: 'absolute',
    minWidth: 24,
    height: 24,
    paddingHorizontal: 6,
    borderRadius: 12,
    backgroundColor: colors.badge,
    borderWidth: 2,
    borderColor: OUTLINE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: fonts.display, fontSize: 11, color: '#FFFFFF', ...dropText(undefined, 1) },
}));

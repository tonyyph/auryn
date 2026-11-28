import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { alpha, colors, fonts, tileMaterial, themed } from '../../theme';
import { Icon } from '../Icon';
import { NumberTile } from '../NumberTile';

/**
 * Home's hero: the core move, drawn with real tiles. Two equal tiles on one row slide into
 * each other and become their sum; a band of aurora light runs across behind them as they
 * merge, then everything rests.
 *
 * The resting layout (A + A → B) is the whole story on its own, so Reduce Motion, a
 * screenshot, or a re-render all show the same frame. The motion plays only when `playId`
 * changes (a real arrival on Home), never because the component re-rendered.
 */
export function MergeHero({ input, width, playId, still }: { input: number; width: number; playId: number; still: boolean }) {
  const result = input * 2;
  const m = tileMaterial(result);
  const side = Math.round(Math.min(84, width * 0.2));
  const big = Math.round(side * 1.32);
  const gap = Math.max(20, Math.round(side * 0.28));

  // 0 → 1 over the whole intro; everything is derived from it on the UI thread.
  const p = useSharedValue(still ? 1 : 0);
  const band = useSharedValue(0);

  useEffect(() => {
    if (still) {
      p.set(1);
      band.set(0);
      return;
    }
    p.set(0);
    band.set(0);
    p.set(withDelay(250, withTiming(1, { duration: 1050, easing: Easing.linear })));
    // The light runs once, starting at the merge, and is gone before the intro ends.
    band.set(withDelay(250 + 470, withSequence(withTiming(1, { duration: 700, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 0 }))));
  }, [playId, still, p, band]);

  // Inputs: slide in from apart (0–0.35), touch (0.35–0.45), settle back into place.
  const left = useAnimatedStyle(() => {
    const v = p.get();
    const inX = v < 0.35 ? -side * 0.7 * (1 - v / 0.35) ** 2 : v < 0.45 ? (gap / 2) * ((v - 0.35) / 0.1) : (gap / 2) * Math.max(0, 1 - (v - 0.45) / 0.15);
    return { opacity: Math.min(1, v / 0.2), transform: [{ translateX: inX }] };
  });
  const right = useAnimatedStyle(() => {
    const v = p.get();
    const inX = v < 0.35 ? side * 0.7 * (1 - v / 0.35) ** 2 : v < 0.45 ? -(gap / 2) * ((v - 0.35) / 0.1) : -(gap / 2) * Math.max(0, 1 - (v - 0.45) / 0.15);
    return { opacity: Math.min(1, v / 0.2), transform: [{ translateX: inX }] };
  });
  // Result: appears at the merge (0.45) with a small swell, then rests.
  const out = useAnimatedStyle(() => {
    const v = p.get();
    const k = Math.max(0, Math.min(1, (v - 0.45) / 0.25));
    const swell = 1 + Math.sin(k * Math.PI) * 0.08;
    return { opacity: k, transform: [{ scale: (0.7 + 0.3 * k) * swell }, { rotate: '-4deg' }] };
  });
  const flash = useAnimatedStyle(() => {
    const v = p.get();
    const k = (v - 0.45) / 0.3;
    return { opacity: k <= 0 || k >= 1 ? 0 : (1 - k) * 0.55 };
  });
  // The "+" joins the equation once the merge has happened, so the motion reads first.
  const plus = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, (p.get() - 0.55) / 0.2)) }));
  const glow = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, (p.get() - 0.45) / 0.3)) }));
  const sweep = useAnimatedStyle(() => {
    const b = band.get();
    return { opacity: b === 0 ? 0 : Math.sin(b * Math.PI), transform: [{ translateX: -width * 0.6 + b * width * 1.2 }] };
  });

  const rowW = side * 2 + gap + 6 + 30 + 6 + big;
  return (
    <View style={[styles.wrap, { width, height: big + 30 }]}>
      {/* Light source: the result tile. A pool of its colour, and the band that runs at the merge. */}
      <Animated.View pointerEvents="none" style={[styles.pool, { width: big * 3.2, height: big * 2.4, left: (width + rowW) / 2 - big / 2 - big * 1.6, top: (big + 30) / 2 - big * 1.2 }, glow]}>
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id="heroPool" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={m.glow} stopOpacity={0.62} />
              <Stop offset="0.4" stopColor={m.glow} stopOpacity={0.2} />
              <Stop offset="1" stopColor={m.glow} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#heroPool)" />
        </Svg>
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.band, { width: width * 0.7, height: big * 0.9, top: (big + 30) / 2 - big * 0.45 }, sweep]}>
        <LinearGradient
          colors={[alpha(colors.aurora.mint, 0), alpha(colors.aurora.mint, 0.42), alpha(colors.aurora.cyan, 0.3), alpha(colors.aurora.mint, 0)]}
          locations={[0, 0.45, 0.6, 1]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      <View style={styles.row}>
        <View style={[styles.pair, { gap }]}>
          <Animated.View style={left}>
            <NumberTile value={input} side={side} />
          </Animated.View>
          <Animated.View style={right}>
            <NumberTile value={input} side={side} />
          </Animated.View>
          <Animated.Text style={[styles.plus, { left: side + gap / 2 - 7, top: side / 2 - 16 }, plus]} allowFontScaling={false}>
            +
          </Animated.Text>
        </View>
        <View style={styles.arrow}>
          <Icon name="arrowRight" size={20} color={colors.aurora.mint} />
        </View>
        <View>
          <Animated.View style={out}>
            <NumberTile value={result} side={big} />
          </Animated.View>
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.flash, { borderRadius: Math.min(16, big * 0.22) }, flash]} />
        </View>
      </View>
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  pool: { position: 'absolute' },
  band: { position: 'absolute', left: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pair: { flexDirection: 'row', alignItems: 'center' },
  plus: { position: 'absolute', width: 14, textAlign: 'center', fontFamily: fonts.display, fontSize: 24, lineHeight: 28, color: colors.aurora.mint },
  arrow: { width: 30, alignItems: 'center' },
  flash: { backgroundColor: '#FFFFFF' },
}));

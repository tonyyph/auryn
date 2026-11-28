import { memo, useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useReduceMotion } from '../state/environment';
import { colors } from '../theme';

const PALETTE = [colors.aurora.champagne, colors.aurora.mint, colors.aurora.cyan, colors.aurora.lavender, colors.aurora.orchid, '#FFFFFF'];
const COUNT = 42;

/** Deterministic scatter so every celebration looks designed, not noisy. */
const rand = (i: number, salt: number) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * One-shot shower of aurora-coloured paper for the 2048 milestone. Full screen, above the
 * overlay, never interactive. Every piece is a single UI-thread timing; nothing loops.
 */
export function Confetti({ delay = 0 }: { delay?: number }) {
  const reduceMotion = useReduceMotion();
  const { width, height } = useWindowDimensions();
  if (reduceMotion) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.layer]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {Array.from({ length: COUNT }, (_, i) => (
        <Piece key={i} index={i} width={width} height={height} delay={delay} />
      ))}
    </View>
  );
}

const Piece = memo(function Piece({ index, width, height, delay }: { index: number; width: number; height: number; delay: number }) {
  const p = useSharedValue(0);
  const x0 = rand(index, 1) * width;
  const drift = (rand(index, 2) - 0.5) * 140;
  const spin = (rand(index, 3) - 0.5) * 1080;
  const sway = 10 + rand(index, 4) * 22;
  const life = 2200 + rand(index, 5) * 1300;
  const w = 6 + rand(index, 6) * 6;
  const h = w * (1.4 + rand(index, 7) * 0.8);
  const color = PALETTE[index % PALETTE.length];
  const start = delay + rand(index, 8) * 420;

  useEffect(() => {
    p.set(withDelay(start, withTiming(1, { duration: life, easing: Easing.out(Easing.quad) })));
  }, [p, start, life]);

  const style = useAnimatedStyle(() => {
    const v = p.get();
    return {
      opacity: v === 0 ? 0 : v > 0.82 ? (1 - v) / 0.18 : 1,
      transform: [
        { translateX: x0 + drift * v + Math.sin(v * 9 + index) * sway },
        { translateY: -40 + v * (height + 80) },
        { rotate: `${spin * v}deg` },
        { scaleX: Math.cos(v * 14 + index) },
      ],
    };
  });
  return <Animated.View style={[styles.piece, { width: w, height: h, borderRadius: index % 3 === 0 ? w / 2 : 2, backgroundColor: color }, style]} />;
});

const styles = StyleSheet.create({
  layer: { zIndex: 60 },
  piece: { position: 'absolute', left: 0, top: 0 },
});

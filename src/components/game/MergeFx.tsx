import { memo, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import { useAppStore } from '../../state/appStore';
import { useReduceMotion } from '../../state/environment';
import { alpha, cellOffset, colors, duration, tileMaterial, themed } from '../../theme';
import { NumberTile } from '../NumberTile';

interface Burst {
  key: string;
  x: number;
  y: number;
  value: number;
  /** A tile cleared by the aurora: no resolve delay, its own face dissolving, a bigger spray. */
  blast?: boolean;
}

/**
 * Light bursting out of every merge: an expanding ring and a spray of sparks in the
 * merged tile's glow colour. Mounted per turn, started on the UI thread at the resolve
 * moment, so it lands together with the pulse and the doubled value. A new turn replaces
 * the previous turn's bursts, so at most one turn's worth is ever mounted.
 */
export function MergeFx({ tileSide, cellGap }: { tileSide: number; cellGap: number }) {
  const reduceMotion = useReduceMotion();
  const [bursts, setBursts] = useState<Burst[]>([]);

  useEffect(
    () =>
      useAppStore.subscribe((st, prev) => {
        const tr = st.transition;
        if (tr === prev.transition) return;
        if (tr.kind === 'reset') {
          setBursts([]);
          return;
        }
        if (tr.kind === 'blast') {
          // The lit-up tile dissolves into light where it stood (shown even under Reduce Motion:
          // it is the only sign of what happened, and it does not travel).
          const t = tr.tile;
          setBursts([{ key: `${tr.seq}:blast`, x: cellOffset(t.col, tileSide, cellGap) + tileSide / 2, y: cellOffset(t.row, tileSide, cellGap) + tileSide / 2, value: t.value, blast: true }]);
          return;
        }
        if (reduceMotion) {
          setBursts([]);
          return;
        }
        setBursts(
          tr.result.merges.map((m) => ({
            key: `${tr.seq}:${m.survivorId}`,
            x: cellOffset(m.at.col, tileSide, cellGap) + tileSide / 2,
            y: cellOffset(m.at.row, tileSide, cellGap) + tileSide / 2,
            value: m.value,
          })),
        );
      }),
    [reduceMotion, tileSide, cellGap],
  );

  if (bursts.length === 0) return null;
  return (
    // Above the tiles (they sit at zIndex 1) so the light reads on top of the merged face.
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.layer]}>
      {bursts.map((b) => (
        <BurstView key={b.key} burst={b} tileSide={tileSide} />
      ))}
    </View>
  );
}

const SPARKS = 6;
const LIFE = 480;

/**
 * Kept deliberately cheap: plain views animated by transform/opacity only, no blurred
 * shadows (those re-render offscreen every frame and cost battery). Low merges get a
 * flash and a ring; sparks are saved for tiles worth celebrating.
 */
const BurstView = memo(function BurstView({ burst, tileSide }: { burst: Burst; tileSide: number }) {
  const p = useSharedValue(0);
  const step = Math.log2(burst.value);
  const power = Math.min(1, Math.max(0.3, (step - 1) / 10));
  const blast = !!burst.blast;
  const big = burst.value >= 2048 || blast;
  const color = blast ? colors.aurora.mint : tileMaterial(burst.value).glow;
  const count = blast ? SPARKS + 6 : burst.value < 32 ? 0 : big ? SPARKS + 4 : SPARKS;
  const reach = tileSide * (0.5 + power * 0.3) * (big ? 1.3 : 1);

  useEffect(() => {
    p.set(withDelay(blast ? 0 : duration.resolve, withTiming(1, { duration: big ? LIFE * 1.6 : LIFE, easing: Easing.out(Easing.cubic) })));
  }, [p, big, blast]);

  // A lit-up tile: its own face swells and dissolves while the light sprays out.
  const ghost = useAnimatedStyle(() => {
    const v = p.get();
    return { opacity: Math.max(0, 1 - v * 2.2), transform: [{ scale: 1 + v * 0.35 }] };
  });

  // White light on the merged face, gone in the first third of the burst.
  const flash = useAnimatedStyle(() => {
    const v = p.get();
    const k = Math.max(0, 1 - v * 3);
    return { opacity: v === 0 ? 0 : k * k * (0.28 + power * 0.22) };
  });
  const ring = useAnimatedStyle(() => {
    const v = p.get();
    return { opacity: v === 0 ? 0 : (1 - v) * (0.45 + power * 0.4), transform: [{ scale: 0.98 + v * (0.22 + power * 0.25) }] };
  });

  const side = tileSide;
  const box = { width: side, height: side, left: -side / 2, top: -side / 2, borderRadius: Math.min(16, side * 0.22) };
  return (
    <View style={[styles.origin, { left: burst.x, top: burst.y }]}>
      {blast ? (
        <Animated.View style={[styles.ghost, { left: -side / 2, top: -side / 2 }, ghost]}>
          <NumberTile value={burst.value} side={side} />
        </Animated.View>
      ) : null}
      <Animated.View style={[styles.flash, box, flash]} />
      <Animated.View style={[styles.ring, box, { borderColor: alpha(color, 0.95) }, ring]} />
      {Array.from({ length: count }, (_, i) => (
        <Spark key={i} p={p} angle={(i / count) * Math.PI * 2 + (burst.value % 7) * 0.31} reach={reach * (i % 2 ? 0.8 : 1)} size={i % 3 === 0 ? 5 : 4} color={i % 3 === 0 ? '#FFFFFF' : color} />
      ))}
    </View>
  );
});

function Spark({ p, angle, reach, size, color }: { p: SharedValue<number>; angle: number; reach: number; size: number; color: string }) {
  const dx = Math.cos(angle) * reach;
  const dy = Math.sin(angle) * reach;
  const style = useAnimatedStyle(() => {
    const v = p.get();
    return {
      opacity: v === 0 ? 0 : 1 - v * v,
      transform: [{ translateX: dx * (0.45 + v * 0.55) }, { translateY: dy * (0.45 + v * 0.55) }, { scale: 1 - v * 0.6 }],
    };
  });
  return <Animated.View style={[styles.spark, { width: size, height: size, left: -size / 2, top: -size / 2, borderRadius: size / 2, backgroundColor: color }, style]} />;
}

const styles = themed(() => StyleSheet.create({
  layer: { zIndex: 3 },
  origin: { position: 'absolute', width: 0, height: 0 },
  flash: { position: 'absolute', backgroundColor: '#FFFFFF' },
  ghost: { position: 'absolute' },
  ring: { position: 'absolute', borderWidth: 2 },
  spark: { position: 'absolute' },
}));

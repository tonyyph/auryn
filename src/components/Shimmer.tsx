import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useEnvironment, useReduceMotion } from '../state/environment';

/**
 * A diagonal band of light sweeping across a surface now and then. Clipped to its parent's
 * rounded shape; transform-only on the UI thread. Paused in the background and under
 * Reduce Motion.
 */
export function Shimmer({ width, height, radius, bottom = 0, period = 3600, sweep = 850, offset = 0, strength = 0.38 }: { width: number; height: number; radius: number; bottom?: number; period?: number; sweep?: number; offset?: number; strength?: number }) {
  const reduceMotion = useReduceMotion();
  // Screens stay mounted under the one on top: only sweep on the visible screen.
  const foreground = useEnvironment((s) => s.active);
  const focused = useIsFocused();
  const active = foreground && focused;
  const p = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion || !active) {
      cancelAnimation(p);
      p.set(0);
      return;
    }
    p.set(0);
    p.set(
      withDelay(
        offset,
        withRepeat(withSequence(withTiming(1, { duration: sweep, easing: Easing.inOut(Easing.quad) }), withDelay(Math.max(0, period - sweep), withTiming(0, { duration: 0 }))), -1),
      ),
    );
    return () => cancelAnimation(p);
  }, [reduceMotion, active, period, sweep, offset, p]);

  const band = Math.max(24, width * 0.45);
  const travel = width + band * 2;
  const style = useAnimatedStyle(() => ({ opacity: p.get() > 0 && p.get() < 1 ? 1 : 0, transform: [{ translateX: -band * 1.4 + p.get() * travel }, { rotate: '18deg' }] }));

  if (reduceMotion) return null;
  return (
    <View pointerEvents="none" style={[styles.clip, { bottom, borderRadius: radius }]}>
      <Animated.View style={[styles.band, { width: band, height: height * 1.8, top: -height * 0.4 }, style]}>
        <LinearGradient
          colors={['rgba(255,255,255,0)', `rgba(255,255,255,${strength})`, 'rgba(255,255,255,0)']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { position: 'absolute', left: 0, top: 0, right: 0, overflow: 'hidden' },
  band: { position: 'absolute', left: 0 },
});

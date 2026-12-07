import { LinearGradient } from 'expo-linear-gradient';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useFrameCallback, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { skin, type SkinId } from '../theme/skins';

/**
 * The launch screen in the active theme: "merge into light".
 *
 * The native splash is fixed in the binary (expo-splash-screen config can't change at run
 * time), so it stays theme-neutral: the Aurora mark on the night base colour. It holds,
 * static, until the app is ready. This overlay then starts as an exact copy of it (same
 * colour, same 400-unit mark box at 120 pt in the centre: tools/brand.mjs keeps every theme's
 * mark on the same geometry), takes over, and plays once:
 *
 *   Arcade, Sunset: the two keycaps slide the last few points into each other and the light
 *                   where they meet flashes on once.
 *   Aurora:         the tiles settle in place and the light spreads softly.
 *
 * About 650 ms in all, over an app that is already ready; nothing waits on it. Reduce Motion
 * drops the movement and scale for a short crossfade. No sound, no haptics.
 */
const NATIVE_BG = '#070B16'; // app.json → expo-splash-screen backgroundColor
const MARK = 120; // app.json → expo-splash-screen imageWidth
const NUDGE = 6; // pt each keycap travels on the diagonal

const LAYERS: Record<SkinId, { back: number; front: number; light: number }> = {
  arcade: {
    back: require('../../assets/splash/arcade-back.png'),
    front: require('../../assets/splash/arcade-front.png'),
    light: require('../../assets/splash/arcade-light.png'),
  },
  aurora: {
    back: require('../../assets/splash/aurora-back.png'),
    front: require('../../assets/splash/aurora-front.png'),
    light: require('../../assets/splash/aurora-light.png'),
  },
  sunset: {
    back: require('../../assets/splash/sunset-back.png'),
    front: require('../../assets/splash/sunset-front.png'),
    light: require('../../assets/splash/sunset-light.png'),
  },
};
const NATIVE_MARK = require('../../assets/splash-icon.png');

export function LaunchSplash({ reduceMotion, onDone }: { reduceMotion: boolean; onDone: () => void }) {
  const theme = skin();
  const layers = LAYERS[theme.id];
  const slides = theme.id !== 'aurora' && !reduceMotion;

  const sky = useSharedValue(0); // themed background
  const tiles = useSharedValue(0); // themed tiles: 0 apart and hidden → 1 merged
  const light = useSharedValue(0); // the light where they meet
  const out = useSharedValue(1); // overlay opacity
  const started = useRef(false);

  const play = () => {
    'worklet';
    const finish = (done?: boolean) => {
      'worklet';
      if (done) scheduleOnRN(onDone);
    };
    if (reduceMotion) {
      sky.value = withTiming(1, { duration: 150 });
      tiles.value = withTiming(1, { duration: 150 });
      light.value = withTiming(1, { duration: 150 });
      out.value = withDelay(250, withTiming(0, { duration: 150 }, finish));
      return;
    }
    const ease = Easing.out(Easing.cubic);
    sky.value = withTiming(1, { duration: 220, easing: ease });
    tiles.value = withTiming(1, { duration: slides ? 340 : 240, easing: ease });
    light.value = slides
      ? // Flash once as the keycaps meet, then settle.
        withDelay(280, withSequence(withTiming(1.15, { duration: 110, easing: ease }), withTiming(1, { duration: 120 })))
      : // Aurora: a slower, softer spread.
        withDelay(200, withTiming(1, { duration: 260, easing: Easing.inOut(Easing.quad) }));
    out.value = withDelay(460, withTiming(0, { duration: 190, easing: Easing.inOut(Easing.quad) }, finish));
  };

  // On a cold launch the main thread stalls for a moment while the first screen is drawn
  // for the first time, right after the native splash comes off. A timeline started at layout
  // would play out unseen during that stall. So the overlay holds its static, native-identical
  // frame and the motion starts on the UI thread after a few smooth frames in a row (or after
  // 600 ms of frames at worst). No time is added when the app is already drawing smoothly.
  const smooth = useSharedValue(0);
  const gate = useFrameCallback((frame) => {
    'worklet';
    if (smooth.value < 0) return;
    const dt = frame.timeSincePreviousFrame;
    smooth.value = dt != null && dt < 34 ? smooth.value + 1 : 0;
    if (smooth.value >= 3 || frame.timeSinceFirstFrame > 600) {
      smooth.value = -1;
      play();
    }
  }, false);

  const start = () => {
    if (started.current) return;
    started.current = true;
    // The overlay now covers the screen exactly like the native splash: swap without a flash.
    SplashScreen.hideAsync()
      .catch(() => {})
      .finally(() => gate.setActive(true));
  };

  // If layout never reports (it always should), don't leave the app behind a splash.
  useEffect(() => {
    const t = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => {});
      onDone();
    }, 3000);
    return () => {
      clearTimeout(t);
      gate.setActive(false);
    };
  }, [onDone, gate]);

  const overlay = useAnimatedStyle(() => ({ opacity: out.value }));
  const skyStyle = useAnimatedStyle(() => ({ opacity: sky.value }));
  // The themed tiles are opaque from tiles = 0.625; the neutral mark under them only goes
  // after that, so the crossfade never shows two half-transparent marks.
  const nativeMark = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, (0.9 - tiles.value) / 0.3)) }));
  // The back tile comes in from the top right, the front tile from the bottom left.
  const backStyle = useAnimatedStyle(() => {
    const d = slides ? (1 - tiles.value) * NUDGE : 0;
    return { opacity: Math.min(1, tiles.value * 1.6), transform: [{ translateX: d }, { translateY: -d }] };
  });
  const frontStyle = useAnimatedStyle(() => {
    const d = slides ? (1 - tiles.value) * NUDGE : 0;
    return { opacity: Math.min(1, tiles.value * 1.6), transform: [{ translateX: -d }, { translateY: d }] };
  });
  const lightStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, light.value),
    transform: [{ scale: reduceMotion ? 1 : slides ? 0.85 + 0.15 * light.value : 0.92 + 0.08 * light.value }],
  }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.base, overlay]} pointerEvents="none" onLayout={start} accessible={false} importantForAccessibility="no-hide-descendants">
      <Animated.View style={[StyleSheet.absoluteFill, skyStyle]}>
        <LinearGradient colors={theme.sky} start={{ x: 0, y: 0 }} end={{ x: 0.25, y: 1 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <View style={styles.center}>
        <View style={styles.mark}>
          <Animated.Image source={NATIVE_MARK} style={[styles.layer, nativeMark]} />
          <Animated.Image source={layers.back} style={[styles.layer, backStyle]} />
          <Animated.Image source={layers.front} style={[styles.layer, frontStyle]} />
          <Animated.Image source={layers.light} style={[styles.layer, lightStyle]} />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: { backgroundColor: NATIVE_BG, zIndex: 100 },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  mark: { width: MARK, height: MARK },
  layer: { position: 'absolute', left: 0, top: 0, width: MARK, height: MARK },
});

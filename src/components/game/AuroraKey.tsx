import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { AURORA_MAX, chargeOf } from '../../engine';
import { feedback } from '../../feedback/feedback';
import { useStrings } from '../../i18n';
import { useAppStore } from '../../state/appStore';
import { useReduceMotion } from '../../state/environment';
import { alpha, colors, easing, fonts, keyTones, type KeyTone, themed } from '../../theme';
import { Icon } from '../Icon';
import { Key } from '../primitives';

const AURORA_TONE: KeyTone = { top: '#B8FBEA', bottom: '#86D9F0', depth: '#3A88A8', text: '#06262A', glow: '#78D9F5' };

/**
 * The aurora power in the dock: a meter that fills with strong merges, and a key that lights
 * up when full. Pressing it while full arms "light up"; pressing again cancels. `urge` (the board
 * is locked and this is the only way on) keeps it breathing until it is used.
 */
export function AuroraKey({ aiming, urge = false, onPress }: { aiming: boolean; urge?: boolean; onPress: () => void }) {
  const t = useStrings();
  const reduceMotion = useReduceMotion();
  const charge = useAppStore((s) => chargeOf(s.session.board));
  const ready = charge >= AURORA_MAX;
  const fill = useSharedValue(charge / AURORA_MAX);
  const pop = useSharedValue(1);
  const wasReady = useRef(ready);

  useEffect(() => {
    fill.set(withTiming(charge / AURORA_MAX, { duration: reduceMotion ? 0 : 420, easing: easing.enter }));
  }, [charge, fill, reduceMotion]);

  // One celebratory pulse when the meter fills (no loop: nothing runs while it waits).
  useEffect(() => {
    if (ready && !wasReady.current) {
      feedback.auroraReady();
      if (!reduceMotion) pop.set(withSequence(withTiming(1.08, { duration: 140, easing: easing.enter }), withTiming(1, { duration: 220, easing: easing.inOut })));
    }
    wasReady.current = ready;
  }, [ready, pop, reduceMotion]);

  useEffect(() => {
    if (!urge || reduceMotion) return;
    pop.set(withRepeat(withSequence(withTiming(1.07, { duration: 420, easing: easing.inOut }), withTiming(1, { duration: 420, easing: easing.inOut })), -1));
    return () => {
      cancelAnimation(pop);
      pop.set(withTiming(1, { duration: 120 }));
    };
  }, [urge, pop, reduceMotion]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.get() * 100}%` }));
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }] }));
  const tone = ready ? AURORA_TONE : keyTones.ink;

  return (
    <Animated.View style={[styles.wrap, popStyle, urge && styles.urge]}>
      <Key
        label={ready ? t.aurora.readyA11y : t.aurora.a11y(charge, AURORA_MAX)}
        onPress={onPress}
        disabled={!ready && !aiming}
        tone={aiming ? keyTones.gold : tone}
        height={58}
        depth={6}
        contentStyle={styles.content}
      >
        <View style={styles.row}>
          <Icon name="spark" size={17} color={ready || aiming ? tone.text : colors.aurora.cyan} />
          <Text style={[styles.label, { color: ready || aiming ? (aiming ? keyTones.gold.text : tone.text) : colors.text.secondary }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>
            {aiming ? t.aurora.cancel : ready ? t.aurora.ready : t.aurora.label}
          </Text>
        </View>
        {!ready && !aiming ? (
          <View style={styles.track}>
            <Animated.View style={[styles.fill, fillStyle]}>
              <LinearGradient colors={[colors.aurora.emerald, colors.aurora.cyan, colors.aurora.lavender]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
            </Animated.View>
          </View>
        ) : null}
      </Key>
    </Animated.View>
  );
}

const styles = themed(() => StyleSheet.create({
  wrap: { flex: 1 },
  urge: { borderRadius: 18, boxShadow: `0 0 18px ${alpha(AURORA_TONE.glow ?? colors.aurora.cyan, 0.75)}` },
  content: { gap: 6, paddingHorizontal: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { fontFamily: fonts.displayBold, fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase' },
  track: { alignSelf: 'stretch', height: 6, borderRadius: 3, backgroundColor: alpha('#000000', 0.35), overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3, overflow: 'hidden', boxShadow: `0 0 6px ${alpha(colors.aurora.cyan, 0.6)}` },
}));

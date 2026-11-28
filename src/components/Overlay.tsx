import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReduceMotion } from '../state/environment';
import { colors, duration, easing, OUTLINE, radius, space, themed } from '../theme';
import { LinearGradient } from 'expo-linear-gradient';

interface Props {
  children: ReactNode;
  /** Called by scrim tap / Android back. Omit to make the overlay require an explicit choice. */
  onDismiss?: () => void;
  variant?: 'modal' | 'sheet';
  /** Delay before appearing (lets a 2048 tile be seen before the celebration). */
  delay?: number;
}

/**
 * Shared modal language: an opaque-enough midnight scrim, a navy surface with a lit top
 * edge, 30 radius, 24 padding. Enter 260 ms (rise + fade), exit 180 ms.
 */
export function Overlay({ children, onDismiss, variant = 'modal', delay = 0 }: Props) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onDismiss?.();
      return true; // never fall through to navigation while an overlay is open
    });
    return () => sub.remove();
  }, [onDismiss]);

  const scrimIn = FadeIn.duration(duration.overlayIn).delay(delay);
  const cardIn = reduceMotion
    ? FadeIn.duration(duration.standard).delay(delay)
    : FadeInDown.duration(duration.overlayIn).delay(delay).easing(easing.enter).withInitialValues({ transform: [{ translateY: 16 }] });
  const cardOut = reduceMotion ? FadeOut.duration(duration.overlayOut) : FadeOutDown.duration(duration.overlayOut).withInitialValues({ transform: [{ translateY: 0 }] });

  const sheet = variant === 'sheet';
  return (
    <View style={[StyleSheet.absoluteFill, styles.root, sheet && styles.rootSheet]}>
      <Animated.View entering={scrimIn} exiting={FadeOut.duration(duration.overlayOut)} style={[StyleSheet.absoluteFill, styles.scrim]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onDismiss} accessible={false} importantForAccessibility="no" />
      </Animated.View>
      <Animated.View
        entering={cardIn}
        exiting={cardOut}
        accessibilityViewIsModal
        style={[
          styles.card,
          sheet
            ? [styles.sheet, { paddingBottom: Math.max(insets.bottom, space[4]) + space[4] }]
            : { marginTop: insets.top, marginBottom: insets.bottom },
        ]}
      >
        <LinearGradient colors={[colors.panel.top, colors.panel.bottom]} style={StyleSheet.absoluteFill} />
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.rim, { borderRadius: sheet ? 0 : radius.modal - 3 }, sheet && styles.rimSheet]} />
        <ScrollView bounces={false} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  root: { zIndex: 50, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space[5] },
  rootSheet: { justifyContent: 'flex-end', paddingHorizontal: 0 },
  scrim: { backgroundColor: colors.scrim },
  card: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '92%',
    backgroundColor: colors.panel.bottom,
    borderRadius: radius.modal,
    borderWidth: 3,
    borderColor: OUTLINE,
    boxShadow: `0 7px 0 0 ${OUTLINE}, 0 30px 60px rgba(5,4,30,0.55)`,
    overflow: 'hidden',
  },
  sheet: {
    maxWidth: 560,
    borderRadius: 0,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    // A sheet sits on the screen edge: no slab under it.
    borderBottomWidth: 0,
    boxShadow: `0 -10px 40px rgba(5,4,30,0.45)`,
  },
  content: { padding: space[6], gap: space[5] },
  rim: { borderWidth: 2, borderColor: colors.panel.rim, borderBottomColor: 'rgba(0,0,0,0.15)' },
  rimSheet: { borderTopLeftRadius: radius.sheet - 3, borderTopRightRadius: radius.sheet - 3 },
}));

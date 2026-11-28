import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { isDone, missionById } from '../engine';
import { formatNumber, useLanguage, useStrings } from '../i18n';
import { missionName } from '../presentation/missions';
import { useAppStore } from '../state/appStore';
import { useReduceMotion } from '../state/environment';
import { alpha, colors, easing, fonts, keyTones, slab, space, type } from '../theme';
import { Icon } from './Icon';
import { Overlay } from './Overlay';
import { PrimaryButton } from './primitives';

function useMissionCount() {
  const missions = useAppStore((s) => s.missions);
  const done = missions.ids.filter((id) => isDone(missions, id)).length;
  return { missions, done, total: missions.ids.length };
}

/** "✓ 1/3" pill for the Home HUD; opens the missions sheet. */
export function MissionsPill({ onPress }: { onPress: () => void }) {
  const t = useStrings();
  const { done, total } = useMissionCount();
  const all = done === total;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={t.missions.pillA11y(done, total)} hitSlop={8} style={[styles.pill, all && styles.pillDone]}>
      <Icon name="daily" size={14} color={all ? colors.aurora.champagne : colors.aurora.mint} />
      <Text style={[styles.pillText, all && { color: colors.aurora.champagne }]} allowFontScaling={false}>
        {t.missions.pill(done, total)}
      </Text>
    </Pressable>
  );
}

export function MissionsSheet({ onClose }: { onClose: () => void }) {
  const t = useStrings();
  const lang = useLanguage();
  const { missions } = useMissionCount();
  return (
    <Overlay onDismiss={onClose} variant="sheet">
      <View style={styles.grabber} />
      <Text style={type.modalTitle} accessibilityRole="header">
        {t.missions.title}
      </Text>
      <View style={styles.list}>
        {missions.ids.map((id) => {
          const m = missionById(id);
          if (!m) return null;
          const p = Math.min(missions.progress[id] ?? 0, m.target);
          const done = isDone(missions, id);
          const showCount = m.target > 1 && m.kind !== 'tile' && m.kind !== 'combo';
          return (
            <View key={id} style={[styles.row, done && styles.rowDone]} accessible accessibilityLabel={`${missionName(t, lang, id)}. ${done ? t.missions.done : `${p}/${m.target}`}`}>
              <View style={[styles.check, done && styles.checkDone]}>{done ? <Text style={styles.checkMark}>✓</Text> : null}</View>
              <View style={styles.flex}>
                <Text style={[styles.name, done && styles.nameDone]}>{missionName(t, lang, id)}</Text>
                {!done && m.target > 1 ? (
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${(p / m.target) * 100}%` }]} />
                  </View>
                ) : null}
              </View>
              <Text style={[styles.count, done && { color: colors.aurora.champagne }]}>{done ? t.missions.done : showCount ? `${formatNumber(p, lang)}/${formatNumber(m.target, lang)}` : ''}</Text>
            </View>
          );
        })}
      </View>
      <Text style={type.caption}>{t.missions.resets}</Text>
      <PrimaryButton label={t.missions.close} onPress={onClose} />
    </Overlay>
  );
}

/**
 * Pops a small "MISSION DONE · …" banner in the game when a move completes a mission. One
 * banner at a time; a new completion replaces it.
 */
export function MissionToast() {
  const t = useStrings();
  const lang = useLanguage();
  const reduceMotion = useReduceMotion();
  const [text, setText] = useState('');
  const o = useSharedValue(0);
  const y = useSharedValue(0);
  useEffect(
    () =>
      useAppStore.subscribe((st, prev) => {
        const d = st.missionDone;
        if (!d || d === prev.missionDone) return;
        setText(d.ids.map((id) => missionName(t, lang, id)).join(' · '));
        o.set(withDelay(240, withSequence(withTiming(1, { duration: 180 }), withTiming(1, { duration: 1800 }), withTiming(0, { duration: 300, easing: easing.exit }))));
        y.set(reduceMotion ? 0 : -10);
        if (!reduceMotion) y.set(withDelay(240, withTiming(0, { duration: 260, easing: easing.enter })));
      }),
    [t, lang, o, y, reduceMotion],
  );
  const style = useAnimatedStyle(() => ({ opacity: o.get(), transform: [{ translateY: y.get() }] }));
  return (
    <Animated.View pointerEvents="none" style={[styles.toastLayer, style]} accessibilityLiveRegion="polite">
      {text ? (
        <View style={styles.toast}>
          <Text style={styles.toastEyebrow}>✓ {t.missions.toast}</Text>
          <Text style={styles.toastText} numberOfLines={1} adjustsFontSizeToFit>
            {text}
          </Text>
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 11, height: 34, borderRadius: 17, backgroundColor: alpha(colors.surface.raised, 0.9), borderWidth: 1, borderColor: alpha(colors.aurora.mint, 0.35) },
  pillDone: { borderColor: alpha(colors.aurora.champagne, 0.5) },
  pillText: { fontFamily: fonts.display, fontSize: 13, color: colors.aurora.mint },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.border.default, marginTop: -space[2] },
  list: { gap: space[2] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[3], borderRadius: 16, backgroundColor: alpha(colors.surface.raised, 0.8), borderWidth: 1, borderColor: colors.border.subtle },
  rowDone: { borderColor: alpha(colors.aurora.champagne, 0.35) },
  check: { width: 26, height: 26, borderRadius: 9, borderWidth: 2, borderColor: colors.border.default, alignItems: 'center', justifyContent: 'center' },
  checkDone: { backgroundColor: keyTones.gold.bottom, borderColor: keyTones.gold.bottom, boxShadow: slab(2, keyTones.gold.depth) },
  checkMark: { fontFamily: fonts.display, fontSize: 14, color: keyTones.gold.text },
  flex: { flex: 1, gap: 6 },
  name: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, color: colors.text.primary },
  nameDone: { color: colors.text.secondary },
  track: { height: 5, borderRadius: 3, backgroundColor: alpha('#000000', 0.35), overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3, backgroundColor: colors.aurora.mint },
  count: { fontFamily: fonts.displayBold, fontSize: 12, color: colors.text.tertiary },
  toastLayer: { position: 'absolute', left: 0, right: 0, top: 0, alignItems: 'center', zIndex: 20 },
  toast: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, backgroundColor: keyTones.gold.bottom, boxShadow: `${slab(3, keyTones.gold.depth)}, 0 10px 24px ${alpha(colors.aurora.champagne, 0.35)}`, alignItems: 'center', maxWidth: 320 },
  toastEyebrow: { fontFamily: fonts.display, fontSize: 10, letterSpacing: 1.2, color: keyTones.gold.text },
  toastText: { fontFamily: fonts.bold, fontSize: 13, color: keyTones.gold.text },
});

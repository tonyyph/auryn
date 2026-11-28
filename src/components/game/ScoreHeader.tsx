import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming, ZoomIn } from 'react-native-reanimated';
import { isNewBest } from '../../engine';
import { formatNumber, useLanguage, useStrings } from '../../i18n';
import { useAppStore } from '../../state/appStore';
import { useReduceMotion } from '../../state/environment';
import { duration, easing, fonts, keyTones, OUTLINE, space, tabular, type KeyTone, themed } from '../../theme';
import { Icon } from '../Icon';
import { dropText, Sticker, STROKE } from '../primitives';

/**
 * HUD: the run's score huge on the left, the record on a tilted plate on the right.
 * Values use tabular figures in fixed-height rows, so changing digits never shifts layout.
 */
export function ScoreHeader() {
  const t = useStrings();
  const lang = useLanguage();
  const reduceMotion = useReduceMotion();
  const shown = useShownScore();
  const score = useCountUp(shown, reduceMotion);
  const committed = useAppStore((s) => s.session.board.score);
  const bestAtStart = useAppStore((s) => s.session.bestAtStart);
  const storedBest = useAppStore((s) => s.stats.bestScore);
  // While this run holds the record, the plate follows the shown score, not the committed one.
  const dailyBest = useAppStore((s) => (s.mode === 'daily' ? s.daily.best : null));
  // The daily keeps its own record, separate from the classic game's.
  const best = dailyBest !== null ? Math.max(dailyBest, score) : storedBest === committed ? Math.max(bestAtStart, score) : storedBest;
  // The very first run beats a record of 0 on its first merge; that isn't news.
  const beating = useAppStore((s) => isNewBest(s.session)) && score > bestAtStart && bestAtStart > 0;
  return (
    <View style={styles.row}>
      <Counter label={t.game.score} tone={keyTones.blue} flex={1.35} a11y={`${t.game.score} ${shown}`}>
        <Text style={[styles.value, { color: keyTones.blue.text }, dropText(keyTones.blue.depth, 2)]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} maxFontSizeMultiplier={1.15}>
          {formatNumber(score, lang)}
        </Text>
        <ScoreDelta />
      </Counter>
      <Counter label={t.game.best} tone={keyTones.gold} flex={1} a11y={`${beating ? t.game.newBest : t.game.best} ${best}`} icon>
        <Text style={[styles.value, styles.valueBest, { color: keyTones.gold.text }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} maxFontSizeMultiplier={1.15}>
          {formatNumber(best, lang)}
        </Text>
        {beating ? (
          <Animated.View entering={reduceMotion ? FadeIn.duration(200) : ZoomIn.duration(260).easing(easing.enter)} style={styles.stickerPos}>
            <Sticker text={t.game.newBest} tone={keyTones.violet} rotate={6} />
          </Animated.View>
        ) : null}
      </Counter>
    </View>
  );
}

/** A framed game counter: outlined, the tone's gradient, a shine, a small label over a big number. */
function Counter({ label, tone, flex, a11y, icon, children }: { label: string; tone: KeyTone; flex: number; a11y: string; icon?: boolean; children: ReactNode }) {
  return (
    <View style={[styles.counter, { flex, backgroundColor: tone.bottom, boxShadow: `0 5px 0 0 ${OUTLINE}` }]} accessible accessibilityLabel={a11y}>
      <LinearGradient colors={[tone.top, tone.bottom]} style={[StyleSheet.absoluteFill, styles.counterFill]} />
      <View pointerEvents="none" style={styles.counterShine} />
      <View style={styles.counterLabel}>
        {icon ? <Icon name="trophy" size={12} color={tone.text} /> : null}
        <Text style={[styles.label, { color: tone.text }]} maxFontSizeMultiplier={1.2}>
          {label}
        </Text>
      </View>
      {children}
    </View>
  );
}

/**
 * The score as the board shows it: a move's points land when its tiles merge (the resolve
 * moment), not when the swipe commits. Undo, new game and restore show immediately.
 */
function useShownScore() {
  const [shown, setShown] = useState(() => useAppStore.getState().session.board.score);
  const reduceMotion = useReduceMotion();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsub = useAppStore.subscribe((st, prev) => {
      if (st.transition === prev.transition && st.session.board.score === prev.session.board.score) return;
      clearTimeout(timer);
      const value = st.session.board.score;
      if (st.transition !== prev.transition && st.transition.kind === 'move') {
        timer = setTimeout(() => setShown(value), reduceMotion ? duration.instant : duration.resolve);
      } else {
        setShown(value);
      }
    });
    return () => {
      clearTimeout(timer);
      unsub();
    };
  }, [reduceMotion]);
  return shown;
}

/**
 * Rolls the number up to `target` (ease-out, ≈320 ms) instead of jumping. Going down
 * (undo, new game) is immediate: those are resets, not earnings.
 */
function useCountUp(target: number, reduceMotion: boolean) {
  const [value, setValue] = useState(target);
  const from = useRef(target);
  const current = useRef(target);
  useEffect(() => {
    if (reduceMotion || target <= current.current) {
      current.current = target;
      setValue(target);
      return;
    }
    from.current = current.current;
    const start = Date.now();
    const span = target - from.current;
    const ms = Math.min(520, 240 + Math.log10(span + 1) * 70);
    // ≈30 updates a second is plenty for a number and halves the re-renders at 120 Hz.
    const timer = setInterval(() => {
      const k = Math.min(1, (Date.now() - start) / ms);
      const eased = 1 - (1 - k) ** 3;
      const v = k >= 1 ? target : Math.round(from.current + span * eased);
      current.current = v;
      setValue(v);
      if (k >= 1) clearInterval(timer);
    }, 33);
    return () => clearInterval(timer);
  }, [target, reduceMotion]);
  return value;
}

/**
 * "+32" popping beside the score. One label per move (the move's total); a new move
 * replaces the label rather than stacking. Positioned absolutely: nothing reflows.
 */
function ScoreDelta() {
  const reduceMotion = useReduceMotion();
  const [amount, setAmount] = useState(0);
  const o = useSharedValue(0);
  const y = useSharedValue(0);
  const s = useSharedValue(1);

  useEffect(
    () =>
      useAppStore.subscribe((st, prev) => {
        const tr = st.transition;
        if (tr === prev.transition) return;
        if (tr.kind !== 'move') {
          o.set(0);
          return;
        }
        if (tr.result.scoreGained <= 0) return;
        setAmount(tr.result.scoreGained);
        // Pops when the tiles merge, together with the score itself.
        const lag = reduceMotion ? duration.instant : duration.resolve;
        o.set(withDelay(lag, withSequence(withTiming(1, { duration: 80 }), withTiming(1, { duration: 260 }), withTiming(0, { duration: duration.scoreDelta - 260, easing: easing.exit }))));
        y.set(0);
        if (!reduceMotion) {
          y.set(withDelay(lag, withTiming(-14, { duration: duration.scoreDelta + 80, easing: easing.enter })));
          s.set(1);
          s.set(withDelay(lag, withSequence(withTiming(1.25, { duration: 90 }), withTiming(1, { duration: 160 }))));
        }
      }),
    [o, y, s, reduceMotion],
  );

  const style = useAnimatedStyle(() => ({ opacity: o.get(), transform: [{ translateY: y.get() }, { scale: s.get() }] }));
  return (
    <Animated.View style={[styles.delta, style]} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Text style={styles.deltaText} allowFontScaling={false}>
        +{amount}
      </Text>
    </Animated.View>
  );
}

export const SCORE_HEADER_HEIGHT = 74;

const styles = themed(() => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: space[3], minHeight: SCORE_HEADER_HEIGHT, paddingBottom: 5 },
  counter: { height: 64, borderRadius: 18, borderWidth: STROKE, borderColor: OUTLINE, paddingHorizontal: space[3], justifyContent: 'center' },
  counterFill: { borderRadius: 15 },
  counterShine: { position: 'absolute', top: 3, left: 8, right: 8, height: '32%', borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.22)' },
  counterLabel: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  label: { fontFamily: fonts.display, fontSize: 10.5, letterSpacing: 1.2, textTransform: 'uppercase' },
  value: { fontFamily: fonts.display, fontSize: 30, lineHeight: 36, color: '#FFFFFF', ...tabular },
  valueBest: { fontSize: 22, lineHeight: 30 },
  stickerPos: { position: 'absolute', top: -16, right: -4 },
  delta: { position: 'absolute', right: 10, top: -18 },
  deltaText: { fontFamily: fonts.display, fontSize: 20, color: '#7CF3D0', ...tabular, ...dropText(OUTLINE, 2) },
}));

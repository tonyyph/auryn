import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConfirmDialog, DailyResultModal, HowToPlaySheet } from '../components/dialogs';
import { homeIntro } from '../components/home/intro';
import { MergeHero } from '../components/home/MergeHero';
import { Icon, type IconName } from '../components/Icon';
import { MissionsSheet, useMissionCount } from '../components/missions';
import { Key, TextButton } from '../components/primitives';
import { Shimmer } from '../components/Shimmer';
import { dailyKeyOf, dateKey, dayNumber, isGameOver, maxTile, previousKey } from '../engine';
import { feedback } from '../feedback/feedback';
import { formatNumber, useLanguage, useStrings } from '../i18n';
import { useAppStore } from '../state/appStore';
import { useReduceMotion } from '../state/environment';
import { alpha, colors, easing, fonts, keyTones, radius, space, tabular, type } from '../theme';

let launchedIntoGame = false;

const LOGO_TILT = [-7, 4, -3, 6, -5];

/**
 * Home, read top to bottom: record and streak, the title with the core move drawn in real
 * tiles, one Play, the daily challenge, and the nav. Colour has jobs: mint is the aurora and
 * merge feedback, champagne is achievement and the main call to action, violet is the daily.
 */
export default function Home() {
  const t = useStrings();
  const lang = useLanguage();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const board = useAppStore((s) => s.session.board);
  const largest = useAppStore((s) => s.stats.largestTile);
  const [confirmNew, setConfirmNew] = useState(false);
  const [howTo, setHowTo] = useState(false);
  const params = useLocalSearchParams<{ missions?: string; result?: string }>();
  const [resultOpen, setResultOpen] = useState(params.result === '1' || params.result === 'share');
  const [missionsOpen, setMissionsOpen] = useState(params.missions === '1');
  const [today, setToday] = useState(() => dateKey(new Date()));
  const classicOnBoard = useAppStore((s) => s.mode === 'classic');
  const inProgress = classicOnBoard && board.moves > 0 && !isGameOver(board);

  // The hero: the player's real best merge once there is one (4 and up), otherwise the
  // first merge everyone makes, 2 + 2 → 4.
  const hasRecord = largest >= 4;
  const heroInput = hasRecord ? largest / 2 : 2;
  const [introId, setIntroId] = useState(0);

  // Home is where the daily ends: back here, the classic game returns to the board, and the
  // day is re-read so the daily card and the missions flip at midnight. A real arrival also
  // plays the merge intro (once per hero value), unless this launch is passing straight
  // through to a saved run.
  useFocusEffect(
    useCallback(() => {
      useAppStore.getState().leaveDaily();
      const day = dateKey(new Date());
      useAppStore.getState().refreshMissions(day);
      setToday(day);
      const s = useAppStore.getState();
      const passingThrough = !launchedIntoGame && s.session.board.moves > 0 && !isGameOver(s.session.board);
      const input = s.stats.largestTile >= 4 ? s.stats.largestTile / 2 : 2;
      if (!passingThrough && !homeIntro.still && homeIntro.playedFor !== input) {
        homeIntro.playedFor = input;
        setIntroId((n) => n + 1);
      }
    }, []),
  );
  const first = useRef(true);

  // Returning players go straight back to their run on cold launch; Home stays underneath.
  useEffect(() => {
    if (first.current && !launchedIntoGame && inProgress) {
      launchedIntoGame = true;
      router.push('/game');
    }
    first.current = false;
    launchedIntoGame = true;
  }, [inProgress]);

  const pad = width < 360 ? space[4] : space[5];
  const compact = height < 720;
  const contentW = Math.min(width - pad * 2, 440);
  const logoSize = Math.min(compact ? 46 : 60, contentW / 4.6);
  const enter = (i: number) => (reduceMotion ? FadeIn.duration(220) : FadeInDown.duration(420).delay(i * 60).easing(easing.enter).withInitialValues({ transform: [{ translateY: 12 }] }));
  const daily = useAppStore((s) => s.daily);
  const todayResult = daily.last?.key === today ? daily.last : null;

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.root}
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + space[2], paddingBottom: insets.bottom + space[3], paddingHorizontal: pad }]}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={[styles.column, { width: contentW }]}>
          <Animated.View entering={enter(0)}>
            <TopBar today={today} />
          </Animated.View>

          <View style={[styles.hero, compact && styles.heroCompact]}>
            <Animated.View entering={enter(1)} style={styles.logo} accessible accessibilityRole="header" accessibilityLabel={t.brand}>
              {t.brand.split('').map((ch, i) => (
                <LogoLetter key={i} ch={ch} index={i} size={logoSize} />
              ))}
            </Animated.View>
            <Text style={styles.tagline} maxFontSizeMultiplier={1.4}>
              {t.home.tagline}
            </Text>
            <View
              style={[styles.heroArt, compact && styles.heroArtCompact]}
              accessible
              accessibilityLabel={
                hasRecord ? t.home.recordA11y(formatNumber(heroInput, lang), formatNumber(heroInput * 2, lang)) : `${t.home.swipeHint}. ${t.home.mergeA11y('2', '4')}`
              }
            >
              <MergeHero input={heroInput} width={contentW} playId={introId} still={reduceMotion || homeIntro.still || introId === 0} />
            </View>
            <Text style={[styles.heroLabel, { color: hasRecord ? colors.aurora.champagne : colors.aurora.mint }]} maxFontSizeMultiplier={1.4}>
              {hasRecord ? t.home.recordLabel : t.home.swipeHint}
            </Text>
          </View>

          <Animated.View entering={enter(2)} style={styles.actions}>
            <PlayButton
              width={contentW}
              label={inProgress ? t.home.resume : t.home.play}
              meta={inProgress ? t.home.resumeMeta(formatNumber(board.score, lang), formatNumber(maxTile(board), lang)) : t.home.freshMeta}
              onPress={() => {
                // A finished run can't be continued: start the fresh board the label promises.
                if (isGameOver(useAppStore.getState().session.board)) useAppStore.getState().newGame();
                router.push('/game');
              }}
            />
            {inProgress ? (
              <View style={styles.newRun}>
                <TextButton label={t.home.newGame} icon="plus" onPress={() => setConfirmNew(true)} />
              </View>
            ) : null}
            <DailyCard
              width={contentW}
              today={today}
              onPlay={() => {
                if (useAppStore.getState().enterDaily(today)) router.push('/game');
              }}
              onResult={() => setResultOpen(true)}
            />
          </Animated.View>

          <Animated.View entering={enter(3)} style={styles.nav}>
            <NavItem icon="trophy" label={t.home.statistics} onPress={() => router.push('/stats')} />
            <MissionsNavItem onPress={() => setMissionsOpen(true)} />
            <NavItem icon="help" label={t.home.howToPlay} onPress={() => setHowTo(true)} />
            <NavItem icon="settings" label={t.home.settings} onPress={() => router.push('/settings')} />
          </Animated.View>
        </View>
      </ScrollView>

      {confirmNew ? (
        <ConfirmDialog
          title={t.restart.title}
          body={t.restart.body}
          confirm={t.restart.confirm}
          cancel={t.restart.cancel}
          onCancel={() => setConfirmNew(false)}
          onConfirm={() => {
            setConfirmNew(false);
            useAppStore.getState().newGame();
            router.push('/game');
          }}
        />
      ) : null}
      {howTo ? <HowToPlaySheet onClose={() => setHowTo(false)} /> : null}
      {resultOpen && todayResult ? <DailyResultModal result={todayResult} delay={0} closeLabel={t.daily.close} onClose={() => setResultOpen(false)} autoShare={params.result === 'share'} /> : null}
      {missionsOpen ? <MissionsSheet onClose={() => setMissionsOpen(false)} /> : null}
    </View>
  );
}

/** Record on the left, streak on the right: quiet, labelled, real values. */
function TopBar({ today }: { today: string }) {
  const t = useStrings();
  const lang = useLanguage();
  const best = useAppStore((s) => s.stats.bestScore);
  const last = useAppStore((s) => s.daily.last);
  const streak = last && (last.key === today || last.key === previousKey(today)) ? last.streak : 0;
  return (
    <View style={styles.topBar}>
      <View style={styles.stat} accessible accessibilityLabel={best > 0 ? `${t.home.best} ${best}` : t.home.noBest}>
        <Icon name="trophy" size={16} color={colors.aurora.champagne} />
        <View>
          <Text style={styles.statLabel} maxFontSizeMultiplier={1.3}>
            {t.home.best}
          </Text>
          <Text style={styles.statValue} numberOfLines={1} maxFontSizeMultiplier={1.3}>
            {best > 0 ? formatNumber(best, lang) : '—'}
          </Text>
        </View>
      </View>
      <View style={[styles.stat, styles.statRight]} accessible accessibilityLabel={t.daily.streakLabel(streak)}>
        <View style={styles.statRightText}>
          <Text style={styles.statLabel} maxFontSizeMultiplier={1.3}>
            {t.home.streak}
          </Text>
          <Text style={styles.statValue} maxFontSizeMultiplier={1.3}>
            {streak}
          </Text>
        </View>
        <Text style={[styles.flame, streak === 0 && styles.flameOff]} maxFontSizeMultiplier={1.2}>
          🔥
        </Text>
      </View>
    </View>
  );
}

/** One logo letter at its fixed tilt. Static on purpose: a moving title reads as jitter. */
function LogoLetter({ ch, index, size }: { ch: string; index: number; size: number }) {
  return (
    <Text
      allowFontScaling={false}
      style={[
        type.logo,
        styles.logoLetter,
        { fontSize: size, lineHeight: Math.round(size * 1.25), transform: [{ rotate: `${LOGO_TILT[index % LOGO_TILT.length]}deg` }, { translateY: index % 2 ? 3 : -2 }] },
        index === 2 && styles.logoAccent,
      ]}
    >
      {ch}
    </Text>
  );
}

/** The main call to action: champagne, full width, one tap into the game. */
function PlayButton({ width, label, meta, onPress }: { width: number; label: string; meta: string; onPress: () => void }) {
  const tone = keyTones.gold;
  // Keys have a fixed face height: grow it with the system text size so nothing clips.
  const { fontScale } = useWindowDimensions();
  const h = Math.round(72 + (Math.min(fontScale, 1.4) - 1) * 70);
  return (
    <Key label={`${label}. ${meta}`} onPress={onPress} tone={tone} height={h} depth={6} radius={radius.button + 4} style={{ width }} contentStyle={styles.playContent}>
      <View style={[styles.playIcon, { backgroundColor: tone.text }]}>
        <Icon name="play" size={20} color={tone.top} />
      </View>
      <View style={styles.flex}>
        <Text style={[styles.playLabel, { color: tone.text }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={1.3}>
          {label}
        </Text>
        <Text style={[styles.playMeta, { color: alpha(tone.text, 0.78) }]} numberOfLines={2} maxFontSizeMultiplier={1.3}>
          {meta}
        </Text>
      </View>
      <Shimmer width={width} height={h} radius={radius.button + 4} period={5200} sweep={1000} offset={2200} strength={0.35} />
    </Key>
  );
}

/**
 * The daily challenge, with what a tap does today: play (one run, same board for all),
 * continue an unfinished run, or see the saved result again.
 */
function DailyCard({ width, today, onPlay, onResult }: { width: number; today: string; onPlay: () => void; onResult: () => void }) {
  const t = useStrings();
  const lang = useLanguage();
  const daily = useAppStore((s) => s.daily);
  const day = dayNumber(today);
  const last = daily.last;
  const done = last?.key === today;
  const running = !done && daily.session !== null && dailyKeyOf(daily.session) === today && daily.session.board.moves > 0 ? daily.session : null;
  const tone = keyTones.violet;
  const line = done ? t.daily.done(formatNumber(last.score, lang)) : running ? t.daily.inProgress(formatNumber(running.board.score, lang)) : t.daily.invite;
  const action = done ? t.daily.viewResult : running ? t.daily.continue : t.daily.play;
  const { fontScale } = useWindowDimensions();
  const big = fontScale > 1.25;
  const h = Math.round(66 + (Math.min(fontScale, 1.4) - 1) * 90);
  return (
    <Key
      label={`${t.daily.titleN(day)}. ${line}. ${t.daily.limit}. ${action}`}
      onPress={() => (done ? onResult() : onPlay())}
      tone={tone}
      height={h}
      depth={3}
      radius={radius.button}
      style={{ width }}
      contentStyle={styles.dailyContent}
    >
      <View style={styles.flex}>
        <View style={styles.dailyTitleRow}>
          <Text style={[styles.dailyTitle, { color: tone.text }]} numberOfLines={big ? 2 : 1} maxFontSizeMultiplier={1.3}>
            {t.daily.titleN(day)}
          </Text>
          {!done && !running && !big ? (
            <View style={[styles.limit, { borderColor: alpha(tone.text, 0.35) }]}>
              <Text style={[styles.limitText, { color: tone.text }]} maxFontSizeMultiplier={1.2}>
                {t.daily.limit}
              </Text>
            </View>
          ) : null}
        </View>
        <Text style={[styles.dailyLine, { color: alpha(tone.text, 0.82) }]} numberOfLines={2} maxFontSizeMultiplier={1.3}>
          {line}
        </Text>
      </View>
      <View style={[styles.dailyGo, { backgroundColor: tone.text }]}>
        <Text style={[styles.dailyGoText, { color: tone.top }]} numberOfLines={2} maxFontSizeMultiplier={1.2}>
          {action}
        </Text>
      </View>
    </Key>
  );
}

/** Light nav item: a flat icon well and its label, at least 44 × 44 to touch. */
function NavItem({ icon, label, onPress, badge }: { icon: IconName; label: string; onPress: () => void; badge?: string | null }) {
  return (
    <Pressable
      onPress={() => {
        feedback.tap();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${label}, ${badge}` : label}
      hitSlop={4}
      style={({ pressed }) => [styles.navItem, pressed && styles.navPressed]}
    >
      <View style={styles.navWell}>
        <Icon name={icon} size={21} color={colors.text.primary} />
        {badge ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText} allowFontScaling={false}>
              {badge}
            </Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.navLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={1.3}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Missions, with its real "done/total" badge until all three are done. */
function MissionsNavItem({ onPress }: { onPress: () => void }) {
  const t = useStrings();
  const { done, total } = useMissionCount();
  return <NavItem icon="daily" label={t.home.missions} onPress={onPress} badge={done < total ? t.missions.pill(done, total) : null} />;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flexGrow: 1, alignItems: 'center' },
  column: { flexGrow: 1 },
  flex: { flex: 1 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 40 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statRight: { justifyContent: 'flex-end' },
  statRightText: { alignItems: 'flex-end' },
  statLabel: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, color: colors.text.tertiary },
  statValue: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 20, color: colors.text.primary, ...tabular },
  flame: { fontSize: 18 },
  flameOff: { opacity: 0.35 },
  hero: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: space[4] },
  heroCompact: { paddingVertical: space[2] },
  logo: { flexDirection: 'row', alignItems: 'center' },
  logoAccent: { color: colors.aurora.mint, textShadowColor: alpha(colors.aurora.mint, 0.7), textShadowRadius: 22 },
  logoLetter: { textShadowColor: alpha(colors.aurora.emerald, 0.4), textShadowRadius: 16, textShadowOffset: { width: 0, height: 0 }, marginHorizontal: 0.5 },
  tagline: { marginTop: 2, fontFamily: fonts.semibold, fontSize: 14, letterSpacing: 0.4, color: colors.text.secondary },
  heroArt: { marginTop: space[6], marginBottom: space[3] },
  heroArtCompact: { marginTop: space[3], marginBottom: space[2] },
  heroLabel: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  actions: { gap: space[3], alignItems: 'center' },
  playContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space[4], paddingHorizontal: space[5] },
  playIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', paddingLeft: 3 },
  playLabel: { fontFamily: fonts.display, fontSize: 26, lineHeight: 33, letterSpacing: -0.2 },
  playMeta: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 17, ...tabular },
  newRun: { marginTop: -space[2], marginBottom: -space[1] },
  dailyContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space[3], paddingHorizontal: space[4] },
  dailyTitleRow: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  dailyTitle: { flexShrink: 1, fontFamily: fonts.display, fontSize: 16, lineHeight: 21 },
  limit: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1 },
  limitText: { fontFamily: fonts.bold, fontSize: 10.5 },
  dailyLine: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 17 },
  dailyGo: { borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6, minHeight: 32, alignItems: 'center', justifyContent: 'center', maxWidth: 116 },
  dailyGoText: { fontFamily: fonts.bold, fontSize: 13, textAlign: 'center' },
  nav: { flexDirection: 'row', justifyContent: 'space-between', marginTop: space[5] },
  navItem: { flex: 1, alignItems: 'center', gap: 6, minHeight: 44, paddingVertical: 2 },
  navPressed: { opacity: 0.6 },
  navWell: {
    width: 52,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: alpha(colors.surface.raised, 0.55),
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  navLabel: { fontFamily: fonts.semibold, fontSize: 12, color: colors.text.secondary },
  badge: {
    position: 'absolute',
    top: -8,
    right: -12,
    minWidth: 28,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    backgroundColor: colors.aurora.mint,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.background.base,
  },
  badgeText: { fontFamily: fonts.bold, fontSize: 11, color: colors.button.primaryText },
});

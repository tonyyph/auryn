import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConfirmDialog, DailyResultModal, HowToPlaySheet } from '../components/dialogs';
import { homeIntro } from '../components/home/intro';
import { MergeHero } from '../components/home/MergeHero';
import { Icon, type IconName } from '../components/Icon';
import { MissionsSheet, useMissionCount } from '../components/missions';
import { Badge, dropText, IconButton, Key, KeyLabel, Ribbon, Sticker, STROKE, Surface } from '../components/primitives';
import { Shimmer } from '../components/Shimmer';
import { dailyKeyOf, dateKey, dayNumber, isGameOver, maxTile, currentStreak } from '../engine';
import { formatNumber, useLanguage, useStrings } from '../i18n';
import { useAppStore } from '../state/appStore';
import { useReduceMotion } from '../state/environment';
import { alpha, easing, fonts, keyTones, OUTLINE, space, tabular, type, type KeyTone, skin, themed } from '../theme';


const LOGO_TILT = [-7, 4, -3, 6, -5];

/**
 * Home as a game lobby: resource bars on top, a colourful title on a ribbon, the player's
 * best merge on a framed panel, one huge green PLAY, the daily challenge as an event card,
 * and a dock of chunky buttons.
 */
export default function Home() {
  const t = useStrings();
  const lang = useLanguage();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const board = useAppStore((s) => s.session.board);
  const largest = useAppStore((s) => s.stats.largestTile);
  const params = useLocalSearchParams<{ missions?: string; result?: string }>();
  const [confirmNew, setConfirmNew] = useState(false);
  const [howTo, setHowTo] = useState(false);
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
      const passingThrough = !homeIntro.launched && s.session.board.moves > 0 && !isGameOver(s.session.board);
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
    if (first.current && !homeIntro.launched && inProgress) {
      homeIntro.launched = true;
      router.push('/game');
    }
    first.current = false;
    homeIntro.launched = true;
  }, [inProgress]);

  const pad = width < 360 ? space[4] : space[5];
  const compact = height < 720;
  const contentW = Math.min(width - pad * 2, 440);
  const logoSize = Math.min(compact ? 44 : 66, contentW / 4.3);
  const enter = (i: number) =>
    reduceMotion
      ? FadeIn.duration(220)
      : FadeInDown.duration(420)
          .delay(i * 60)
          .easing(easing.enter)
          .withInitialValues({ transform: [{ translateY: 12 }] });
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
            <TopBar today={today} onSettings={() => router.push('/settings')} />
          </Animated.View>

          <View style={[styles.hero, compact && styles.heroCompact]}>
            <Animated.View entering={enter(1)} style={styles.titleBlock} accessible accessibilityRole="header" accessibilityLabel={t.brand}>
              <View style={styles.logo}>
                {t.brand.split('').map((ch, i) => (
                  <LogoLetter key={i} ch={ch} index={i} size={logoSize} />
                ))}
              </View>
              <Ribbon text={t.home.tagline} tone={keyTones.violet} style={styles.tagRibbon} />
            </Animated.View>

            <Animated.View entering={enter(2)} style={[styles.heroPanelWrap, compact && styles.heroPanelCompact]}>
              <Surface radius={24} style={styles.heroPanel}>
                <View
                  style={[styles.heroInner, compact && styles.heroInnerCompact]}
                  accessible
                  accessibilityLabel={hasRecord ? t.home.recordA11y(formatNumber(heroInput, lang), formatNumber(heroInput * 2, lang)) : `${t.home.swipeHint}. ${t.home.mergeA11y('2', '4')}`}
                >
                  <MergeHero input={heroInput} width={compact ? contentW - 90 : contentW - 32} playId={introId} still={reduceMotion || homeIntro.still || introId === 0} />
                  {!hasRecord ? (
                    <Text style={[styles.hint, dropText(OUTLINE, 1.5)]} maxFontSizeMultiplier={1.3}>
                      {t.home.swipeHint}
                    </Text>
                  ) : null}
                </View>
              </Surface>
              <Ribbon text={hasRecord ? t.home.recordLabel : t.home.exampleLabel} tone={hasRecord ? keyTones.gold : keyTones.blue} style={styles.panelRibbon} />
            </Animated.View>
          </View>

          <Animated.View entering={enter(3)} style={[styles.actions, compact && styles.actionsCompact]}>
            <View style={styles.playRow}>
              <PlayButton
                compact={compact}
                width={inProgress ? contentW - 74 - space[3] : contentW}
                label={inProgress ? t.home.resume : t.home.play}
                meta={inProgress ? t.home.resumeMeta(formatNumber(board.score, lang), formatNumber(maxTile(board), lang)) : t.home.freshMeta}
                onPress={() => {
                  // A finished run can't be continued: start the fresh board the label promises.
                  if (isGameOver(useAppStore.getState().session.board)) useAppStore.getState().newGame();
                  router.push('/game');
                }}
              />
              {/* New run sits beside Play as a smaller key, only when there is a run to replace. */}
              {inProgress ? <NewRunKey compact={compact} label={t.home.newGame} onPress={() => setConfirmNew(true)} /> : null}
            </View>
            <DailyCard
              compact={compact}
              width={contentW}
              today={today}
              onPlay={() => {
                if (useAppStore.getState().enterDaily(today)) router.push('/game');
              }}
              onResult={() => setResultOpen(true)}
            />
          </Animated.View>

          <Animated.View entering={enter(4)} style={[styles.dock, compact && styles.dockCompact]}>
            <DockButton icon="trophy" label={t.home.statistics} tone={keyTones.gold} onPress={() => router.push('/stats')} />
            <MissionsDockButton onPress={() => setMissionsOpen(true)} />
            <DockButton icon="help" label={t.home.howToPlay} tone={keyTones.blue} onPress={() => setHowTo(true)} />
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

/** "New run" beside Play: a square key with a plus and a short label. */
function NewRunKey({ label, onPress, compact }: { label: string; onPress: () => void; compact: boolean }) {
  const tone = keyTones.blue;
  const { fontScale } = useWindowDimensions();
  const h = Math.round((compact ? 68 : 80) + (Math.min(fontScale, 1.4) - 1) * 70);
  return (
    <Key label={label} onPress={onPress} tone={tone} height={h} depth={9} radius={22} style={styles.newRunKey} contentStyle={styles.newRunContent}>
      <Icon name="plus" size={24} color={tone.text} />
      <KeyLabel text={label} tone={tone} size={10.5} lines={2} style={styles.newRunLabel} />
    </Key>
  );
}

/** Resource bar: an outlined dark capsule with its icon in a coin that pokes out on the left. */
function ResourceBar({ icon, coin, label, value, a11y }: { icon: React.ReactNode; coin: string; label: string; value: string; a11y: string }) {
  return (
    <View style={styles.resource} accessible accessibilityLabel={a11y}>
      <View style={styles.resourceBar}>
        <Text style={styles.resourceLabel} maxFontSizeMultiplier={1.2}>
          {label}
        </Text>
        <Text style={[styles.resourceValue, dropText(OUTLINE, 1.5)]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
          {value}
        </Text>
      </View>
      <View style={[styles.coin, { backgroundColor: coin }]}>{icon}</View>
    </View>
  );
}

function TopBar({ today, onSettings }: { today: string; onSettings: () => void }) {
  const t = useStrings();
  const lang = useLanguage();
  const best = useAppStore((s) => s.stats.bestScore);
  const last = useAppStore((s) => s.daily.last);
  const streak = currentStreak(last, today);
  return (
    <View style={styles.topBar}>
      <ResourceBar
        icon={<Icon name="trophy" size={17} color={keyTones.gold.text} />}
        coin={keyTones.gold.top}
        label={t.home.best}
        value={best > 0 ? formatNumber(best, lang) : '—'}
        a11y={best > 0 ? `${t.home.best} ${best}` : t.home.noBest}
      />
      <ResourceBar
        icon={
          <Text style={styles.flame} maxFontSizeMultiplier={1.1}>
            🔥
          </Text>
        }
        coin="#FF7A3D"
        label={t.home.streak}
        value={String(streak)}
        a11y={t.daily.streakLabel(streak)}
      />
      <View style={styles.topSpacer} />
      <IconButton icon="settings" label={t.home.settings} onPress={onSettings} size={44} />
    </View>
  );
}

/** One logo letter: its own colour, a fixed tilt, a heavy ink drop. Static on purpose. */
function LogoLetter({ ch, index, size }: { ch: string; index: number; size: number }) {
  return (
    <Text
      allowFontScaling={false}
      style={[
        type.logo,
        styles.logoLetter,
        {
          // Each letter wears the skin's colour for it; without one, white with a mint accent.
          color: skin().logo?.[index % 5] ?? (index === 2 ? '#91F4DA' : '#F1F5FF'),
          fontSize: size,
          lineHeight: Math.round(size * 1.25),
          transform: [{ rotate: `${LOGO_TILT[index % LOGO_TILT.length]}deg` }, { translateY: index % 2 ? 3 : -2 }],
        },
      ]}
    >
      {ch}
    </Text>
  );
}

/** The big green PLAY: the one thing Home wants you to press. */
function PlayButton({ width, label, meta, onPress, compact }: { width: number; label: string; meta: string; onPress: () => void; compact: boolean }) {
  const tone = keyTones.mint;
  const { fontScale } = useWindowDimensions();
  const h = Math.round((compact ? 68 : 80) + (Math.min(fontScale, 1.4) - 1) * 70);
  return (
    <Key label={`${label}. ${meta}`} onPress={onPress} tone={tone} height={h} depth={9} radius={26} style={{ width }} contentStyle={styles.playContent}>
      <View style={styles.playIcon}>
        <Icon name="play" size={24} color={tone.bottom} />
      </View>
      <View style={styles.flex}>
        <KeyLabel text={label} tone={tone} size={compact ? 24 : 30} style={styles.upper} fit />
        <Text style={[styles.playMeta, dropText(tone.depth, 1.5)]} numberOfLines={fontScale > 1.25 ? 2 : 1} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={1.3}>
          {meta}
        </Text>
      </View>
      <Shimmer width={width} height={h} radius={26} period={5200} sweep={1000} offset={2200} strength={0.35} />
    </Key>
  );
}

/**
 * The daily challenge as an event card: calendar coin, the challenge number, what today
 * holds, and a gold action (play, continue, or see the saved result).
 */
function DailyCard({ width, today, onPlay, onResult, compact }: { width: number; today: string; onPlay: () => void; onResult: () => void; compact: boolean }) {
  const t = useStrings();
  const lang = useLanguage();
  const daily = useAppStore((s) => s.daily);
  const day = dayNumber(today);
  const last = daily.last;
  const done = last?.key === today;
  const running = !done && daily.session !== null && dailyKeyOf(daily.session) === today && daily.session.board.moves > 0 ? daily.session : null;
  const tone = keyTones.violet;
  // A friend's challenge for today names the score to beat until the run is done.
  const rival = !done && daily.rival?.key === today ? daily.rival : null;
  const line = done
    ? t.daily.done(formatNumber(last.score, lang))
    : running
      ? t.daily.inProgress(formatNumber(running.board.score, lang)) + (rival ? ` · ${t.challenge.target(formatNumber(rival.score, lang))}` : '')
      : rival
        ? t.challenge.target(formatNumber(rival.score, lang))
        : t.daily.invite;
  const action = done ? t.daily.viewResult : running ? t.daily.continue : t.daily.play;
  const go = done ? t.daily.goResult : running ? t.daily.goContinue : t.daily.goPlay;
  const { fontScale } = useWindowDimensions();
  const big = fontScale > 1.25;
  const h = Math.round((compact ? 64 : 76) + (Math.min(fontScale, 1.4) - 1) * 90);
  return (
    <View style={{ width }}>
      <Key
        label={`${t.daily.titleN(day)}. ${line}. ${t.daily.limit}. ${action}`}
        onPress={() => (done ? onResult() : onPlay())}
        tone={tone}
        height={h}
        depth={7}
        radius={22}
        style={{ width }}
        contentStyle={styles.dailyContent}
      >
        <View style={styles.calendar}>
          <Icon name="daily" size={22} color={keyTones.gold.text} />
        </View>
        <View style={styles.flex}>
          <KeyLabel text={t.daily.titleN(day)} tone={tone} size={16} lines={big ? 2 : 1} />
          <Text style={[styles.dailyLine, dropText(tone.depth, 1.5)]} numberOfLines={2} maxFontSizeMultiplier={1.3}>
            {line}
          </Text>
        </View>
        <View style={styles.dailyGo}>
          <Text style={[styles.dailyGoText, dropText(keyTones.gold.depth, 1)]} numberOfLines={2} maxFontSizeMultiplier={1.2}>
            {go}
          </Text>
        </View>
      </Key>
      {/* "1 run a day", slapped on the corner like an event tag. */}
      {!done && !running ? <Sticker text={t.daily.limit} tone={keyTones.gold} rotate={5} style={styles.limitTag} /> : null}
    </View>
  );
}

/** Dock: a chunky square button with its label underneath. */
function DockButton({ icon, label, tone, onPress, badge }: { icon: IconName; label: string; tone: KeyTone; onPress: () => void; badge?: string | null }) {
  return (
    <View style={styles.dockItem}>
      <Key label={badge ? `${label}, ${badge}` : label} onPress={onPress} tone={tone} height={54} depth={6} radius={18} style={styles.dockKey}>
        <Icon name={icon} size={24} color={tone.text} />
      </Key>
      {badge ? <Badge text={badge} style={styles.dockBadge} /> : null}
      <Text style={[styles.dockLabel, dropText(OUTLINE, 1.5)]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={1.3}>
        {label}
      </Text>
    </View>
  );
}

/** Missions in the dock, with a red badge until all three are done. */
function MissionsDockButton({ onPress }: { onPress: () => void }) {
  const t = useStrings();
  const { done, total } = useMissionCount();
  return <DockButton icon="daily" label={t.home.missions} tone={keyTones.blue} onPress={onPress} badge={done < total ? t.missions.pill(done, total) : null} />;
}

const styles = themed(() =>
  StyleSheet.create({
    root: { flex: 1 },
    scroll: { flexGrow: 1, alignItems: 'center' },
    column: { flexGrow: 1 },
    flex: { flex: 1 },
    upper: { textTransform: 'uppercase' },
    topBar: { flexDirection: 'row', alignItems: 'center', gap: space[5], minHeight: 48, paddingLeft: 12 },
    topSpacer: { flex: 1 },
    resource: { justifyContent: 'center' },
    resourceBar: {
      marginLeft: 0,
      paddingLeft: 30,
      paddingRight: 14,
      height: 38,
      minWidth: 104,
      borderRadius: 19,
      backgroundColor: alpha('#0B0F2E', 0.72),
      borderWidth: STROKE,
      borderColor: OUTLINE,
      justifyContent: 'center',
    },
    resourceLabel: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 12, color: '#B9C3F5' },
    resourceValue: { fontFamily: fonts.display, fontSize: 15, lineHeight: 19, color: '#FFFFFF', ...tabular },
    coin: {
      position: 'absolute',
      left: -12,
      width: 40,
      height: 40,
      borderRadius: 20,
      borderWidth: STROKE,
      borderColor: OUTLINE,
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: `0 3px 0 0 ${OUTLINE}`,
    },
    flame: { fontSize: 19 },
    hero: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: space[3] },
    heroCompact: { paddingVertical: space[1] },
    titleBlock: { alignItems: 'center' },
    logo: { flexDirection: 'row', alignItems: 'center' },
    logoLetter: { marginHorizontal: 1, textShadowColor: OUTLINE, textShadowOffset: { width: 0, height: 5 }, textShadowRadius: 0.5 },
    tagRibbon: { marginTop: -4, transform: [{ rotate: '-2deg' }] },
    heroPanelWrap: { alignSelf: 'stretch', marginTop: space[6], paddingTop: 14 },
    heroPanelCompact: { marginTop: space[2] },
    heroInnerCompact: { paddingTop: 20, paddingBottom: 6 },
    actionsCompact: { gap: space[2], marginTop: 0 },
    dockCompact: { marginTop: space[3] },
    heroPanel: { alignSelf: 'stretch' },
    heroInner: { paddingTop: 26, paddingBottom: 14, alignItems: 'center', gap: space[2] },
    panelRibbon: { position: 'absolute', top: 0, alignSelf: 'center' },
    hint: { fontFamily: fonts.bold, fontSize: 14, color: '#FFFFFF' },
    actions: { gap: space[3], alignItems: 'center', marginTop: space[2] },
    playContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space[4], paddingHorizontal: space[5] },
    playIcon: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: '#FFFFFF',
      borderWidth: STROKE,
      borderColor: OUTLINE,
      alignItems: 'center',
      justifyContent: 'center',
      paddingLeft: 3,
    },
    playMeta: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#E9FFEF', ...tabular },
    playRow: { flexDirection: 'row', gap: space[3], alignSelf: 'stretch' },
    newRunKey: { width: 74 },
    newRunContent: { paddingHorizontal: 4, gap: 4 },
    newRunLabel: { textAlign: 'center', textTransform: 'uppercase' },
    dailyContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space[3], paddingHorizontal: space[3] },
    calendar: {
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor: keyTones.gold.top,
      borderWidth: STROKE,
      borderColor: OUTLINE,
      alignItems: 'center',
      justifyContent: 'center',
      transform: [{ rotate: '-6deg' }],
    },
    dailyLine: { fontFamily: fonts.bold, fontSize: 12.5, lineHeight: 16, color: '#F1E8FF' },
    dailyGo: {
      borderRadius: 14,
      paddingHorizontal: 12,
      paddingVertical: 7,
      minHeight: 34,
      minWidth: 64,
      maxWidth: 112,
      backgroundColor: keyTones.gold.bottom,
      borderWidth: STROKE,
      borderColor: OUTLINE,
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: `0 3px 0 0 ${OUTLINE}`,
    },
    limitTag: { position: 'absolute', top: -12, right: 16 },
    dailyGoText: { fontFamily: fonts.display, fontSize: 13, color: keyTones.gold.text, textAlign: 'center', textTransform: 'uppercase' },
    dock: { flexDirection: 'row', justifyContent: 'space-between', marginTop: space[5] },
    dockItem: { width: '29%', alignItems: 'center', gap: 6 },
    dockKey: { alignSelf: 'stretch' },
    dockBadge: { top: -8, right: -6 },
    dockLabel: { fontFamily: fonts.display, fontSize: 11, color: '#FFFFFF', textTransform: 'uppercase', letterSpacing: 0.3 },
  }),
);

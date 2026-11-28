import { router, useFocusEffect, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { cancelAnimation, Easing, FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { ConfirmDialog, HowToPlaySheet } from '../components/dialogs';
import { Icon, type IconName } from '../components/Icon';
import { NumberTile } from '../components/NumberTile';
import { Key, Sticker } from '../components/primitives';
import { Shimmer } from '../components/Shimmer';
import { dailyKeyOf, dateKey, dayNumber, isGameOver, maxTile, previousKey } from '../engine';
import { shareFromDaily, type ShareData } from '../presentation/share';
import { ShareSheet } from '../components/ShareSheet';
import { MissionsPill, MissionsSheet } from '../components/missions';
import { formatNumber, useLanguage, useStrings } from '../i18n';
import { useAppStore } from '../state/appStore';
import { useEnvironment, useReduceMotion } from '../state/environment';
import { slab, alpha, colors, easing, fonts, keyTones, radius, shade, space, tabular, tileMaterial, type, type KeyTone } from '../theme';

let launchedIntoGame = false;

/** A menu key wearing a tile's material, so the menu reads as a board you can press. */
function tileTone(value: number): KeyTone {
  const m = tileMaterial(value);
  return { top: m.top, bottom: m.bottom, depth: shade(m.bottom, 0.6), text: m.number, glow: m.tier === 'satin' ? undefined : m.glow };
}

const LOGO_TILT = [-7, 4, -3, 6, -5];

export default function Home() {
  const t = useStrings();
  const lang = useLanguage();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const board = useAppStore((s) => s.session.board);
  const best = useAppStore((s) => s.stats.bestScore);
  const [confirmNew, setConfirmNew] = useState(false);
  const [howTo, setHowTo] = useState(false);
  const [share, setShare] = useState<ShareData | null>(null);
  const params = useLocalSearchParams<{ missions?: string }>();
  const [missionsOpen, setMissionsOpen] = useState(params.missions === '1');
  const [today, setToday] = useState(() => dateKey(new Date()));
  // Home is where the daily ends: back here, the classic game returns to the board, and the
  // day is re-read so the card flips at midnight.
  useFocusEffect(
    useCallback(() => {
      useAppStore.getState().leaveDaily();
      const day = dateKey(new Date());
      useAppStore.getState().refreshMissions(day);
      setToday(day);
    }, []),
  );
  const classicOnBoard = useAppStore((s) => s.mode === 'classic');
  const inProgress = classicOnBoard && board.moves > 0 && !isGameOver(board);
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
  const boardW = Math.min(width - pad * 2, 440);
  const logoSize = Math.min(compact ? 50 : 62, (boardW - 24) / 4.6);
  const enter = (i: number) => (reduceMotion ? FadeIn.duration(220) : FadeInDown.duration(420).delay(i * 60).easing(easing.enter).withInitialValues({ transform: [{ translateY: 14 }] }));

  return (
    <View style={[styles.root, { paddingTop: insets.top + space[2], paddingBottom: insets.bottom + space[3], paddingHorizontal: pad }]}>
      <Animated.View entering={enter(0)} style={styles.hudRow}>
      <View style={styles.hud} accessible accessibilityLabel={best > 0 ? `${t.home.best} ${best}` : t.home.noBest}>
          <View style={styles.trophy}>
            <Icon name="trophy" size={16} strokeWidth={2.1} color={colors.text.celebration} />
          </View>
          <View>
            <Text style={type.hud}>{t.home.best}</Text>
            <Text style={[styles.bestValue, best === 0 && styles.bestEmpty]} numberOfLines={1}>
              {best > 0 ? formatNumber(best, lang) : t.home.noBest}
            </Text>
          </View>
        </View>
        <MissionsPill onPress={() => setMissionsOpen(true)} />
      </Animated.View>

      <View style={[styles.hero, compact && { marginTop: space[3] }]}>
        <Animated.View entering={enter(1)} style={styles.logo} accessible accessibilityRole="header" accessibilityLabel={t.brand}>
          {t.brand.split('').map((ch, i) => (
            <LogoLetter key={i} ch={ch} index={i} size={logoSize} />
          ))}
        </Animated.View>
        <Animated.View entering={enter(2)} style={styles.stickerRow}>
          <Sticker text={t.home.sticker} tone={keyTones.violet} rotate={-5} />
        </Animated.View>
        <Animated.Text entering={enter(3)} style={styles.tagline} maxFontSizeMultiplier={1.3}>
          {t.home.tagline}
        </Animated.Text>
      </View>

      <View style={styles.spacer}>
        <Showcase />
      </View>

      <Animated.View entering={enter(4)}>
        <DailyKey
          width={boardW}
          today={today}
          onPlay={() => {
            if (useAppStore.getState().enterDaily(today)) router.push('/game');
          }}
          onShare={setShare}
        />
      </Animated.View>

      <MenuBoard width={boardW}>
        {(cell) => (
          <>
            <Slot cell={cell} col={0} row={0} w={3} h={2} index={0} reduceMotion={reduceMotion}>
              <PlayKey
                cell={cell}
                label={inProgress ? t.home.resume : t.home.play}
                meta={inProgress ? t.home.resumeMeta(formatNumber(board.score, lang), formatNumber(maxTile(board), lang)) : t.home.freshMeta}
                onPress={() => {
                  // The label promises a fresh board, so a finished run is cleared first
                  // (it already counted as finished) instead of reopening on "Board locked".
                  if (isGameOver(useAppStore.getState().session.board)) useAppStore.getState().newGame();
                  router.push('/game');
                }}
              />
            </Slot>
            <Slot cell={cell} col={3} row={0} index={1} reduceMotion={reduceMotion}>
              <MenuKey cell={cell} icon="trophy" label={t.home.statistics} tone={tileTone(256)} onPress={() => router.push('/stats')} />
            </Slot>
            <Slot cell={cell} col={3} row={1} index={2} reduceMotion={reduceMotion}>
              <MenuKey cell={cell} icon="settings" label={t.home.settings} tone={tileTone(64)} onPress={() => router.push('/settings')} />
            </Slot>
            <Slot cell={cell} col={0} row={2} w={2} index={3} reduceMotion={reduceMotion}>
              <MenuKey cell={cell} icon="help" label={t.home.howToPlay} tone={tileTone(16)} onPress={() => setHowTo(true)} wide />
            </Slot>
            {inProgress ? (
              <Slot cell={cell} col={2} row={2} w={2} index={4} reduceMotion={reduceMotion}>
                <MenuKey cell={cell} icon="plus" label={t.home.newGame} tone={tileTone(512)} onPress={() => setConfirmNew(true)} wide />
              </Slot>
            ) : (
              <>
                <Slot cell={cell} col={2} row={2} index={4} reduceMotion={reduceMotion} decorative>
                  <NumberTile value={2} side={cell.side} />
                </Slot>
                <Slot cell={cell} col={3} row={2} index={5} reduceMotion={reduceMotion} decorative>
                  <NumberTile value={4} side={cell.side} />
                </Slot>
              </>
            )}
          </>
        )}
      </MenuBoard>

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
      {share ? <ShareSheet data={share} onClose={() => setShare(null)} /> : null}
      {missionsOpen ? <MissionsSheet onClose={() => setMissionsOpen(false)} /> : null}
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
        { fontSize: size, lineHeight: Math.round(size * 1.25), transform: [{ rotate: `${LOGO_TILT[index % LOGO_TILT.length]}deg` }, { translateY: index % 2 ? 4 : -2 }] },
        index === 2 && styles.logoAccent,
      ]}
    >
      {ch}
    </Text>
  );
}

/**
 * Home stays mounted under the game screen. Ambient loops only run while Home is the
 * screen on top, the app is in the foreground, and motion is allowed.
 */
function useAmbient() {
  const reduceMotion = useReduceMotion();
  const active = useEnvironment((s) => s.active);
  const focused = useIsFocused();
  return active && focused && !reduceMotion;
}

/**
 * The trophy shelf: the biggest tile this player has ever made, lit in its own colour on a
 * pedestal, between the step below it and the locked goal above it. New players see 2048
 * as their first goal. Everything is static except one slow glow breath, which only runs
 * while Home is on top (see useAmbient).
 */
function Showcase() {
  const t = useStrings();
  const lang = useLanguage();
  const reduceMotion = useReduceMotion();
  const ambient = useAmbient();
  const largest = useAppStore((s) => s.stats.largestTile);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const breathe = useSharedValue(0.5);
  useEffect(() => {
    if (!ambient) {
      cancelAnimation(breathe);
      return;
    }
    breathe.set(withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [ambient, breathe]);
  const glowStyle = useAnimatedStyle(() => ({ opacity: 0.55 + breathe.get() * 0.45 }));

  const fresh = largest < 8;
  const hero = fresh ? 2048 : largest;
  const prev = fresh ? 4 : Math.max(2, largest / 2);
  const next = fresh ? 2048 : largest * 2;
  const m = tileMaterial(hero);
  // Leave room for the caption (≈52) and the side chips; never crowd the menu board.
  const side = Math.round(Math.max(64, Math.min(124, box.h - 70, box.w * 0.34)));
  const chip = Math.round(side * 0.46);
  const glow = side * 2.6;
  const show = box.h >= 120;
  const enter = (d: number) => (reduceMotion ? FadeIn.duration(220) : ZoomIn.duration(420).delay(d).easing(easing.enter));

  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      accessible={show}
      accessibilityLabel={fresh ? `${t.home.firstGoal}: 2048` : t.home.showcaseLabel(formatNumber(largest, lang), formatNumber(next, lang))}
    >
      {show ? (
        <View style={styles.showcase} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <View style={{ width: box.w, height: side + 18, alignItems: 'center', justifyContent: 'center' }}>
            {/* Static radial light in the hero's colour; only its opacity breathes. */}
            <Animated.View pointerEvents="none" style={[styles.showGlow, { width: glow, height: glow }, glowStyle]}>
              <Svg width="100%" height="100%">
                <Defs>
                  <RadialGradient id="showGlow" cx="50%" cy="50%" r="50%">
                    <Stop offset="0" stopColor={m.glow} stopOpacity={0.42} />
                    <Stop offset="0.4" stopColor={m.glow} stopOpacity={0.14} />
                    <Stop offset="1" stopColor={m.glow} stopOpacity={0} />
                  </RadialGradient>
                </Defs>
                <Rect width="100%" height="100%" fill="url(#showGlow)" />
              </Svg>
            </Animated.View>
            {/* Pedestal: a lit ellipse the hero stands on. */}
            <View pointerEvents="none" style={[styles.pedestal, { width: side * 1.25, height: side * 0.22, top: side * 0.9 + 9, borderColor: alpha(m.glow, 0.3), backgroundColor: alpha(m.glow, 0.12), boxShadow: `0 0 24px ${alpha(m.glow, 0.35)}` }]} />
            <View style={styles.shelfRow}>
              {/* Entering animations own `transform`, so each tilt lives on an inner view. */}
              <Animated.View entering={enter(180)} style={styles.sideChip}>
                <View style={{ transform: [{ rotate: '-10deg' }] }}>
                  <NumberTile value={prev} side={chip} dim />
                </View>
              </Animated.View>
              <Animated.View entering={enter(60)}>
                <View style={{ transform: [{ rotate: '-5deg' }], opacity: fresh ? 0.82 : 1 }}>
                  <NumberTile value={hero} side={side} />
                </View>
              </Animated.View>
              {/* A new player's hero already is the goal: no locked chip repeating it. */}
              {fresh ? (
                <View style={{ width: chip }} />
              ) : (
              <Animated.View entering={enter(260)} style={styles.sideChip}>
                <View style={[styles.locked, { transform: [{ rotate: '9deg' }] }, { width: chip, height: chip, borderColor: alpha(tileMaterial(next).glow, 0.6) }]}>
                  <Icon name="spark" size={Math.round(chip * 0.26)} color={alpha(tileMaterial(next).glow, 0.8)} />
                  <Text style={[styles.lockedValue, { color: tileMaterial(next).glow, fontSize: Math.round(chip * (String(next).length > 3 ? 0.22 : 0.3)) }]} numberOfLines={1} allowFontScaling={false}>
                    {next}
                  </Text>
                </View>
              </Animated.View>
              )}
            </View>
          </View>
          <Animated.View entering={enter(320)} style={styles.caption}>
            <Text style={[type.eyebrow, { color: m.glow }]} maxFontSizeMultiplier={1.2}>
              {fresh ? t.home.firstGoal : t.home.showcase}
            </Text>
            <Text style={styles.captionBody} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>
              {fresh ? t.home.firstGoalNote : t.home.nextGoal(formatNumber(next, lang))}
            </Text>
          </Animated.View>
        </View>
      ) : null}
    </View>
  );
}

interface CellGeometry {
  side: number;
  gap: number;
}

/** A 4 × 3 board shell with empty sockets; menu keys sit in its cells. */
function MenuBoard({ width, children }: { width: number; children: (cell: CellGeometry) => ReactNode }) {
  const boardPad = width < 340 ? 9 : 12;
  const gap = width < 340 ? 7 : 9;
  const side = (width - boardPad * 2 - gap * 3) / 4;
  const height = boardPad * 2 + side * 3 + gap * 2;
  return (
    <View style={[styles.board, { width, height }]}>
      <View style={{ position: 'absolute', left: boardPad, top: boardPad }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {Array.from({ length: 12 }, (_, i) => (
          <View key={i} style={[styles.socket, { left: (i % 4) * (side + gap), top: Math.floor(i / 4) * (side + gap), width: side, height: side }]} />
        ))}
      </View>
      <View style={{ position: 'absolute', left: boardPad, top: boardPad, right: boardPad, bottom: boardPad }}>{children({ side, gap })}</View>
    </View>
  );
}

function Slot({ cell, col, row, w = 1, h = 1, index, reduceMotion, decorative, children }: { cell: CellGeometry; col: number; row: number; w?: number; h?: number; index: number; reduceMotion: boolean; decorative?: boolean; children: ReactNode }) {
  const span = (n: number) => cell.side * n + cell.gap * (n - 1);
  return (
    <Animated.View
      entering={reduceMotion ? FadeIn.duration(200) : ZoomIn.duration(240).delay(260 + index * 70).easing(easing.enter)}
      style={{ position: 'absolute', left: col * (cell.side + cell.gap), top: row * (cell.side + cell.gap), width: span(w), height: span(h) }}
      importantForAccessibility={decorative ? 'no-hide-descendants' : 'auto'}
      accessibilityElementsHidden={decorative}
      pointerEvents={decorative ? 'none' : 'auto'}
    >
      {children}
    </Animated.View>
  );
}

const MENU_DEPTH = 6;

/**
 * The daily challenge, one tap from Home: today's number, the streak, and what the tap will
 * do (play, continue, or share once today is done).
 */
function DailyKey({ width, today, onPlay, onShare }: { width: number; today: string; onPlay: () => void; onShare: (d: ShareData) => void }) {
  const t = useStrings();
  const lang = useLanguage();
  const daily = useAppStore((s) => s.daily);
  const day = dayNumber(today);
  const last = daily.last;
  const done = last?.key === today;
  const started = !done && daily.session !== null && dailyKeyOf(daily.session) === today && daily.session.board.moves > 0;
  const streak = last && (last.key === today || last.key === previousKey(today)) ? last.streak : 0;
  const tone = keyTones.violet;
  const meta = done ? t.daily.done(formatNumber(last.score, lang)) : started ? t.daily.resume : t.daily.meta;
  return (
    <Key
      label={t.daily.a11y(day, meta)}
      onPress={() => (done ? onShare(shareFromDaily(last)) : onPlay())}
      tone={tone}
      height={62}
      depth={MENU_DEPTH}
      radius={radius.tile + 2}
      style={{ width, alignSelf: 'center', marginBottom: space[3] }}
      contentStyle={styles.dailyContent}
    >
      <View style={[styles.dailyIcon, { backgroundColor: alpha(tone.text, 0.88) }]}>
        <Icon name="daily" size={20} color={tone.top} />
      </View>
      <View style={styles.dailyText}>
        <Text style={[styles.dailyTitle, { color: tone.text }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>
          {t.daily.title} · #{day}
        </Text>
        <Text style={[styles.dailyMeta, { color: alpha(tone.text, 0.75) }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>
          {meta}
        </Text>
      </View>
      {streak > 0 ? (
        <View style={[styles.dailyChip, { backgroundColor: alpha(tone.text, 0.14) }]}>
          <Text style={[styles.dailyChipText, { color: tone.text }]} allowFontScaling={false}>
            {t.daily.streak(streak)}
          </Text>
        </View>
      ) : null}
      <View style={[styles.dailyGo, { backgroundColor: tone.text }]}>
        <Icon name={done ? 'share' : 'play'} size={15} color={tone.top} />
      </View>
    </Key>
  );
}

function PlayKey({ cell, label, meta, onPress }: { cell: CellGeometry; label: string; meta: string; onPress: () => void }) {
  const tone = tileTone(2048);
  const ambient = useAmbient();
  const breathe = useSharedValue(0);
  useEffect(() => {
    if (!ambient) {
      cancelAnimation(breathe);
      breathe.set(withTiming(0.5, { duration: 200 }));
      return;
    }
    breathe.set(withRepeat(withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [ambient, breathe]);
  const glow = useAnimatedStyle(() => ({ opacity: 0.35 + breathe.get() * 0.65 }));
  const h = cell.side * 2 + cell.gap;
  const big = Math.min(40, cell.side * 0.5);
  return (
    <View>
      <Animated.View pointerEvents="none" style={[styles.playGlow, { height: h }, glow]} />
      <Key label={`${label}. ${meta}`} onPress={onPress} tone={tone} height={h - MENU_DEPTH} depth={MENU_DEPTH} radius={radius.tile + 4} contentStyle={styles.playContent}>
        <View style={styles.playTop}>
          <View style={[styles.playIcon, { backgroundColor: alpha(tone.text, 0.9) }]}>
            <Icon name="play" size={18} color={tone.top} />
          </View>
          <Text style={[styles.playTile, { color: alpha(tone.text, 0.55) }]}>2048</Text>
        </View>
        <View>
          <Text style={[styles.playLabel, { color: tone.text, fontSize: big, lineHeight: Math.round(big * 1.3) }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={1.2}>
            {label}
          </Text>
          <Text style={[styles.playMeta, { color: alpha(tone.text, 0.75) }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} maxFontSizeMultiplier={1.2}>
            {meta}
          </Text>
        </View>
        <Shimmer width={cell.side * 3 + cell.gap * 2} height={h - MENU_DEPTH} radius={radius.tile + 4} period={3400} sweep={1000} offset={900} strength={0.45} />
      </Key>
    </View>
  );
}

function MenuKey({ cell, icon, label, tone, onPress, wide }: { cell: CellGeometry; icon: IconName; label: string; tone: KeyTone; onPress: () => void; wide?: boolean }) {
  return (
    <Key label={label} onPress={onPress} tone={tone} height={cell.side - MENU_DEPTH} depth={MENU_DEPTH} radius={radius.tile} contentStyle={[styles.menuContent, wide && styles.menuWide]}>
      <Icon name={icon} size={wide ? 20 : 22} strokeWidth={2.3} color={tone.text} />
      <Text style={[type.control, styles.menuLabel, { color: tone.text }, wide && styles.menuLabelWide]} numberOfLines={wide || !label.includes(' ') ? 1 : 2} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={1.2}>
        {label}
      </Text>
    </Key>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, maxWidth: 560, width: '100%', alignSelf: 'center' },
  hudRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hud: { flexDirection: 'row', alignItems: 'center', gap: space[3], alignSelf: 'flex-start' },
  trophy: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: alpha(colors.aurora.champagne, 0.12),
    borderWidth: 1,
    borderColor: alpha(colors.aurora.champagne, 0.3),
  },
  bestValue: { fontFamily: fonts.displayBold, fontSize: 16, lineHeight: 21, color: colors.text.primary, ...tabular },
  bestEmpty: { fontFamily: fonts.medium, fontSize: 14, color: colors.text.secondary },
  hero: { marginTop: space[8], alignItems: 'flex-start' },
  logo: { flexDirection: 'row', alignItems: 'center', marginLeft: -2 },
  logoAccent: { color: colors.aurora.mint, textShadowColor: alpha(colors.aurora.mint, 0.8), textShadowRadius: 28 },
  logoLetter: { textShadowColor: alpha(colors.aurora.emerald, 0.55), textShadowRadius: 22, textShadowOffset: { width: 0, height: 0 }, marginRight: 1 },
  stickerRow: { marginTop: -6, marginLeft: space[8] },
  tagline: { marginTop: space[4], fontFamily: fonts.displayMedium, fontSize: 15, lineHeight: 22, color: colors.text.secondary, letterSpacing: 0.2 },
  spacer: { flex: 1, minHeight: space[5] },
  showcase: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space[3] },
  showGlow: { position: 'absolute' },
  pedestal: { position: 'absolute', borderRadius: 999, borderWidth: 1.5 },
  shelfRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space[4] },
  sideChip: { marginBottom: 4 },
  locked: { borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 1, backgroundColor: 'rgba(10,16,30,0.55)' },
  lockedValue: { fontFamily: fonts.display },
  caption: { alignItems: 'center', gap: 2 },
  captionBody: { fontFamily: fonts.displayMedium, fontSize: 14, lineHeight: 20, color: colors.text.secondary },
  board: {
    alignSelf: 'center',
    borderRadius: radius.board,
    backgroundColor: alpha(colors.surface.boardBottom, 0.92),
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderTopColor: colors.border.default,
    marginBottom: 4,
    boxShadow: `${slab(4, 'rgba(3, 6, 14, 0.85)')}, 0 24px 60px ${alpha(colors.shadow, 0.6)}`,
  },
  socket: { position: 'absolute', borderRadius: radius.cell, backgroundColor: colors.surface.cellTop, borderTopWidth: 2, borderTopColor: 'rgba(0,0,0,0.35)' },
  playGlow: { position: 'absolute', left: 0, right: 0, top: 0, borderRadius: radius.tile + 4, boxShadow: `0 0 34px 6px ${alpha(colors.aurora.champagne, 0.45)}` },
  playContent: { alignItems: 'stretch', justifyContent: 'space-between', paddingHorizontal: space[4], paddingVertical: space[4] },
  playTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  playIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingLeft: 2 },
  playTile: { fontFamily: fonts.display, fontSize: 13, letterSpacing: 1 },
  playLabel: { fontFamily: fonts.display, letterSpacing: -0.5, textTransform: 'uppercase' },
  playMeta: { fontFamily: fonts.bold, fontSize: 12.5, lineHeight: 17, marginTop: 2, ...tabular },
  dailyContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space[3], paddingHorizontal: space[3] },
  dailyIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  dailyText: { flex: 1 },
  dailyTitle: { fontFamily: fonts.display, fontSize: 16, lineHeight: 21, textTransform: 'uppercase' },
  dailyMeta: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16 },
  dailyChip: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10 },
  dailyChipText: { fontFamily: fonts.display, fontSize: 13 },
  dailyGo: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingLeft: 1 },
  menuContent: { gap: 6, paddingHorizontal: 6 },
  menuWide: { flexDirection: 'row', gap: space[2] },
  menuLabel: { textAlign: 'center', fontSize: 10, letterSpacing: 0.4 },
  menuLabelWide: { fontSize: 11.5 },
});

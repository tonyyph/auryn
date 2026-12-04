import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Confetti } from '../components/Confetti';
import { ConfirmDialog, DailyResultModal, GameOverModal, HowToPlaySheet, MilestoneModal } from '../components/dialogs';
import { ShareSheet } from '../components/ShareSheet';
import { MissionToast } from '../components/missions';
import { GameBoard, type GameBoardHandle } from '../components/game/GameBoard';
import { DirectionPad, GameControls, PAD_HEIGHT } from '../components/game/GameControls';
import { ComboCallout, TileLadder } from '../components/game/Hud';
import { ScoreHeader } from '../components/game/ScoreHeader';
import { IconButton, Sticker } from '../components/primitives';
import { dailyKeyOf, dayNumber, hasProgress, isGameOver, isNewBest, isStuck, maxTile, type Direction } from '../engine';
import { shareFromBoard, type ShareData } from '../presentation/share';
import { feedback } from '../feedback/feedback';
import { maybeAskForReview } from '../services/review';
import { formatNumber, useLanguage, useStrings } from '../i18n';
import { HINT_MOVES, useAppStore } from '../state/appStore';
import { triggerFlare, useEnvironment } from '../state/environment';
import { colors, computeGameLayout, fonts, keyTones, space, type, themed } from '../theme';

type Dialog = 'restart' | 'help' | null;

export default function Game() {
  const t = useStrings();
  const insets = useSafeAreaInsets();
  const { width, height, fontScale } = useWindowDimensions();
  const board = useAppStore((s) => s.session.board);
  const session = useAppStore((s) => s.session);
  const stats = useAppStore((s) => s.stats);
  const winPending = useAppStore((s) => s.winPending);
  const showPad = useAppStore((s) => s.settings.directionPad);
  const hintMoves = useAppStore((s) => s.onboarding.hintMoves);
  const active = useEnvironment((s) => s.active);
  const dayKey = useAppStore((s) => (s.mode === 'daily' ? dailyKeyOf(s.session) : null));
  const dailyResult = useAppStore((s) => (dayKey && s.daily.last?.key === dayKey ? s.daily.last : null));
  const rival = useAppStore((s) => (dayKey && s.daily.rival?.key === dayKey ? s.daily.rival : null));
  const lang = useLanguage();
  const [share, setShare] = useState<ShareData | null>(null);
  const [aiming, setAiming] = useState(false);
  const boardRef = useRef<GameBoardHandle>(null);
  const [idle, setIdle] = useState(true);
  const params = useLocalSearchParams<{ help?: string }>();
  const [dialog, setDialog] = useState<Dialog>(params.help === '1' ? 'help' : null);

  const layout = computeGameLayout({ width, height, insets, padHeight: showPad ? PAD_HEIGHT : 0, fontScale });
  const over = isGameOver(board);
  const showWin = winPending && idle;
  const showOver = over && idle && !winPending;
  const overlayOpen = dialog !== null || showWin || showOver || share !== null;
  // Anything that takes over the screen also stands the aurora down.
  const armed = aiming && !overlayOpen;
  // Locked board, full meter: swipes do nothing, so say so and point at Light up.
  const stuck = isStuck(board) && idle && !overlayOpen;

  // Milestone and game-over cues fire once per occurrence, when the board has settled.
  const winCue = useRef(false);
  useEffect(() => {
    if (showWin && !winCue.current) {
      winCue.current = true;
      triggerFlare();
      feedback.milestone();
    }
    if (!winPending) winCue.current = false;
  }, [showWin, winPending]);
  const stuckCue = useRef<string | null>(null);
  useEffect(() => {
    const key = `${session.gameId}:${board.moves}`;
    if (stuck && !armed && stuckCue.current !== key) {
      stuckCue.current = key;
      feedback.stuck();
    }
  }, [stuck, armed, session.gameId, board.moves]);
  const overCue = useRef<string | null>(null);
  useEffect(() => {
    const key = `${session.gameId}:${board.moves}`;
    if (showOver && overCue.current !== key) {
      overCue.current = key;
      feedback.gameOver();
    }
  }, [showOver, session.gameId, board.moves]);

  // Leaving the screen or the app mid-turn snaps the board to committed state.
  useFocusEffect(
    useCallback(() => {
      const ref = boardRef.current;
      return () => ref?.settle();
    }, []),
  );
  useEffect(() => {
    if (!active) boardRef.current?.settle();
  }, [active]);

  const move = useCallback((d: Direction) => boardRef.current?.input(d), []);

  // Arrow keys on web / hardware keyboards that reach the web build.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const map: Record<string, Direction> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
    const onKey = (e: KeyboardEvent) => {
      const d = map[e.key];
      if (d && !overlayOpen) {
        e.preventDefault();
        move(d);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move, overlayOpen]);

  const restart = () => {
    if (hasProgress(useAppStore.getState().session)) setDialog('restart');
    else useAppStore.getState().newGame();
  };

  const hint = useSharedValue(hintMoves < HINT_MOVES ? 1 : 0);
  useEffect(() => {
    hint.set(withTiming(hintMoves < HINT_MOVES ? 1 : 0, { duration: 600 }));
  }, [hintMoves, hint]);
  const hintStyle = useAnimatedStyle(() => ({ opacity: hint.get() }));

  const content = (
    <View style={[styles.column, { paddingHorizontal: layout.screenPadding }]}>
      <View style={styles.topBar}>
        <IconButton icon="back" label={t.game.back} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        {dayKey ? <Sticker text={t.daily.day(dayNumber(dayKey))} tone={keyTones.violet} rotate={-3} /> : <TileLadder />}
        <IconButton icon="settings" label={t.game.settings} onPress={() => router.push('/settings')} />
      </View>
      <View style={[styles.stage, { gap: layout.gap }]}>
      <View style={{ width: layout.boardSide, alignSelf: 'center' }}>
        <ScoreHeader />
      </View>
      <View style={styles.boardWrap}>
        <GameBoard
          ref={boardRef}
          layout={layout}
          enabled={!overlayOpen && !armed}
          onIdle={setIdle}
          aiming={armed}
          onPick={(id) => {
            if (useAppStore.getState().lightUp(id)) feedback.blast();
            setAiming(false);
          }}
        />
        <ComboCallout />
        {stuck && !armed ? (
          <View pointerEvents="none" style={styles.stuckLayer} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Sticker text={t.game.stuck} tone={keyTones.gold} rotate={-3} style={styles.stuckSticker} />
          </View>
        ) : null}
      </View>
      <View style={{ width: layout.boardSide, alignSelf: 'center', gap: space[2] }}>
        <GameControls
          canUndo={session.undo !== null}
          canRestart={!dayKey}
          aiming={armed}
          stuck={stuck}
          onUndo={() => useAppStore.getState().undo()}
          onRestart={restart}
          onHelp={() => setDialog('help')}
          onAurora={() => {
            if (armed) setAiming(false);
            else if (idle) setAiming(true);
          }}
        />
        {armed ? (
          <Text style={[type.caption, styles.hint, styles.aim]} accessibilityLiveRegion="polite">
            {t.aurora.aim}
          </Text>
        ) : stuck ? (
          <Text style={[type.caption, styles.hint, styles.stuck]} accessibilityRole="alert" accessibilityLiveRegion="assertive">
            {`${t.game.stuck} ${t.game.stuckHint}`}
          </Text>
        ) : rival ? (
          <Text style={[type.caption, styles.hint, styles.target]}>{t.challenge.target(formatNumber(rival.score, lang))}</Text>
        ) : (
          <Animated.Text style={[type.caption, styles.hint, hintStyle]} accessibilityElementsHidden={hintMoves >= HINT_MOVES}>
            {t.game.hint}
          </Animated.Text>
        )}
        {showPad ? <DirectionPad onMove={move} /> : null}
      </View>
      </View>
    </View>
  );

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {layout.needsScroll ? <ScrollView contentContainerStyle={styles.scroll}>{content}</ScrollView> : content}

      {dialog === 'restart' ? (
        <ConfirmDialog
          title={t.restart.title}
          body={t.restart.body}
          confirm={t.restart.confirm}
          cancel={t.restart.cancel}
          onCancel={() => setDialog(null)}
          onConfirm={() => {
            setDialog(null);
            useAppStore.getState().newGame();
          }}
        />
      ) : null}
      {dialog === 'help' ? <HowToPlaySheet onClose={() => setDialog(null)} /> : null}
      {showWin && !dialog ? <Confetti delay={500} /> : null}
      {showWin && !dialog && !share ? (
        <MilestoneModal
          score={board.score}
          moves={board.moves}
          daily={!!dayKey}
          onShare={() => setShare(shareFromBoard(board, 'milestone'))}
          onKeepGoing={() => {
            useAppStore.getState().dismissWin();
            maybeAskForReview('milestone');
          }}
          onNewGame={() => {
            useAppStore.getState().dismissWin();
            useAppStore.getState().newGame();
            maybeAskForReview('milestone');
          }}
        />
      ) : null}
      {showOver && !dialog && !share && dailyResult ? (
        <DailyResultModal
          result={dailyResult}
          closeLabel={t.daily.home}
          onClose={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/');
            maybeAskForReview('streak');
          }}
        />
      ) : null}
      {showOver && !dialog && !share && !dayKey ? (
        <GameOverModal
          onShare={() => setShare(shareFromBoard(board, isNewBest(session) ? 'newBest' : 'run'))}
          score={board.score}
          best={stats.bestScore}
          largest={maxTile(board)}
          newBest={isNewBest(session)}
          canUndo={session.undo !== null}
          onPlayAgain={() => {
            if (isNewBest(session)) maybeAskForReview('newBest');
            useAppStore.getState().newGame();
          }}
          onUndo={() => useAppStore.getState().undo()}
          onHome={() => {
            if (isNewBest(session)) maybeAskForReview('newBest');
            if (router.canGoBack()) router.back();
            else router.replace('/');
          }}
        />
      ) : null}
      <View pointerEvents="none" style={[styles.toast, { top: insets.top + 58 }]}>
        <MissionToast />
      </View>
      {share ? <ShareSheet data={share} onClose={() => setShare(null)} /> : null}
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  root: { flex: 1 },
  toast: { position: 'absolute', left: 0, right: 0, zIndex: 30 },
  scroll: { paddingBottom: space[8] },
  column: { flex: 1, maxWidth: 600, width: '100%', alignSelf: 'center' },
  // Optical centre sits a little above the true centre.
  stage: { flex: 1, justifyContent: 'center', paddingBottom: space[4] },
  topBar: { height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  boardWrap: { alignItems: 'center' },
  aim: { color: colors.aurora.mint },
  target: { color: colors.aurora.champagne },
  stuck: { color: colors.text.celebration },
  // Straddles the board's top rim, like the combo callout.
  stuckLayer: { position: 'absolute', left: 0, right: 0, top: -18, alignItems: 'center', zIndex: 6 },
  stuckSticker: { alignSelf: 'center' },
  hint: { textAlign: 'center', color: colors.text.secondary, minHeight: 18, fontFamily: fonts.bold },
}));

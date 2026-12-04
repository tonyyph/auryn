import { StyleSheet, View } from 'react-native';
import type { Direction } from '../../engine';
import { useStrings } from '../../i18n';
import { alpha, colors, keyTones, space, themed } from '../../theme';
import { IconButton } from '../primitives';
import { AuroraKey } from './AuroraKey';

/**
 * The dock: Undo (a single charge, shown by its pip) and the Aurora power take the room;
 * Restart and Rules are compact icon keys.
 */
export function GameControls({
  canUndo,
  canRestart = true,
  aiming,
  stuck = false,
  onUndo,
  onRestart,
  onHelp,
  onAurora,
}: {
  canUndo: boolean;
  canRestart?: boolean;
  aiming: boolean;
  /** Locked board with a full meter: point at the aurora. */
  stuck?: boolean;
  onUndo: () => void;
  onRestart: () => void;
  onHelp: () => void;
  onAurora: () => void;
}) {
  const t = useStrings();
  return (
    <View style={styles.row}>
      {/* Undo is a single charge: the pip says it's loaded. */}
      <View>
        <IconButton icon="undo" label={canUndo ? `${t.game.undo}. ${t.game.undoReady}` : t.game.undo} onPress={onUndo} disabled={!canUndo || aiming} size={58} tone={keyTones.violet} />
        {canUndo && !aiming ? <View style={styles.pipSlot} pointerEvents="none"><View style={styles.pip} /></View> : null}
      </View>
      <AuroraKey aiming={aiming} urge={stuck && !aiming} onPress={onAurora} />
      <IconButton icon="restart" label={t.game.restart} onPress={onRestart} disabled={!canRestart || aiming} size={58} />
      <IconButton icon="help" label={t.game.help} onPress={onHelp} disabled={aiming} size={58} />
    </View>
  );
}

/** Optional accessible alternative to swiping: a plus-shaped cluster of arrow keys. */
export function DirectionPad({ onMove }: { onMove: (d: Direction) => void }) {
  const t = useStrings();
  const key = (d: Direction) => <IconButton key={d} icon={d} label={t.game.padLabel(t.game.moveNames[d])} onPress={() => onMove(d)} size={46} />;
  return (
    <View style={styles.pad}>
      {key('left')}
      <View style={styles.padMid}>
        {key('up')}
        {key('down')}
      </View>
      {key('right')}
    </View>
  );
}

export const PAD_HEIGHT = 58;

const styles = themed(() => StyleSheet.create({
  row: { flexDirection: 'row', gap: space[2] },
  pipSlot: { position: 'absolute', top: 7, right: 8 },
  pip: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.text.celebration, boxShadow: `0 0 6px ${alpha(colors.aurora.champagne, 0.9)}` },
  pad: { height: PAD_HEIGHT, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: space[3] },
  padMid: { flexDirection: 'row', gap: space[3] },
}));

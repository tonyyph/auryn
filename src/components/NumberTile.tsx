import { LinearGradient } from 'expo-linear-gradient';
import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { alpha, fonts, OUTLINE, radius, shade, tabular, tileFontSize, tileMaterial, STROKE, themed } from '../theme';
import { Icon } from './Icon';

/** Height of the solid slab under a tile face, as a share of the tile side. */
export const tileDepth = (side: number) => Math.max(2, Math.round(side * 0.055));

/**
 * The tile material, shared by the board, Home, How to play, Records and the dev preview.
 * A tile is a little keycap: a gradient face on a darker slab, gloss on top, number centred
 * on the face. Everything is static styling; only the wrapper animates.
 */
export const NumberTile = memo(function NumberTile({ value, side, dim = false }: { value: number; side: number; dim?: boolean }) {
  const m = tileMaterial(value);
  const r = Math.max(9, Math.min(radius.tile, side * 0.22));
  const fontSize = tileFontSize(side, value);
  const depth = tileDepth(side);
  const lit = m.tier !== 'satin';
  // Cartoon outline, scaled for the tiny ladder tiles.
  const stroke = STROKE === 0 ? 0 : side < 30 ? 1.5 : side < 60 ? 2 : 2.5;
  const shadow =
    m.tier === 'radiant'
      ? `0 6px 20px ${alpha(m.glow, 0.4)}`
      : m.tier === 'lit'
        ? `0 5px 14px ${alpha(m.glow, 0.24)}`
        : `0 3px 8px rgba(2,4,10,0.4)`;

  return (
    <View style={[styles.tile, { width: side, height: side, borderRadius: r, borderWidth: stroke, backgroundColor: shade(m.bottom, lit ? 0.6 : 0.55), boxShadow: dim ? undefined : shadow, opacity: dim ? 0.5 : 1 }]}>
      <View style={[styles.face, { top: -stroke, left: -stroke, right: -stroke, bottom: depth - stroke, borderRadius: r }]}>
        <LinearGradient colors={[m.top, m.bottom]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={StyleSheet.absoluteFill} />
        {/* Game shine: a pill of light across the top of the face. */}
        <View pointerEvents="none" style={[styles.shine, { top: stroke + 1.5, left: side * 0.12, right: side * 0.12, borderRadius: r * 0.6, backgroundColor: `rgba(255,255,255,${lit ? 0.3 : 0.08})` }]} />
        {lit ? (
          <>
            {/* Gem finish, static: light pooling along the lower edge in the tile's own glow, and a fixed diagonal sheen. */}
            <LinearGradient pointerEvents="none" colors={[alpha(m.glow, 0), alpha(m.glow, m.tier === 'radiant' ? 0.55 : 0.4)]} style={styles.underglow} />
            <LinearGradient
              pointerEvents="none"
              colors={['rgba(255,255,255,0)', `rgba(255,255,255,${m.tier === 'radiant' ? 0.34 : 0.22})`, 'rgba(255,255,255,0)']}
              locations={[0.3, 0.42, 0.56]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          </>
        ) : null}
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.stroke, { borderRadius: r, borderWidth: stroke }]} />
        {value === 2048 ? (
          <View style={[styles.star, { top: side * 0.08, right: side * 0.09 }]} pointerEvents="none">
            <Icon name="spark" size={Math.max(7, side * 0.13)} color={alpha(m.number, 0.5)} />
          </View>
        ) : null}
        <Text allowFontScaling={false} numberOfLines={1} style={[styles.number, tabular, { color: m.number, fontSize, lineHeight: Math.round(fontSize * 1.2) }]}>
          {value}
        </Text>
      </View>
    </View>
  );
});

const styles = themed(() => StyleSheet.create({
  tile: { borderColor: OUTLINE },
  face: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  shine: { position: 'absolute', height: '22%' },
  underglow: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '42%' },
  stroke: { borderColor: OUTLINE },
  star: { position: 'absolute' },
  number: {
    fontFamily: fonts.heavy,
    letterSpacing: -0.6,
    textAlign: 'center',
    includeFontPadding: false,
  },
}));

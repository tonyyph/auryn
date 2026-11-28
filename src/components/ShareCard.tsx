import { LinearGradient } from 'expo-linear-gradient';
import { forwardRef, type ComponentRef } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { formatNumber, useLanguage, useStrings } from '../i18n';
import type { ShareData } from '../presentation/share';
import { alpha, colors, fonts, keyTones, tabular, tileMaterial, themed } from '../theme';
import { BrandMark } from './Icon';
import { NumberTile } from './NumberTile';

const AURORA = require('../../assets/aurora/primary.png');

/** "Same board. How high can you merge?" → ["Same board.", "How high can you merge?"]. */
const dareLines = (text: string) => {
  const i = text.indexOf('. ');
  return i < 0 ? [text] : [text.slice(0, i + 1), text.slice(i + 2)];
};

/** Card size in points; exported at 1080 × 1350 (4:5, the shape feeds and stories crop least). */
export const CARD_W = 320;
export const CARD_H = 400;

/**
 * The picture people post. Read top to bottom even as a thumbnail: the game's name and the
 * challenge number, the highest tile huge in the middle, the real final board under it (only
 * when the result kept one), then the dare. Fixed size, fully opaque, square corners.
 */
export const ShareCard = forwardRef<ComponentRef<typeof View>, { data: ShareData }>(function ShareCard({ data }, ref) {
  const t = useStrings();
  const lang = useLanguage();
  const m = tileMaterial(Math.max(8, data.top));
  const daily = data.kind === 'daily';
  const label = daily
    ? t.share.dailyHeader(data.day ?? 1)
    : data.kind === 'milestone'
      ? t.share.milestone
      : data.kind === 'newBest'
        ? t.share.newBest
        : t.share.run;
  const tone = daily ? keyTones.violet : keyTones.gold;
  const hasBoard = data.grid.some((v) => v > 0);
  const cell = 27;
  const gap = 4;
  const pad = 6;
  const boardSide = cell * 4 + gap * 3 + pad * 2;
  const hero = hasBoard ? 94 : 150;

  return (
    <View ref={ref} collapsable={false} style={styles.card}>
      <LinearGradient colors={['#0C1630', colors.background.deep, colors.background.base]} locations={[0, 0.5, 1]} style={StyleSheet.absoluteFill} />
      <Image source={AURORA} style={styles.aurora} resizeMode="cover" />
      {/* Light comes from the tile: a radial pool in its colour, nothing spread evenly. */}
      <View pointerEvents="none" style={[styles.pool, { top: hasBoard ? 30 : 60 }]}>
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id="cardPool" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={m.glow} stopOpacity={0.45} />
              <Stop offset="0.45" stopColor={m.glow} stopOpacity={0.14} />
              <Stop offset="1" stopColor={m.glow} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#cardPool)" />
        </Svg>
      </View>

      <View style={styles.header}>
        <View style={styles.brand}>
          <BrandMark size={18} />
          <Text style={styles.wordmark} allowFontScaling={false}>
            AURYN
          </Text>
        </View>
        <View style={[styles.tag, { backgroundColor: tone.bottom }]}>
          <Text style={[styles.tagText, { color: tone.text }]} numberOfLines={1} allowFontScaling={false}>
            {label}
          </Text>
        </View>
      </View>

      <View style={styles.center}>
        <View style={{ transform: [{ rotate: '-4deg' }] }}>
          <NumberTile value={data.top} side={hero} />
        </View>
        <Text style={styles.score} allowFontScaling={false}>
          {formatNumber(data.score, lang)} {t.share.score.toLowerCase()}
          {data.streak ? `  ·  🔥 ${data.streak}` : ''}
        </Text>
        {hasBoard ? (
          <View style={[styles.board, { width: boardSide, height: boardSide }]}>
            {data.grid.map((v, i) => (
              <View key={i} style={[styles.cell, { left: pad + (i % 4) * (cell + gap), top: pad + Math.floor(i / 4) * (cell + gap), width: cell, height: cell }]}>
                {v ? <NumberTile value={v} side={cell} /> : null}
              </View>
            ))}
          </View>
        ) : null}
      </View>

      {/* The dare breaks after its first sentence, never mid-phrase. */}
      <View>
        {dareLines(daily ? t.share.dailyDare : t.share.challenge).map((line, i) => (
          <Text key={i} style={[styles.dare, i > 0 && styles.dareStrong]} numberOfLines={1} adjustsFontSizeToFit allowFontScaling={false}>
            {line}
          </Text>
        ))}
      </View>
    </View>
  );
});

const styles = themed(() => StyleSheet.create({
  // Square corners: a rounded card would export transparent corners, which some apps fill with white.
  card: { width: CARD_W, height: CARD_H, overflow: 'hidden', backgroundColor: colors.background.base, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 18 },
  aurora: { position: 'absolute', left: -60, top: -140, width: CARD_W + 120, height: CARD_H + 40, opacity: 0.9 },
  pool: { position: 'absolute', left: (CARD_W - 300) / 2, width: 300, height: 260 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wordmark: { fontFamily: fonts.display, fontSize: 21, letterSpacing: 3, color: colors.text.primary },
  tag: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  tagText: { fontFamily: fonts.heavy, fontSize: 13 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 9, paddingVertical: 8 },
  score: { fontFamily: fonts.bold, fontSize: 15, color: colors.text.primary, ...tabular },
  board: { borderRadius: 14, backgroundColor: alpha(colors.surface.boardBottom, 0.95), borderWidth: 1, borderColor: colors.border.default },
  cell: { position: 'absolute', borderRadius: 8, backgroundColor: colors.surface.cellTop },
  dare: { fontFamily: fonts.display, fontSize: 16, lineHeight: 21, color: colors.text.secondary, textAlign: 'center' },
  dareStrong: { fontSize: 20, lineHeight: 26, color: colors.aurora.mint },
}));

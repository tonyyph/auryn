import { LinearGradient } from 'expo-linear-gradient';
import { forwardRef, type ComponentRef } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { formatNumber, useLanguage, useStrings } from '../i18n';
import type { ShareData } from '../presentation/share';
import { alpha, colors, fonts, keyTones, radius, slab, tabular, tileMaterial } from '../theme';
import { BrandMark } from './Icon';
import { NumberTile } from './NumberTile';
import { Sticker } from './primitives';

const AURORA = require('../../assets/aurora/primary.png');

/** Card size in points. 4:5, the shape feeds and stories crop least. */
export const CARD_W = 320;
export const CARD_H = 400;

/**
 * The picture people post: brand, what happened, the score, the board as it ended, and a
 * dare. Fixed size and fully opaque so the captured image looks the same on every device.
 */
export const ShareCard = forwardRef<ComponentRef<typeof View>, { data: ShareData }>(function ShareCard({ data }, ref) {
  const t = useStrings();
  const lang = useLanguage();
  const glow = tileMaterial(Math.max(8, data.top)).glow;
  const label =
    data.kind === 'daily' ? t.daily.day(data.day ?? 1) : data.kind === 'milestone' ? t.share.milestone : data.kind === 'newBest' ? t.share.newBest : t.share.run;
  const tone = data.kind === 'daily' ? keyTones.violet : data.kind === 'run' ? keyTones.mint : keyTones.gold;
  const cell = 46;
  const gap = 6;
  const pad = 8;
  const boardSide = cell * 4 + gap * 3 + pad * 2;

  return (
    <View ref={ref} collapsable={false} style={styles.card}>
      <LinearGradient colors={['#0C1630', colors.background.deep, colors.background.base]} locations={[0, 0.5, 1]} style={StyleSheet.absoluteFill} />
      <Image source={AURORA} style={styles.aurora} resizeMode="cover" />
      {/* The top tile's colour washes in from the top: every card is tinted by what you built. */}
      <LinearGradient colors={[alpha(glow, 0.42), alpha(glow, 0.1), alpha(glow, 0)]} locations={[0, 0.35, 0.7]} style={StyleSheet.absoluteFill} />
      <View style={[styles.halo, { backgroundColor: alpha(glow, 0.16), boxShadow: `0 0 90px 40px ${alpha(glow, 0.18)}` }]} />

      <View style={styles.header}>
        <View style={styles.brand}>
          <BrandMark size={16} />
          <Text style={styles.wordmark}>AURYN</Text>
        </View>
        <Sticker text={label} tone={tone} rotate={4} />
      </View>

      <View style={styles.scoreRow}>
        <View>
          <Text style={styles.caps}>{t.share.score}</Text>
          <Text style={styles.score} numberOfLines={1} adjustsFontSizeToFit allowFontScaling={false}>
            {formatNumber(data.score, lang)}
          </Text>
        </View>
        <View style={styles.chips}>
          <View style={styles.chip}>
            <Text style={styles.chipLabel}>{t.share.top}</Text>
            <Text style={[styles.chipValue, { color: glow }]} allowFontScaling={false}>
              {formatNumber(data.top, lang)}
            </Text>
          </View>
          {data.streak ? (
            <View style={styles.chip}>
              <Text style={styles.chipLabel}>{t.share.streak}</Text>
              <Text style={[styles.chipValue, { color: colors.aurora.champagne }]} allowFontScaling={false}>
                🔥 {data.streak}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      <View style={[styles.board, { width: boardSide, height: boardSide }]}>
        {data.grid.map((v, i) => (
          <View key={i} style={[styles.cell, { left: pad + (i % 4) * (cell + gap), top: pad + Math.floor(i / 4) * (cell + gap), width: cell, height: cell }]}>
            {v ? <NumberTile value={v} side={cell} /> : null}
          </View>
        ))}
      </View>

      <View style={styles.footer}>
        <Text style={styles.dare} allowFontScaling={false}>
          {t.share.challenge}
        </Text>
        <Text style={styles.tagline} allowFontScaling={false}>
          {t.share.tagline}
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  // Square corners: a rounded card would export transparent corners, which some apps fill with white.
  card: { width: CARD_W, height: CARD_H, overflow: 'hidden', backgroundColor: colors.background.base, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 16 },
  aurora: { position: 'absolute', left: -60, top: -120, width: CARD_W + 120, height: CARD_H + 60, opacity: 1 },
  halo: { position: 'absolute', width: 160, height: 160, borderRadius: 80, left: CARD_W / 2 - 80, top: 210 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  wordmark: { fontFamily: fonts.display, fontSize: 15, letterSpacing: 3, color: colors.text.primary },
  scoreRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 10 },
  caps: { fontFamily: fonts.displayBold, fontSize: 10, letterSpacing: 1.6, color: colors.text.tertiary },
  score: { fontFamily: fonts.display, fontSize: 40, lineHeight: 48, color: colors.text.primary, maxWidth: 170, textShadowColor: alpha(colors.aurora.emerald, 0.4), textShadowRadius: 16, ...tabular },
  chips: { flexDirection: 'row', gap: 6, marginBottom: 6 },
  chip: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 11, backgroundColor: alpha(colors.surface.raised, 0.9), borderWidth: 1, borderColor: colors.border.default, alignItems: 'center' },
  chipLabel: { fontFamily: fonts.displayBold, fontSize: 7.5, letterSpacing: 1, color: colors.text.tertiary },
  chipValue: { fontFamily: fonts.display, fontSize: 15, lineHeight: 20 },
  board: {
    alignSelf: 'center',
    marginTop: 10,
    borderRadius: radius.board - 8,
    backgroundColor: alpha(colors.surface.boardBottom, 0.95),
    borderWidth: 1,
    borderColor: colors.border.default,
    boxShadow: `${slab(3, 'rgba(3, 6, 14, 0.85)')}, 0 18px 40px ${alpha(colors.shadow, 0.55)}`,
  },
  cell: { position: 'absolute', borderRadius: 11, backgroundColor: colors.surface.cellTop },
  footer: { marginTop: 'auto', alignItems: 'center', gap: 1 },
  dare: { fontFamily: fonts.display, fontSize: 18, lineHeight: 24, color: colors.aurora.mint },
  tagline: { fontFamily: fonts.displayMedium, fontSize: 10.5, letterSpacing: 1.2, color: colors.text.tertiary },
});

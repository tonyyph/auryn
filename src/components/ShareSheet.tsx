import * as Sharing from 'expo-sharing';
import { useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, PixelRatio, Platform, Share, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { useLanguage, useStrings } from '../i18n';
import { shareMessage, type ShareData } from '../presentation/share';
import { colors, space, type } from '../theme';
import { Overlay } from './Overlay';
import { PrimaryButton, TextButton } from './primitives';
import { CARD_H, CARD_W, ShareCard } from './ShareCard';

/** Output image: 1080 × 1350. */
const OUT_W = 1080;

/**
 * Capture-and-share for a visible ShareCard. The image is only rendered and captured when the
 * player asks (never during play). Cancelling the system sheet just returns here.
 */
export function useShareCapture(data: ShareData) {
  const t = useStrings();
  const lang = useLanguage();
  const card = useRef<ComponentRef<typeof View>>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const message = shareMessage(t, lang, data);

  const shareImage = async () => {
    if (!card.current || busy) return;
    setBusy(true);
    setError(false);
    try {
      const px = OUT_W / PixelRatio.get();
      const uri = await captureRef(card, { format: 'png', quality: 1, result: 'tmpfile', width: px, height: px * (CARD_H / CARD_W) });
      if (Platform.OS === 'ios') {
        // iOS carries the image and the caption together.
        await Share.share({ url: uri, message });
      } else if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: t.share.title });
      } else {
        await Share.share({ message });
      }
    } catch {
      setError(true);
      AccessibilityInfo.announceForAccessibility(t.share.failed);
    } finally {
      setBusy(false);
    }
  };

  const shareText = () => {
    Share.share({ message }).catch(() => setError(true));
  };

  return { card, busy, error, shareImage, shareText };
}

/** The card, scaled to fit the space it is given; captured at its own size. */
export function CardPreview({ data, cardRef, maxWidth }: { data: ShareData; cardRef: React.Ref<ComponentRef<typeof View>>; maxWidth: number }) {
  const scale = Math.min(1, maxWidth / CARD_W);
  return (
    <View style={{ height: CARD_H * scale, alignItems: 'center' }}>
      <View style={{ transform: [{ scale }], transformOrigin: 'top center', borderRadius: 22, overflow: 'hidden' }}>
        <ShareCard ref={cardRef} data={data} />
      </View>
    </View>
  );
}

/** Preview of a classic-game share card (game over, new best, 2048) with the two ways out. */
export function ShareSheet({ data, onClose }: { data: ShareData; onClose: () => void }) {
  const t = useStrings();
  const { width } = useWindowDimensions();
  const { card, busy, error, shareImage, shareText } = useShareCapture(data);
  return (
    <Overlay onDismiss={onClose}>
      <Text style={[type.modalTitle, styles.center]} accessibilityRole="header">
        {t.share.title}
      </Text>
      <CardPreview data={data} cardRef={card} maxWidth={width - space[5] * 2 - space[6] * 2} />
      {error ? <Text style={[type.caption, styles.center, { color: colors.state.destructive }]}>{t.share.failed}</Text> : null}
      <View style={styles.actions}>
        <PrimaryButton label={t.share.shareImage} onPress={shareImage} loading={busy} trailingIcon="share" />
        <TextButton label={t.share.shareText} onPress={shareText} />
      </View>
    </Overlay>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  actions: { gap: space[2] },
});

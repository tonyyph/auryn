import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { homeIntro } from '../components/home/intro';
import { NumberTile } from '../components/NumberTile';
import { PrimaryButton, SecondaryButton, Sticker, Surface } from '../components/primitives';
import { ScreenShell } from '../components/ScreenShell';
import { challengeStatus, dailyKeyOf, dateKey, dayNumber, parseChallenge, versus } from '../engine';
import { formatNumber, useLanguage, useStrings } from '../i18n';
import { useAppStore } from '../state/appStore';
import { colors, fonts, keyTones, space, tabular, type, themed } from '../theme';

/**
 * Opened from a challenge link (auryn://challenge?d=…&s=…&t=…, handed over by the web page):
 * a friend's daily score to beat. Today's board can be taken on at once; a finished day shows
 * who won; another day's link explains itself and points to today.
 */
export default function ChallengeScreen() {
  const t = useStrings();
  const lang = useLanguage();
  const params = useLocalSearchParams<{ d?: string; s?: string; t?: string }>();
  const challenge = parseChallenge(params);
  const [today] = useState(() => dateKey(new Date()));
  const last = useAppStore((s) => s.daily.last);
  const started = useAppStore((s) => {
    const saved = s.mode === 'daily' ? s.session : s.daily.session;
    return !!saved && dailyKeyOf(saved) === today && saved.board.moves > 0;
  });

  // Arriving here is the launch: Home must not jump into a saved run behind it.
  useEffect(() => {
    homeIntro.launched = true;
  }, []);

  const status = challenge ? challengeStatus(challenge, today, last) : null;
  useEffect(() => {
    if (challenge && (status === 'open' || status === 'played')) useAppStore.getState().setRival(challenge);
    // Only the link's own values matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [challenge?.key, challenge?.score, challenge?.top, status]);

  if (!challenge || !status) return <Redirect href="/" />;

  const n = (v: number) => formatNumber(v, lang);
  const home = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const playToday = () => {
    if (useAppStore.getState().enterDaily(today)) router.replace('/game');
    else router.replace({ pathname: '/', params: { result: '1' } });
  };
  const mine = last?.key === challenge.key ? last.score : null;
  const outcome = mine !== null ? versus(mine, challenge.score) : null;

  const heading =
    status === 'past' ? t.challenge.pastTitle : status === 'future' ? t.challenge.futureTitle : t.challenge.title(dayNumber(challenge.key));
  const body =
    status === 'past' ? t.challenge.pastBody : status === 'future' ? t.challenge.futureBody : status === 'played' ? t.challenge.playedBody(n(challenge.score)) : t.challenge.body(n(challenge.score));

  return (
    <ScreenShell title={heading}>
      <Sticker text={t.challenge.eyebrow} tone={keyTones.violet} rotate={-4} style={styles.sticker} />
      <Text style={[type.body, styles.body]}>{body}</Text>

      <Surface radius={22} style={styles.card}>
        <View accessible accessibilityLabel={`${t.challenge.theirs}: ${n(challenge.score)}`} style={styles.row}>
          <NumberTile value={challenge.top} side={72} />
          <View style={styles.stat}>
            <Text style={styles.statLabel}>{t.challenge.theirs}</Text>
            <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
              {n(challenge.score)}
            </Text>
          </View>
        </View>
        {mine !== null && last ? (
          <View accessible accessibilityLabel={`${t.challenge.yours}: ${n(mine)}`} style={[styles.row, styles.divider]}>
            <NumberTile value={last.top} side={72} />
            <View style={styles.stat}>
              <Text style={styles.statLabel}>{t.challenge.yours}</Text>
              <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
                {n(mine)}
              </Text>
            </View>
          </View>
        ) : null}
      </Surface>

      {outcome ? (
        <Text style={[type.modalTitle, styles.outcome, outcome === 'win' && styles.win]} accessibilityLiveRegion="polite">
          {outcome === 'win' ? t.challenge.win : outcome === 'tie' ? t.challenge.tie : t.challenge.lose(n(challenge.score - (mine ?? 0)))}
        </Text>
      ) : null}

      <View style={styles.actions}>
        {status === 'open' ? (
          <PrimaryButton label={started ? t.challenge.resume : t.challenge.accept} trailingIcon="play" tone={keyTones.violet} onPress={playToday} />
        ) : status === 'played' ? null : last?.key === today ? (
          <PrimaryButton label={t.challenge.seeToday} trailingIcon="arrowRight" tone={keyTones.violet} onPress={playToday} />
        ) : (
          <PrimaryButton label={t.challenge.playToday} trailingIcon="play" tone={keyTones.violet} onPress={playToday} />
        )}
        <SecondaryButton label={t.challenge.home} onPress={home} />
      </View>
    </ScreenShell>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    sticker: { alignSelf: 'flex-start', marginTop: -space[2] },
    body: { color: colors.text.secondary },
    card: { padding: space[4], gap: space[3] },
    row: { flexDirection: 'row', alignItems: 'center', gap: space[4] },
    divider: { paddingTop: space[3], borderTopWidth: 1, borderTopColor: colors.border.subtle },
    stat: { flex: 1 },
    statLabel: { fontFamily: fonts.displayBold, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.text.secondary },
    statValue: { fontFamily: fonts.display, fontSize: 34, lineHeight: 42, color: colors.text.primary, ...tabular },
    outcome: { textAlign: 'center', color: colors.text.primary },
    win: { color: colors.aurora.champagne },
    actions: { gap: space[3], marginTop: space[2] },
  }),
);

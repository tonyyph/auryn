import { Redirect, useLocalSearchParams } from 'expo-router';

/**
 * The web link itself (https://auryn-play.vercel.app/c/<day>?s=…&t=…), opened straight in
 * the app as a universal link. Same screen as the auryn:// hand-over from the web page.
 */
export default function ChallengeLink() {
  const { day, s, t } = useLocalSearchParams<{ day?: string; s?: string; t?: string }>();
  return <Redirect href={{ pathname: '/challenge', params: { d: day ?? '', s: s ?? '', t: t ?? '' } }} />;
}

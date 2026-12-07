import { Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold, useFonts } from '@expo-google-fonts/manrope';
import { Rowdies_400Regular, Rowdies_700Bold } from '@expo-google-fonts/rowdies';
import { DarkTheme, router, Stack, ThemeProvider, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuroraBackground } from '../components/AuroraBackground';
import { CrashScreen } from '../components/CrashScreen';
import { LaunchSplash } from '../components/LaunchSplash';
import { ScreenFade } from '../components/ScreenFade';
import { initFeedback, stopAllSounds } from '../feedback/feedback';
import { startGameCenter } from '../services/gameCenter';
import { markInteractive, reportError } from '../services/observe';
import { onReminderOpened, startReminders, syncReminders } from '../services/reminders';
import { homeIntro } from '../components/home/intro';
import { dateKey } from '../engine';
import { deviceLanguage } from '../i18n';
import { flushAll } from '../persistence/storage';
import { useAppStore } from '../state/appStore';
import { useEnvironmentListeners, useReduceMotion } from '../state/environment';
import { colors, setSkin } from '../theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** A screen that throws shows a plain recovery screen (and is reported) instead of a blank app. */
export const ErrorBoundary = CrashScreen;

// Navigation surfaces stay transparent so the one shared aurora shows through every screen.
const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: 'transparent', card: colors.background.base, primary: colors.aurora.mint, text: colors.text.primary, border: colors.border.subtle },
};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
    Rowdies_400Regular,
    Rowdies_700Bold,
  });
  const hydrated = useAppStore((s) => s.hydrated);
  const [hydrateFailed, setHydrateFailed] = useState(false);
  // The themed launch screen plays once per cold start, over the first screen.
  const [launching, setLaunching] = useState(true);
  const endLaunch = useCallback(() => setLaunching(false), []);
  const reduceMotion = useReduceMotion();
  const pathname = usePathname();
  // The skin is applied before anything below renders; screens remount under the new one.
  const skinId = useAppStore((s) => s.settings.theme);
  setSkin(skinId);

  useEffect(() => {
    useAppStore
      .getState()
      .hydrate(deviceLanguage())
      .catch((e) => {
        reportError(e);
        setHydrateFailed(true);
      });
    initFeedback().catch(() => {});
  }, []);

  // Saves are written continuously; backgrounding only forces the queue out early.
  const onBackground = useCallback(() => {
    stopAllSounds();
    flushAll().catch(() => {});
    // The day may have changed since the last plan; re-plan with the latest result.
    void syncReminders();
  }, []);
  useEnvironmentListeners(onBackground);

  // Local data loads in a few ms; keep the native splash up instead of flashing a spinner.
  // LaunchSplash takes over from it once the saved theme is known, and hides it.
  const ready = (fontsLoaded || !!fontError) && (hydrated || hydrateFailed);
  useEffect(() => {
    if (!ready) return;
    // After the saved records are loaded, so the first submission is the real best.
    markInteractive();
    if (hydrated) {
      startGameCenter();
      startReminders();
    }
  }, [ready, hydrated]);

  // A tapped daily reminder opens today's board (or today's result once it's done).
  useEffect(() => {
    if (!ready || !hydrated) return;
    return onReminderOpened(() => {
      homeIntro.launched = true;
      if (useAppStore.getState().enterDaily(dateKey(new Date()))) router.push('/game');
      else router.push({ pathname: '/', params: { result: '1' } });
    });
  }, [ready, hydrated]);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ThemeProvider value={theme}>
        <StatusBar style="light" />
        <AuroraBackground key={skinId} calm={pathname === '/game'} />
        {ready ? (
          <Stack
            screenLayout={({ children }) => <ScreenFade key={skinId}>{children}</ScreenFade>}
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: 'transparent' },
              animation: reduceMotion ? 'fade' : 'fade_from_bottom',
              animationDuration: 260,
              gestureEnabled: true,
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="game" options={{ gestureEnabled: false }} />
            <Stack.Screen name="stats" />
            <Stack.Screen name="settings" />
            <Stack.Screen name="challenge" />
            <Stack.Screen name="c/[day]" options={{ animation: 'none' }} />
            <Stack.Screen name="dev" options={{ animation: 'none' }} />
            <Stack.Screen name="preview" />
          </Stack>
        ) : (
          <View style={styles.root} />
        )}
        {ready && launching ? <LaunchSplash reduceMotion={reduceMotion} onDone={endLaunch} /> : null}
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background.base },
});

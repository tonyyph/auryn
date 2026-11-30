import type { ErrorBoundaryProps } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { strings } from '../i18n';
import { reportError } from '../services/observe';
import { useAppStore } from '../state/appStore';
import { colors } from '../theme';

/**
 * Shown when a screen throws while rendering, instead of a blank app. Deliberately plain:
 * system font, no theme materials, no safe-area or gesture providers, so it can't fail the
 * same way the screen did. The saved game is untouched; "Try again" remounts the tree.
 */
export function CrashScreen({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    reportError(error);
  }, [error]);

  let t = strings('en').crash;
  try {
    t = strings(useAppStore.getState().settings.language).crash;
  } catch {
    // Keep English.
  }

  return (
    <View style={styles.root} accessibilityRole="alert">
      <Text style={styles.emoji} importantForAccessibility="no">
        🌌
      </Text>
      <Text style={styles.title}>{t.title}</Text>
      <Text style={styles.body}>{t.body}</Text>
      <Pressable onPress={retry} accessibilityRole="button" style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        <Text style={styles.buttonText}>{t.retry}</Text>
      </Pressable>
      {__DEV__ ? (
        <Text style={styles.dev} selectable>
          {error.message}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 14, backgroundColor: colors.background.base },
  emoji: { fontSize: 52 },
  title: { color: colors.text.primary, fontSize: 24, fontWeight: '800', textAlign: 'center' },
  body: { color: colors.text.secondary, fontSize: 16, lineHeight: 22, textAlign: 'center', maxWidth: 340 },
  button: { marginTop: 12, minHeight: 52, paddingHorizontal: 28, borderRadius: 26, justifyContent: 'center', backgroundColor: colors.aurora.mint },
  pressed: { opacity: 0.8 },
  buttonText: { color: colors.background.base, fontSize: 17, fontWeight: '800' },
  dev: { marginTop: 16, color: colors.text.secondary, fontSize: 12, fontFamily: 'Courier', textAlign: 'center' },
});

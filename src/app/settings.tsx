import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Alert, Linking, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { ConfirmDialog, HowToPlaySheet } from '../components/dialogs';
import { Icon, type IconName } from '../components/Icon';
import { dropText, Key, KeyLabel, SecondaryButton, Surface } from '../components/primitives';
import { ScreenShell } from '../components/ScreenShell';
import { feedback } from '../feedback/feedback';
import { applyThemeIcon, themeIconsSupported } from '../services/appIcon';
import { enableReminders, remindersSupported } from '../services/reminders';
import { useStrings } from '../i18n';
import type { Language } from '../persistence/schema';
import { useAppStore } from '../state/appStore';
import { useEnvironment, useReduceMotion } from '../state/environment';
import { alpha, colors, fonts, keyTones, OUTLINE, SKIN_IDS, SKINS, space, STROKE, themed, type SkinId } from '../theme';

/**
 * Settings, game style: the look first (three live previews), then sound and controls as
 * rows with icons and chunky toggles, language as two big choices, then the rest. Wiping
 * records sits apart at the bottom.
 */
export default function Settings() {
  const t = useStrings();
  const settings = useAppStore((s) => s.settings);
  const update = useAppStore((s) => s.updateSettings);
  const systemReduce = useEnvironment((s) => s.systemReduceMotion);
  const [confirmReset, setConfirmReset] = useState(false);
  const [howTo, setHowTo] = useState(false);
  // A theme waiting on the one-time "the icon changes too" notice.
  const [pendingTheme, setPendingTheme] = useState<SkinId | null>(null);

  const switchTheme = (id: SkinId) => {
    update({ theme: id });
    applyThemeIcon(id).catch(() => {});
  };

  return (
    <>
      <ScreenShell title={t.settings.title}>
        <Section label={t.settings.theme}>
          <ThemePicker
            value={settings.theme}
            onChange={(id) => {
              feedback.tap();
              if (id === settings.theme) return;
              // The first change explains, once, that the icon follows the theme.
              const { onboarding, updateOnboarding } = useAppStore.getState();
              if (themeIconsSupported && !onboarding.iconNoticeShown) {
                updateOnboarding({ iconNoticeShown: true });
                setPendingTheme(id);
                return;
              }
              switchTheme(id);
            }}
          />
        </Section>

        <Section label={t.settings.controls}>
          <Surface radius={22}>
            <ToggleRow icon="sound" label={t.settings.sound} value={settings.sound} onChange={(v) => update({ sound: v })} />
            <ToggleRow icon="haptics" label={t.settings.haptics} value={settings.haptics} onChange={(v) => update({ haptics: v })} />
            {remindersSupported ? (
              <ToggleRow
                icon="daily"
                label={t.settings.reminder}
                description={t.settings.reminderBody}
                value={settings.reminders}
                onChange={(v) => {
                  if (!v) return update({ reminders: false });
                  enableReminders().then((ok) => {
                    if (ok) return;
                    Alert.alert(t.settings.reminderDeniedTitle, t.settings.reminderDeniedBody, [
                      { text: t.settings.cancel, style: 'cancel' },
                      { text: t.settings.openSettings, onPress: () => Linking.openSettings().catch(() => {}) },
                    ]);
                  });
                }}
              />
            ) : null}
            <ToggleRow
              icon="motion"
              label={t.settings.reduceMotion}
              description={systemReduce ? t.settings.reduceMotionSystem : t.settings.reduceMotionBody}
              // The system request always wins: shown on, and locked.
              value={systemReduce || settings.reduceMotion}
              disabled={systemReduce}
              onChange={(v) => update({ reduceMotion: v })}
            />
            <ToggleRow icon="pad" label={t.settings.directionPad} description={t.settings.directionPadBody} value={settings.directionPad} onChange={(v) => update({ directionPad: v })} last />
          </Surface>
        </Section>

        <Section label={t.settings.preferences}>
          <LanguagePicker value={settings.language} onChange={(v) => update({ language: v })} />
        </Section>

        <Section label={t.settings.more}>
          <Surface radius={22}>
            <PressRow icon="help" label={t.settings.howToPlay} onPress={() => setHowTo(true)} />
            <Row icon="language" label={t.settings.version} last>
              <Text style={styles.value}>{Constants.expoConfig?.version ?? '1.0.0'}</Text>
            </Row>
          </Surface>
        </Section>

        <View style={styles.danger}>
          <SecondaryButton label={t.settings.resetStats} icon="restart" tone="destructive" onPress={() => setConfirmReset(true)} />
          <Text style={styles.dangerNote}>{t.settings.resetBody}</Text>
        </View>
      </ScreenShell>

      {pendingTheme ? (
        <ConfirmDialog
          title={t.settings.iconNoticeTitle}
          body={t.settings.iconNoticeBody(t.settings.themes[pendingTheme].name)}
          confirm={t.settings.iconNoticeConfirm}
          cancel={t.settings.cancel}
          onCancel={() => setPendingTheme(null)}
          onConfirm={() => {
            const id = pendingTheme;
            setPendingTheme(null);
            switchTheme(id);
          }}
        />
      ) : null}
      {confirmReset ? (
        <ConfirmDialog
          title={t.settings.resetTitle}
          body={t.settings.resetBody}
          confirm={t.settings.resetConfirm}
          cancel={t.settings.cancel}
          destructive
          onCancel={() => setConfirmReset(false)}
          onConfirm={() => {
            setConfirmReset(false);
            useAppStore.getState().resetStats();
            AccessibilityInfo.announceForAccessibility(t.settings.resetDone);
          }}
        />
      ) : null}
      {howTo ? <HowToPlaySheet onClose={() => setHowTo(false)} /> : null}
    </>
  );
}

function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionLabel, dropText(undefined, 1.5)]} accessibilityRole="header" maxFontSizeMultiplier={1.3}>
        {label}
      </Text>
      {children}
    </View>
  );
}

/**
 * Three theme cards, each a small preview drawn from that skin's own materials (sky, a 2048
 * tile, a Play key), so you see the look before you pick it. Picking applies it at once.
 */
function ThemePicker({ value, onChange }: { value: SkinId; onChange: (id: SkinId) => void }) {
  const { width } = useWindowDimensions();
  const inner = Math.min(width, 560) - space[5] * 2;
  const cardW = (inner - space[3] * 2) / 3;
  return (
    <View style={styles.themes} accessibilityRole="radiogroup">
      {SKIN_IDS.map((id) => (
        <ThemeCard key={id} id={id} width={cardW} selected={id === value} onPress={() => onChange(id)} />
      ))}
    </View>
  );
}

function ThemeCard({ id, width, selected, onPress }: { id: SkinId; width: number; selected: boolean; onPress: () => void }) {
  const t = useStrings();
  const k = SKINS[id];
  const names = t.settings.themes[id];
  const tile = k.tiles[2048];
  const tileSide = Math.round(width * 0.36);
  const stroke = k.stroke > 0 ? 2 : 0;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected, checked: selected }}
      accessibilityLabel={t.settings.themeA11y(names.name, selected)}
      accessibilityHint={names.body}
      style={({ pressed }) => [styles.themeCard, { width }, selected && styles.themeCardOn, pressed && styles.pressed]}
    >
      <View style={styles.preview}>
        <LinearGradient colors={k.sky} style={StyleSheet.absoluteFill} />
        <View style={[styles.previewTile, { width: tileSide, height: tileSide, borderWidth: stroke, borderColor: k.outline }]}>
          <LinearGradient colors={[tile.top, tile.bottom]} style={StyleSheet.absoluteFill} />
          <Text style={[styles.previewTileText, { color: tile.number }]} allowFontScaling={false}>
            2048
          </Text>
        </View>
        <View style={[styles.previewKey, { backgroundColor: k.tones.mint.bottom, borderWidth: stroke, borderColor: k.outline, boxShadow: `0 3px 0 0 ${k.tones.mint.depth}` }]}>
          <Text style={[styles.previewKeyText, { color: k.tones.mint.text }]} allowFontScaling={false}>
            ▶
          </Text>
        </View>
      </View>
      <Text style={styles.themeName} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3}>
        {names.name}
      </Text>
      <Text style={styles.themeBody} numberOfLines={2} maxFontSizeMultiplier={1.3}>
        {names.body}
      </Text>
      {selected ? (
        <View style={styles.check} pointerEvents="none">
          <Icon name="check" size={14} color={keyTones.gold.text} />
        </View>
      ) : null}
    </Pressable>
  );
}

/** Settings row: an icon chip, the label (and a note), and the control on the right. */
function Row({ icon, label, description, children, last }: { icon: IconName; label: string; description?: string; children?: ReactNode; last?: boolean }) {
  return (
    <View style={styles.row}>
      <View style={styles.iconChip}>
        <Icon name={icon} size={18} color="#FFFFFF" />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowLabel} maxFontSizeMultiplier={1.4}>
          {label}
        </Text>
        {description ? (
          <Text style={styles.desc} maxFontSizeMultiplier={1.4}>
            {description}
          </Text>
        ) : null}
      </View>
      {children}
      {!last ? <View style={styles.divider} /> : null}
    </View>
  );
}

/** A chunky game toggle: an outlined pill and a knob that slides. Announced as a switch. */
function GameToggle({ value, disabled, label, hint, onChange }: { value: boolean; disabled?: boolean; label: string; hint?: string; onChange: (v: boolean) => void }) {
  const reduceMotion = useReduceMotion();
  const x = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    x.set(withTiming(value ? 1 : 0, { duration: reduceMotion ? 0 : 150 }));
  }, [value, x, reduceMotion]);
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() * 22 }] }));
  const on = keyTones.mint;
  return (
    <Pressable
      onPress={() => {
        if (disabled) return;
        feedback.tap();
        onChange(!value);
      }}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ checked: value, disabled: !!disabled }}
      hitSlop={10}
      style={[styles.toggle, { backgroundColor: value ? on.bottom : alpha('#000000', 0.35), opacity: disabled ? 0.55 : 1 }]}
    >
      <Animated.View style={[styles.knob, knob]} />
    </Pressable>
  );
}

function ToggleRow({ icon, label, description, value, onChange, disabled, last }: { icon: IconName; label: string; description?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean; last?: boolean }) {
  return (
    <Row icon={icon} label={label} description={description} last={last}>
      <GameToggle value={value} disabled={disabled} label={label} hint={description} onChange={onChange} />
    </Row>
  );
}

function PressRow({ icon, label, onPress, last }: { icon: IconName; label: string; onPress: () => void; last?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [pressed && styles.pressed]}>
      <Row icon={icon} label={label} last={last}>
        <Icon name="chevronRight" size={18} color={colors.text.secondary} />
      </Row>
    </Pressable>
  );
}

/** Language as two big choices: the picked one is a lit key, the other a quiet one. */
function LanguagePicker({ value, onChange }: { value: Language; onChange: (v: Language) => void }) {
  const options: { value: Language; label: string }[] = [
    { value: 'vi', label: 'Tiếng Việt' },
    { value: 'en', label: 'English' },
  ];
  return (
    <View style={styles.langs} accessibilityRole="radiogroup">
      {options.map((o) => {
        const selected = o.value === value;
        const tone = selected ? keyTones.blue : keyTones.ink;
        return (
          <View key={o.value} style={styles.flex} accessibilityRole="radio" accessibilityState={{ selected, checked: selected }}>
            <Key label={o.label} onPress={() => onChange(o.value)} tone={tone} height={50} depth={selected ? 6 : 4} radius={16}>
              <View style={styles.langInner}>
                {selected ? <Icon name="check" size={16} color={tone.text} /> : null}
                <KeyLabel text={o.label} tone={tone} size={15} />
              </View>
            </Key>
          </View>
        );
      })}
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    section: { gap: space[2] },
    sectionLabel: { paddingHorizontal: space[1], fontFamily: fonts.display, fontSize: 12, letterSpacing: 1.4, color: '#FFFFFF' },
    themes: { flexDirection: 'row', gap: space[3] },
    themeCard: {
      borderRadius: 20,
      padding: 6,
      paddingBottom: 10,
      gap: 4,
      backgroundColor: colors.panel.bottom,
      borderWidth: Math.max(STROKE, 1.5),
      borderColor: STROKE > 0 ? OUTLINE : colors.border.default,
      boxShadow: `0 4px 0 0 ${OUTLINE}`,
    },
    themeCardOn: { borderColor: keyTones.gold.top, borderWidth: 3 },
    preview: { height: 92, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', gap: 8 },
    previewTile: { borderRadius: 10, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-5deg' }] },
    previewTileText: { fontFamily: fonts.display, fontSize: 11 },
    previewKey: { width: 46, height: 18, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
    previewKeyText: { fontSize: 9, lineHeight: 12 },
    themeName: { marginTop: 4, paddingHorizontal: 4, fontFamily: fonts.display, fontSize: 14, color: '#FFFFFF', textAlign: 'center' },
    themeBody: { paddingHorizontal: 4, fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, color: colors.text.secondary, textAlign: 'center' },
    check: {
      position: 'absolute',
      top: -9,
      right: -9,
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: keyTones.gold.top,
      borderWidth: 2,
      borderColor: STROKE > 0 ? OUTLINE : keyTones.gold.depth,
      alignItems: 'center',
      justifyContent: 'center',
    },
    row: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[4], paddingVertical: space[3] },
    iconChip: {
      width: 36,
      height: 36,
      borderRadius: 11,
      backgroundColor: keyTones.ink.bottom,
      borderWidth: Math.min(STROKE, 2),
      borderColor: OUTLINE,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rowText: { flex: 1, gap: 2 },
    rowLabel: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 21, color: colors.text.primary },
    desc: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 17, color: colors.text.secondary },
    value: { fontFamily: fonts.bold, fontSize: 15, color: colors.text.secondary, fontVariant: ['tabular-nums'] },
    divider: { position: 'absolute', left: space[4] + 48, right: space[4], bottom: 0, height: StyleSheet.hairlineWidth * 2, backgroundColor: 'rgba(255,255,255,0.12)' },
    pressed: { opacity: 0.75 },
    toggle: {
      width: 56,
      height: 34,
      borderRadius: 17,
      padding: 3,
      borderWidth: Math.max(STROKE, 1.5),
      borderColor: STROKE > 0 ? OUTLINE : colors.border.default,
      justifyContent: 'center',
    },
    knob: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: '#FFFFFF',
      borderWidth: Math.min(STROKE, 2),
      borderColor: OUTLINE,
      boxShadow: '0 2px 3px rgba(0,0,0,0.3)',
    },
    langs: { flexDirection: 'row', gap: space[3] },
    langInner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    danger: { gap: space[2], marginTop: space[2] },
    dangerNote: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 17, color: colors.text.secondary, textAlign: 'center' },
  }),
);

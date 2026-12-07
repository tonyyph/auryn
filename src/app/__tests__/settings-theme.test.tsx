import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { en } from '../../i18n/en';
import { emptyOnboarding } from '../../persistence/schema';
import { useAppStore } from '../../state/appStore';
import Settings from '../settings';

jest.mock('expo-router', () => ({ router: { back: jest.fn(), canGoBack: jest.fn(() => true), push: jest.fn(), replace: jest.fn() } }));
jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { version: '1.0.0' } } }));
jest.mock('../../services/reminders', () => ({ remindersSupported: false, enableReminders: jest.fn(), syncReminders: jest.fn() }));
// A device that can switch icons; the native call itself is a mock.
jest.mock('../../services/appIcon', () => ({ themeIconsSupported: true, applyThemeIcon: jest.fn(() => Promise.resolve(true)) }));

const mockApplyIcon = jest.requireMock<{ applyThemeIcon: jest.Mock }>('../../services/appIcon').applyThemeIcon;
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const show = () =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <Settings />
    </SafeAreaProvider>,
  );
const t = en.settings;
const card = (id: 'arcade' | 'aurora' | 'sunset', selected = false) => screen.getByLabelText(t.themeA11y(t.themes[id].name, selected));

beforeEach(() => {
  jest.clearAllMocks();
  useAppStore.setState({ settings: { ...useAppStore.getState().settings, language: 'en', theme: 'arcade' }, onboarding: emptyOnboarding() });
});

describe('theme picker and the app icon', () => {
  it('explains once that the icon follows the theme, then switches both', async () => {
    await show();
    await fireEvent.press(card('sunset'));
    // The notice is up; nothing has changed yet.
    expect(screen.getByText(t.iconNoticeTitle)).toBeTruthy();
    expect(screen.getByText(t.iconNoticeBody(t.themes.sunset.name))).toBeTruthy();
    expect(useAppStore.getState().settings.theme).toBe('arcade');
    expect(useAppStore.getState().onboarding.iconNoticeShown).toBe(true);

    await fireEvent.press(screen.getByLabelText(t.iconNoticeConfirm));
    expect(useAppStore.getState().settings.theme).toBe('sunset');
    expect(mockApplyIcon).toHaveBeenCalledWith('sunset');
  });

  it('never shows the notice a second time', async () => {
    useAppStore.setState({ onboarding: { ...emptyOnboarding(), iconNoticeShown: true } });
    await show();
    await fireEvent.press(card('aurora'));
    expect(screen.queryByText(t.iconNoticeTitle)).toBeNull();
    expect(useAppStore.getState().settings.theme).toBe('aurora');
    expect(mockApplyIcon).toHaveBeenCalledWith('aurora');
  });

  it('cancelling keeps the theme and icon, and the notice still counts as seen', async () => {
    await show();
    await fireEvent.press(card('aurora'));
    await fireEvent.press(screen.getByLabelText(t.cancel));
    expect(useAppStore.getState().settings.theme).toBe('arcade');
    expect(mockApplyIcon).not.toHaveBeenCalled();
    expect(useAppStore.getState().onboarding.iconNoticeShown).toBe(true);
  });

  it('picking the current theme does nothing', async () => {
    await show();
    await fireEvent.press(card('arcade', true));
    expect(screen.queryByText(t.iconNoticeTitle)).toBeNull();
    expect(mockApplyIcon).not.toHaveBeenCalled();
  });
});

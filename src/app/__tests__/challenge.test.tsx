import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { dateKey } from '../../engine';
import { en } from '../../i18n/en';
import { emptyDaily } from '../../persistence/schema';
import { useAppStore } from '../../state/appStore';
import ChallengeScreen from '../challenge';

const mockParams: { current: Record<string, string> } = { current: {} };

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParams.current,
  router: { replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => false), push: jest.fn() },
  Redirect: ({ href }: { href: string }) => {
    const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
    return <Text>{`redirect:${String(href)}`}</Text>;
  },
}));

const mockRouter = jest.requireMock<{ router: { replace: jest.Mock } }>('expo-router').router;
const today = dateKey(new Date());
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const show = () =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ChallengeScreen />
    </SafeAreaProvider>,
  );
const t = en.challenge;

beforeEach(() => {
  jest.clearAllMocks();
  useAppStore.setState({ settings: { ...useAppStore.getState().settings, language: 'en' }, daily: emptyDaily(), mode: 'classic', parked: null });
});

describe('challenge screen', () => {
  it('offers today’s challenge, remembers the rival and starts the daily', async () => {
    mockParams.current = { d: today, s: '1200', t: '128' };
    await show();
    expect(screen.getByText(t.body('1,200'))).toBeTruthy();
    expect(useAppStore.getState().daily.rival).toEqual({ key: today, score: 1200, top: 128 });

    await fireEvent.press(screen.getByLabelText(t.accept));
    expect(useAppStore.getState().mode).toBe('daily');
    expect(mockRouter.replace).toHaveBeenCalledWith('/game');
  });

  it('compares once today is finished', async () => {
    const last = { key: today, day: 1, score: 900, top: 64, moves: 50, grid: Array(16).fill(0), streak: 1 };
    useAppStore.setState({ daily: { ...emptyDaily(), last } });
    mockParams.current = { d: today, s: '1200', t: '128' };
    await show();
    expect(screen.getByText(t.lose('300'))).toBeTruthy();
    expect(screen.queryByLabelText(t.accept)).toBeNull();
  });

  it('explains a past challenge without taking it as the rival', async () => {
    mockParams.current = { d: '2026-11-28', s: '1200', t: '128' };
    await show();
    if (today > '2026-11-28') {
      expect(screen.getByText(t.pastTitle)).toBeTruthy();
      expect(useAppStore.getState().daily.rival).toBeNull();
    }
  });

  it('sends a broken link home', async () => {
    mockParams.current = { d: 'nope', s: 'x', t: '3' };
    await show();
    expect(screen.getByText('redirect:/')).toBeTruthy();
  });
});

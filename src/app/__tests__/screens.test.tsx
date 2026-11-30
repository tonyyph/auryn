import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CrashScreen } from '../../components/CrashScreen';
import { dateKey, emptyStats } from '../../engine';
import { en } from '../../i18n/en';
import { emptyDaily } from '../../persistence/schema';
import { useAppStore } from '../../state/appStore';
import Stats from '../stats';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => false), push: jest.fn() },
}));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const inShell = (el: React.ReactElement) => render(<SafeAreaProvider initialMetrics={metrics}>{el}</SafeAreaProvider>);

beforeEach(() => {
  useAppStore.setState({ settings: { ...useAppStore.getState().settings, language: 'en' }, stats: emptyStats(), daily: emptyDaily() });
});

describe('crash screen', () => {
  it('says the game is safe and retries', async () => {
    const retry = jest.fn(() => Promise.resolve());
    await render(<CrashScreen error={new Error('boom')} retry={retry} />);
    expect(screen.getByText(en.crash.title)).toBeTruthy();
    expect(screen.getByText(en.crash.body)).toBeTruthy();
    await fireEvent.press(screen.getByText(en.crash.retry));
    expect(retry).toHaveBeenCalled();
  });
});

describe('records screen', () => {
  it('shows the empty state before anything is played', async () => {
    await inShell(<Stats />);
    expect(screen.getByText(en.stats.emptyTitle)).toBeTruthy();
    expect(screen.queryByText(en.stats.daily)).toBeNull();
  });

  it('adds the daily block once a day has been played', async () => {
    const today = dateKey(new Date());
    const last = { key: today, day: 1, score: 1500, top: 128, moves: 90, grid: Array(16).fill(0), streak: 4 };
    useAppStore.setState({ stats: { ...emptyStats(), bestScore: 3000, gamesFinished: 2, totalMoves: 400, largestTile: 256 }, daily: { ...emptyDaily(), last, best: 1500, longest: 6, played: 9 } });
    await inShell(<Stats />);
    expect(screen.getByText(en.stats.daily)).toBeTruthy();
    expect(screen.getByLabelText(`${en.stats.streakNow}: 🔥 4`)).toBeTruthy();
    expect(screen.getByLabelText(`${en.stats.streakBest}: 6`)).toBeTruthy();
    expect(screen.getByLabelText(`${en.stats.dailyBest}: 1,500`)).toBeTruthy();
    expect(screen.getByLabelText(`${en.stats.daysPlayed}: 9`)).toBeTruthy();
  });
});

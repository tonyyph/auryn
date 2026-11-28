import { NativeModule, requireOptionalNativeModule } from 'expo';

declare class AurynGameCenterModule extends NativeModule<{}> {
  isAuthenticated(): boolean;
  authenticate(): Promise<boolean>;
  submitScore(score: number, leaderboardIds: string[]): Promise<boolean>;
  showLeaderboard(leaderboardId: string | null): Promise<boolean>;
}

/** Null where the native module isn't built in (Android, web, Expo Go): callers treat that as "no Game Center". */
export default requireOptionalNativeModule<AurynGameCenterModule>('AurynGameCenter');

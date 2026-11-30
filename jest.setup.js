/* global jest */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// Screen tests: Reanimated and Worklets ship their own JS mocks (no native runtime under Jest).
jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'));
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));
// Sound and haptics are native-only; screen tests just need them to be callable.
jest.mock('expo-audio', () => ({
  createAudioPlayer: () => ({ play() {}, pause() {}, seekTo() {}, remove() {}, volume: 1 }),
  setAudioModeAsync: () => Promise.resolve(),
}));

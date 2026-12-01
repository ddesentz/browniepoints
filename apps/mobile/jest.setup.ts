// Jest setup: deterministic env + native module mocks.
process.env.EXPO_PUBLIC_SUPABASE_URL ??= 'http://127.0.0.1:55321';
process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??= 'test-publishable-key';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock factories must be sync
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

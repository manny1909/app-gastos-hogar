import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  isDarkTheme,
  loadThemePreference,
  saveThemePreference,
} from '../preference';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(),
    setItem: jest.fn(),
  },
}));

const storage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;

describe('theme preference', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('uses the device appearance for the system preference', () => {
    expect(isDarkTheme('system', 'dark')).toBe(true);
    expect(isDarkTheme('system', 'light')).toBe(false);
    expect(isDarkTheme('system', null)).toBe(false);
  });

  it('keeps an explicitly selected light or dark theme', () => {
    expect(isDarkTheme('light', 'dark')).toBe(false);
    expect(isDarkTheme('dark', 'light')).toBe(true);
  });

  it('loads a saved preference and falls back to the system for invalid data', async () => {
    storage.getItem.mockResolvedValueOnce('dark').mockResolvedValueOnce('sepia');

    await expect(loadThemePreference()).resolves.toBe('dark');
    await expect(loadThemePreference()).resolves.toBe('system');
  });

  it('falls back to the system preference when storage cannot be read', async () => {
    storage.getItem.mockRejectedValueOnce(new Error('storage unavailable'));

    await expect(loadThemePreference()).resolves.toBe('system');
  });

  it('persists the selected preference', async () => {
    storage.setItem.mockResolvedValueOnce(undefined);

    await expect(saveThemePreference('light')).resolves.toBeUndefined();
    expect(storage.setItem).toHaveBeenCalledWith(
      '@app-gastos-hogar/theme-preference',
      'light',
    );
  });
});

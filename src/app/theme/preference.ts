import AsyncStorage from '@react-native-async-storage/async-storage';

export type ThemePreference = 'system' | 'light' | 'dark';
export type SystemColorScheme = 'light' | 'dark' | 'unspecified' | null;

const THEME_PREFERENCE_KEY = '@app-gastos-hogar/theme-preference';

export function isDarkTheme(
  preference: ThemePreference,
  systemScheme: SystemColorScheme,
): boolean {
  return (
    preference === 'dark' ||
    (preference === 'system' && systemScheme === 'dark')
  );
}

export async function loadThemePreference(): Promise<ThemePreference> {
  try {
    const storedPreference = await AsyncStorage.getItem(THEME_PREFERENCE_KEY);

    if (
      storedPreference === 'system' ||
      storedPreference === 'light' ||
      storedPreference === 'dark'
    ) {
      return storedPreference;
    }
  } catch {
    // If local storage is unavailable, keep the default system appearance.
  }

  return 'system';
}

export async function saveThemePreference(
  preference: ThemePreference,
): Promise<void> {
  await AsyncStorage.setItem(THEME_PREFERENCE_KEY, preference);
}

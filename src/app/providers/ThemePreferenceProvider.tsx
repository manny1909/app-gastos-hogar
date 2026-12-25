import type { PropsWithChildren } from 'react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import {
  loadThemePreference,
  saveThemePreference,
  type ThemePreference,
} from '@app/theme/preference';

type ThemePreferenceContextValue = {
  preference: ThemePreference;
  ready: boolean;
  setPreference: (preference: ThemePreference) => Promise<void>;
};

const ThemePreferenceContext =
  createContext<ThemePreferenceContextValue | null>(null);

export function ThemePreferenceProvider({ children }: PropsWithChildren) {
  const [preference, setPreferenceState] = useState<ThemePreference>('system');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let isMounted = true;

    void loadThemePreference().then((storedPreference) => {
      if (isMounted) {
        setPreferenceState(storedPreference);
        setReady(true);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  const setPreference = useCallback(async (nextPreference: ThemePreference) => {
    await saveThemePreference(nextPreference);
    setPreferenceState(nextPreference);
  }, []);

  return (
    <ThemePreferenceContext.Provider
      value={{ preference, ready, setPreference }}
    >
      {children}
    </ThemePreferenceContext.Provider>
  );
}

export function useThemePreference(): ThemePreferenceContextValue {
  const context = useContext(ThemePreferenceContext);

  if (!context) {
    throw new Error(
      'useThemePreference debe utilizarse dentro de ThemePreferenceProvider.',
    );
  }

  return context;
}

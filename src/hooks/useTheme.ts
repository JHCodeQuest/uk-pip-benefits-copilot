import { useEffect, useState } from 'react';

export type ThemePreference = 'light' | 'dark' | 'system';

const THEME_KEY = 'uk-pip-theme';

function readStoredTheme(): ThemePreference {
  try {
    const val = localStorage.getItem(THEME_KEY);
    if (val === 'light' || val === 'dark' || val === 'system') return val;
  } catch {
    // ignore
  }
  return 'system';
}

export function useTheme() {
  const [preference, setPreference] = useState<ThemePreference>(readStoredTheme);

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const apply = () => {
      const shouldBeDark =
        preference === 'dark' || (preference === 'system' && media.matches);
      root.classList.toggle('dark', shouldBeDark);
    };

    apply();
    try {
      localStorage.setItem(THEME_KEY, preference);
    } catch {
      // ignore
    }

    if (preference === 'system') {
      media.addEventListener('change', apply);
      return () => media.removeEventListener('change', apply);
    }
  }, [preference]);

  return { preference, setPreference };
}

/* eslint-disable react-hooks/exhaustive-deps */

import { useState, useEffect, createContext, useContext } from 'react';
import { updateUserTheme } from '@lib/firebase/utils';
import { useAuth } from './auth-context';
import type { ReactNode, ChangeEvent } from 'react';
import type { Theme, Accent } from '@lib/types/theme';

type ThemeContext = {
  theme: Theme;
  accent: Accent;
  changeTheme: ({ target: { value } }: ChangeEvent<HTMLInputElement>) => void;
  changeAccent: ({ target: { value } }: ChangeEvent<HTMLInputElement>) => void;
};

export const ThemeContext = createContext<ThemeContext | null>(null);

type ThemeContextProviderProps = {
  children: ReactNode;
};

// ── Migration helpers ─────────────────────────────────────────────────────────
// Villa v2: force all users onto dark + teal unless they have already
// explicitly chosen a v2-era preference. We track this with a localStorage
// flag 'villa_v2_migrated'. Once set, we respect their choice.

const MIGRATION_KEY = 'villa_bento_daylight_v3';

/** Remap legacy accent values to Villa Social Bento Daylight equivalents */
function migrateAccent(accent: Accent | null): Accent {
  if (!accent) return 'yellow';
  return accent;
}

/** Default to Warm Bento Daylight ('light') on initial v3 migration */
function migrateTheme(_theme: Theme | null): Theme {
  return 'light';
}

function setInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'light';

  if (localStorage.getItem(MIGRATION_KEY)) {
    const saved = localStorage.getItem('theme') as Theme | null;
    return saved ?? 'light';
  }

  const migrated = migrateTheme(null);
  localStorage.setItem('theme', migrated);
  return migrated;
}

function setInitialAccent(): Accent {
  if (typeof window === 'undefined') return 'yellow';

  // If already migrated, respect saved preference
  if (localStorage.getItem(MIGRATION_KEY)) {
    const saved = localStorage.getItem('accent') as Accent | null;
    return saved ?? 'teal';
  }

  // First visit post-v2: migrate and mark done
  const saved = localStorage.getItem('accent') as Accent | null;
  const migrated = migrateAccent(saved);
  localStorage.setItem('accent', migrated);
  // Mark migration complete after both theme + accent are set
  localStorage.setItem(MIGRATION_KEY, '1');
  return migrated;
}
// ─────────────────────────────────────────────────────────────────────────────

export function ThemeContextProvider({
  children
}: ThemeContextProviderProps): JSX.Element {
  const [theme, setTheme] = useState<Theme>(setInitialTheme);
  const [accent, setAccent] = useState<Accent>(setInitialAccent);

  const { user } = useAuth();
  const { id: userId, theme: userTheme, accent: userAccent } = user ?? {};

  // Sync from Firebase — only migrate on first pre-v3 visit
  useEffect(() => {
    if (user && userTheme) {
      if (typeof window !== 'undefined' && localStorage.getItem(MIGRATION_KEY)) {
        setTheme(userTheme);
        localStorage.setItem('theme', userTheme);
        return;
      }
      const migrated = migrateTheme(userTheme);
      setTheme(migrated);
      if (typeof window !== 'undefined') {
        localStorage.setItem('theme', migrated);
        localStorage.setItem(MIGRATION_KEY, '1');
      }
      if (migrated !== userTheme) {
        void updateUserTheme(user.id, { theme: migrated });
      }
    }
  }, [userId, userTheme]);

  useEffect(() => {
    if (user && userAccent) {
      if (typeof window !== 'undefined' && localStorage.getItem(MIGRATION_KEY)) {
        setAccent(userAccent);
        localStorage.setItem('accent', userAccent);
        return;
      }
      const migrated = migrateAccent(userAccent);
      setAccent(migrated);
      // If migration changed the value, persist it back to Firebase
      if (migrated !== userAccent) {
        void updateUserTheme(user.id, { accent: migrated });
      }
    }
  }, [userId, userAccent]);

  // Apply persisted Display & Accessibility preferences (font size, reduce motion, high contrast)
  useEffect(() => {
    const FONT_SIZE_PX: Record<string, string> = {
      small: '14px',
      default: '16px',
      large: '18px',
      xl: '20px'
    };

    const applyDisplayPrefs = (): void => {
      if (typeof window === 'undefined') return;
      const root = document.documentElement;
      try {
        const raw = localStorage.getItem('villa_settings_v1');
        const parsed = raw
          ? (JSON.parse(raw) as {
              fontSize?: string;
              reduceMotion?: boolean;
              highContrast?: boolean;
            })
          : {};
        const sizeKey = parsed.fontSize ?? 'default';
        root.dataset.fontSize = sizeKey;
        root.style.fontSize = FONT_SIZE_PX[sizeKey] ?? '16px';
        root.classList.toggle('villa-reduce-motion', Boolean(parsed.reduceMotion));
        root.classList.toggle('villa-high-contrast', Boolean(parsed.highContrast));
      } catch {
        root.dataset.fontSize = 'default';
        root.style.fontSize = '16px';
        root.classList.remove('villa-reduce-motion', 'villa-high-contrast');
      }
    };

    applyDisplayPrefs();
    window.addEventListener('villa-prefs-changed', applyDisplayPrefs);
    window.addEventListener('storage', applyDisplayPrefs);
    return () => {
      window.removeEventListener('villa-prefs-changed', applyDisplayPrefs);
      window.removeEventListener('storage', applyDisplayPrefs);
    };
  }, []);

  useEffect(() => {
    const flipTheme = (theme: Theme): NodeJS.Timeout | undefined => {
      const root = document.documentElement;
      const targetTheme = theme === 'dim' ? 'dark' : theme;

      if (targetTheme === 'dark') root.classList.add('dark');
      else root.classList.remove('dark');

      root.style.setProperty('--main-background', `var(--${theme}-background)`);
      root.style.setProperty(
        '--main-search-background',
        `var(--${theme}-search-background)`
      );
      root.style.setProperty(
        '--main-sidebar-background',
        `var(--${theme}-sidebar-background)`
      );

      if (user) {
        localStorage.setItem('theme', theme);
        return setTimeout(() => void updateUserTheme(user.id, { theme }), 500);
      }

      return undefined;
    };

    const timeoutId = flipTheme(theme);
    return () => clearTimeout(timeoutId);
  }, [userId, theme]);

  useEffect(() => {
    const flipAccent = (accent: Accent): NodeJS.Timeout | undefined => {
      const root = document.documentElement;
      root.style.setProperty('--main-accent', `var(--accent-${accent})`);

      if (user) {
        localStorage.setItem('accent', accent);
        return setTimeout(() => void updateUserTheme(user.id, { accent }), 500);
      }

      return undefined;
    };

    const timeoutId = flipAccent(accent);
    return () => clearTimeout(timeoutId);
  }, [userId, accent]);

  const changeTheme = ({
    target: { value }
  }: ChangeEvent<HTMLInputElement>): void => setTheme(value as Theme);

  const changeAccent = ({
    target: { value }
  }: ChangeEvent<HTMLInputElement>): void => setAccent(value as Accent);

  const value: ThemeContext = { theme, accent, changeTheme, changeAccent };

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContext {
  const context = useContext(ThemeContext);
  if (!context)
    throw new Error('useTheme must be used within an ThemeContextProvider');
  return context;
}

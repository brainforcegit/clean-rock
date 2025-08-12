import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Terminal color palettes
export const themes = {
  'amber': {
    name: 'Amber Phosphor',
    bg: '#0a0400',
    bgSecondary: '#150800',
    border: '#ffaa00',
    borderSecondary: '#cc8800',
    text: '#ffaa00',
    textSecondary: '#ff9900',
    textMuted: '#cc7700',
    accent: '#ffcc00',
    accentHover: '#ffdd44',
    prompt: '#ffaa00',
    error: '#ff3333',
    warning: '#ff9900',
    success: '#ffaa00',
    link: '#ffcc44',
  },
  'terminal': {
    name: 'Classic Terminal',
    bg: '#0f172a',
    bgSecondary: '#1e293b',
    border: '#334155',
    borderSecondary: '#475569',
    text: '#cbd5e1',
    textSecondary: '#94a3b8',
    textMuted: '#64748b',
    accent: '#38bdf8',
    accentHover: '#0ea5e9',
    prompt: '#22d3ee',
    error: '#f87171',
    warning: '#fbbf24',
    success: '#4ade80',
    link: '#60a5fa',
  }
};

export type ThemeName = keyof typeof themes;
export type Theme = typeof themes[ThemeName];

interface ThemeStore {
  currentTheme: ThemeName;
  setTheme: (theme: ThemeName) => void;
  getTheme: () => Theme;
}

export const useThemeStore = create<ThemeStore>()(
  persist(
    (set, get) => ({
      currentTheme: 'amber' as ThemeName,
      setTheme: (theme: ThemeName) => {
        set({ currentTheme: theme });
        // Force immediate theme application
        if (typeof window !== 'undefined') {
          const newTheme = themes[theme];
          const root = document.documentElement;
          root.style.setProperty('--theme-bg', newTheme.bg);
          root.style.setProperty('--theme-bg-secondary', newTheme.bgSecondary);
          root.style.setProperty('--theme-border', newTheme.border);
          root.style.setProperty('--theme-border-secondary', newTheme.borderSecondary);
          root.style.setProperty('--theme-text', newTheme.text);
          root.style.setProperty('--theme-text-secondary', newTheme.textSecondary);
          root.style.setProperty('--theme-text-muted', newTheme.textMuted);
          root.style.setProperty('--theme-accent', newTheme.accent);
          root.style.setProperty('--theme-accent-hover', newTheme.accentHover);
          root.style.setProperty('--theme-prompt', newTheme.prompt);
          root.style.setProperty('--theme-error', newTheme.error);
          root.style.setProperty('--theme-warning', newTheme.warning);
          root.style.setProperty('--theme-success', newTheme.success);
          root.style.setProperty('--theme-link', newTheme.link);
          document.body.style.backgroundColor = newTheme.bg;
        }
      },
      getTheme: () => themes[get().currentTheme],
    }),
    {
      name: 'theme-storage',
      partialize: (state) => ({
        currentTheme: state.currentTheme,
      }),
      onRehydrateStorage: () => (state) => {
        // Ensure amber theme is applied after hydration
        if (state && typeof window !== 'undefined') {
          const theme = themes[state.currentTheme || 'amber'];
          const root = document.documentElement;
          root.style.setProperty('--theme-bg', theme.bg);
          root.style.setProperty('--theme-bg-secondary', theme.bgSecondary);
          root.style.setProperty('--theme-border', theme.border);
          root.style.setProperty('--theme-border-secondary', theme.borderSecondary);
          root.style.setProperty('--theme-text', theme.text);
          root.style.setProperty('--theme-text-secondary', theme.textSecondary);
          root.style.setProperty('--theme-text-muted', theme.textMuted);
          root.style.setProperty('--theme-accent', theme.accent);
          root.style.setProperty('--theme-accent-hover', theme.accentHover);
          root.style.setProperty('--theme-prompt', theme.prompt);
          root.style.setProperty('--theme-error', theme.error);
          root.style.setProperty('--theme-warning', theme.warning);
          root.style.setProperty('--theme-success', theme.success);
          root.style.setProperty('--theme-link', theme.link);
          document.body.style.backgroundColor = theme.bg;
        }
      },
    }
  )
);
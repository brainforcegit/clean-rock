'use client';
import { useEffect, useLayoutEffect, useState } from 'react';
import { useThemeStore } from '@/store/themeStore';

// Use useLayoutEffect on client, useEffect on server
const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const { currentTheme, getTheme, setTheme } = useThemeStore();
  
  // Apply theme as early as possible to prevent flash
  useIsomorphicLayoutEffect(() => {
    const theme = getTheme();
    const root = document.documentElement;
    
    // Set CSS variables for theme colors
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
    
    // Also set body background color
    document.body.style.backgroundColor = theme.bg;
    
    setIsReady(true);
  }, [currentTheme, getTheme]);
  
  // Show loading state briefly to prevent hydration mismatch
  if (!isReady) {
    return (
      <div 
        style={{ 
          backgroundColor: 'var(--theme-bg, #0a0a0a)',
          minHeight: '100vh'
        }}
      />
    );
  }
  
  return <>{children}</>;
}
'use client';
import { useState, useEffect } from 'react';
import { useThemeStore, themes, type ThemeName } from '@/store/themeStore';
import { useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { RiLogoutBoxRLine } from 'react-icons/ri';

export default function Footer() {
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [userId, setUserId] = useState<string | null>(null);
  const [loaderFrame, setLoaderFrame] = useState(0);

  // Get userId from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const uid = localStorage.getItem('uid');
      setUserId(uid);
    }
  }, []);

  // Fetch user data from Convex
  const currentUser = useQuery(
    api.users.getUserById, 
    userId ? { id: userId as any } : "skip"
  );
  
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    
    return () => clearInterval(timer);
  }, []);

  // Animate loader when user is not loaded
  useEffect(() => {
    if (userId && !currentUser) {
      const loaderTimer = setInterval(() => {
        setLoaderFrame(prev => (prev + 1) % 8);
      }, 200);
      
      return () => clearInterval(loaderTimer);
    }
  }, [userId, currentUser]);
  
  const { 
    currentTheme, 
    setTheme, 
    getTheme
  } = useThemeStore();
  
  const theme = getTheme();

  // Snake loader animation - moves around a 3x2 grid
  const getSnakeLoader = () => {
    const frames = [
      '▓░░░',  // Frame 0: snake at position 0
      '░▓░░',  // Frame 1: snake at position 1  
      '░░▓░',  // Frame 2: snake at position 2
      '░░░▓',  // Frame 3: snake at position 3
      '░░▓░',  // Frame 4: snake at position 2 (going back)
      '░▓░░',  // Frame 5: snake at position 1 (going back)
      '▓░░░',  // Frame 6: snake at position 0 (going back)
      '░▓░░',  // Frame 7: snake at position 1 (restart cycle)
    ];
    return frames[loaderFrame];
  };

  // Only show footer if user is authenticated (has userId)
  if (!userId) {
    return null;
  }

  const handleLogout = () => {
    console.log('Logout button clicked!'); // Debug log
    if (typeof window !== 'undefined') {
      localStorage.removeItem('uid');
      window.location.reload();
    }
  };

  return (
    <>
      {/* Palette Popup */}
      {isPaletteOpen && (
        <div 
          className="fixed bottom-12 right-4 z-45 w-96 font-mono text-xs overflow-hidden animate-slideUp"
          style={{
            backgroundColor: theme.bg,
            border: `2px solid ${theme.border}`,
            boxShadow: '0 -4px 12px rgba(0,0,0,0.5)',
          }}
        >
          {/* Header */}
          <div 
            className="px-4 py-2 flex items-center justify-between"
            style={{
              backgroundColor: theme.bgSecondary,
              borderBottom: `1px solid ${theme.border}`,
              color: theme.text,
            }}
          >
            <span className="font-bold">THEME CONTROL PANEL</span>
            <button
              onClick={() => setIsPaletteOpen(false)}
              className="hover:scale-110 transition-transform"
              style={{ color: theme.error }}
            >
              ✕
            </button>
          </div>

          {/* Color Palettes Section */}
          <div className="p-4">
            <div 
              className="mb-3 pb-2 text-xs font-bold"
              style={{ 
                borderBottom: `1px dashed ${theme.borderSecondary}`,
                color: theme.textSecondary,
              }}
            >
              SELECT THEME
            </div>
            <div className="flex gap-3">
              {(Object.keys(themes) as ThemeName[]).map((themeName) => {
                const t = themes[themeName];
                const isActive = currentTheme === themeName;
                return (
                  <button
                    key={themeName}
                    onClick={() => setTheme(themeName)}
                    className="flex-1 p-3 text-left transition-all duration-200 hover:scale-105 text-xs"
                    style={{
                      backgroundColor: isActive ? theme.bgSecondary : 'transparent',
                      border: `1px solid ${isActive ? theme.accent : theme.borderSecondary}`,
                      color: isActive ? theme.accent : theme.textMuted,
                    }}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <span>{isActive ? '▶' : '▷'}</span>
                      <span className="font-bold">{t.name}</span>
                    </div>
                    <div className="flex gap-1">
                      <div 
                        className="w-4 h-4 rounded-sm"
                        style={{ backgroundColor: t.bg }}
                      />
                      <div 
                        className="w-4 h-4 rounded-sm"
                        style={{ backgroundColor: t.text }}
                      />
                      <div 
                        className="w-4 h-4 rounded-sm"
                        style={{ backgroundColor: t.accent }}
                      />
                      <div 
                        className="w-4 h-4 rounded-sm"
                        style={{ backgroundColor: t.prompt }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Footer Bar */}
      <footer 
        className="fixed bottom-0 left-0 right-0 z-40 h-10 flex items-center justify-between px-4 font-mono text-xs"
        style={{
          backgroundColor: theme.bgSecondary,
          borderTop: `1px solid ${theme.border}`,
          boxShadow: '0 -2px 8px rgba(0,0,0,0.3)',
        }}
      >
        {/* Left side - Status */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span 
              className="inline-block w-2 h-2 rounded-full animate-pulse"
              style={{ 
                backgroundColor: theme.success,
              }}
            />
            <span style={{ color: theme.textMuted }}>SYSTEM READY</span>
          </div>
          <div style={{ color: theme.textMuted }}>|</div>
          <div style={{ color: theme.textMuted }}>
            crude.space v1.0
          </div>
        </div>

        {/* Center - Current Date and Time */}
        <div className="absolute left-1/2 transform -translate-x-1/2 flex items-center gap-2">
          <span className="font-bold" style={{ color: theme.text }} suppressHydrationWarning>
            {currentTime.toLocaleDateString('en-US', { 
              month: 'short', 
              day: 'numeric'
            }).toUpperCase()} {currentTime.toLocaleTimeString('en-US', { 
              hour12: true, 
              hour: 'numeric', 
              minute: '2-digit'
            }).toUpperCase()} {currentTime.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase()}
          </span>
        </div>

        {/* Right side - Theme Selector and Info */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2" style={{ color: theme.textMuted }}>
            <div className="flex items-center gap-2">
              <button
                onClick={handleLogout}
                className="hover:scale-110 transition-transform cursor-pointer p-1"
                title="Logout"
                style={{ color: theme.textMuted }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = theme.error;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = theme.textMuted;
                }}
              >
                <RiLogoutBoxRLine size={14} />
              </button>
              <span style={{ color: theme.accent }}>
                {currentUser ? currentUser.email : getSnakeLoader()}
              </span>
            </div>
          </div>
          <div style={{ color: theme.textMuted }}>|</div>
          <button
            onClick={() => setIsPaletteOpen(!isPaletteOpen)}
            className="px-3 py-1 font-mono text-xs transition-all duration-200 hover:scale-105 flex items-center gap-2"
            style={{
              backgroundColor: isPaletteOpen ? theme.accent : theme.bg,
              color: isPaletteOpen ? theme.bg : theme.accent,
              border: `1px solid ${theme.accent}`,
            }}
          >
            <span>▓▒░</span>
            <span>{themes[currentTheme].name.toUpperCase()}</span>
            <span>{isPaletteOpen ? '▼' : '▲'}</span>
          </button>
        </div>
      </footer>
    </>
  );
}
'use client';

import AgentTerminalChat from './agent-window/components/AgentTerminalChat';
import DayCalendarView from './calendar-window/components/DayCalendarView';
import NotesTerminalChat from './notes-window/components/NotesTerminalChat';
import ManifestTerminalChat from './manifest-window/components/ManifestTerminalChat';
import Footer from './components/Footer';
import { useThemeStore } from '@/store/themeStore';

export default function Home() {
  const { getTheme } = useThemeStore();
  const theme = getTheme();
  
  return (
    <div 
      className="fixed inset-0 flex flex-col overflow-hidden"
      style={{ 
        backgroundColor: theme.bg,
      }}
    >
      <div className="flex-1 grid grid-cols-2 grid-rows-2 gap-1 p-1 pb-10 min-h-0">
        <div className="relative overflow-hidden flex flex-col" style={{ border: `1px solid ${theme.border}` }}>
          <AgentTerminalChat />
        </div>
        <div className="relative overflow-hidden flex flex-col" style={{ border: `1px solid ${theme.border}` }}>
          <DayCalendarView />
        </div>
        <div className="relative overflow-hidden flex flex-col" style={{ border: `1px solid ${theme.border}` }}>
          <NotesTerminalChat />
        </div>
        <div className="relative overflow-hidden flex flex-col" style={{ border: `1px solid ${theme.border}` }}>
          <ManifestTerminalChat />
        </div>
      </div>
      <Footer />
    </div>
  );
}
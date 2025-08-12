import { useEffect } from 'react';
import { useCalendarStore } from '../store/calendarStore';

export function useCalendarKeyboard() {
  const { 
    navigateDay, 
    navigateEvents, 
    setShowEventDetails, 
    selectedEventId,
    showEventDetails 
  } = useCalendarStore();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't handle keys when details are shown
      if (showEventDetails) {
        if (e.key === 'Tab') {
          e.preventDefault();
          setShowEventDetails(false);
        }
        return;
      }

      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          navigateDay('prev');
          break;
        case 'ArrowRight':
          e.preventDefault();
          navigateDay('next');
          break;
        case 'ArrowUp':
          e.preventDefault();
          navigateEvents('up');
          break;
        case 'ArrowDown':
          e.preventDefault();
          navigateEvents('down');
          break;
        case ' ':
        case 'Enter':
          if (selectedEventId) {
            e.preventDefault();
            setShowEventDetails(true);
          }
          break;
        case 'Escape':
          e.preventDefault();
          setShowEventDetails(false);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigateDay, navigateEvents, setShowEventDetails, selectedEventId, showEventDetails]);
}
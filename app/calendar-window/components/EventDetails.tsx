'use client';

import { CalendarEvent } from '../store/calendarStore';
import { useThemeStore } from '@/store/themeStore';

interface EventDetailsProps {
  event: CalendarEvent;
  onClose: () => void;
}

export default function EventDetails({ event, onClose }: EventDetailsProps) {
  const { getTheme } = useThemeStore();
  const theme = getTheme();
  
  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
    return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`;
  };

  return (
    <div 
      className="absolute inset-0 z-50 flex items-center justify-center"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.8)' }}
    >
      <div 
        className="w-full max-w-2xl mx-4 font-mono"
        style={{
          backgroundColor: theme.bg,
          border: `2px solid ${theme.accent}`,
          fontSize: '12px'
        }}
      >
        <div 
          className="px-4 py-2"
          style={{
            backgroundColor: theme.bgSecondary,
            borderBottom: `1px solid ${theme.border}`,
            color: theme.text,
          }}
        >
          <div className="flex items-center justify-between">
            <span>═══ EVENT DETAILS ═══</span>
            <span style={{ color: theme.textMuted }}>[TAB] to close</span>
          </div>
        </div>

        <div className="p-4 space-y-3">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span style={{ color: theme.accent }}>
                {event.title}
              </span>
              {event.priority && (
                <span 
                  className="px-2 py-1"
                  style={{ 
                    color: event.priority === 'high' ? theme.error :
                           event.priority === 'medium' ? theme.warning :
                           theme.success,
                    border: `1px solid ${
                      event.priority === 'high' ? theme.error :
                      event.priority === 'medium' ? theme.warning :
                      theme.success
                    }`
                  }}
                >
                  [{event.priority.toUpperCase()}]
                </span>
              )}
              {event.status && (
                <span 
                  className="px-2 py-1"
                  style={{ 
                    color: theme.textMuted,
                    border: `1px solid ${theme.border}`
                  }}
                >
                  [{event.status.toUpperCase()}]
                </span>
              )}
            </div>
            
            <div style={{ color: theme.textMuted }}>
              TIME: {formatTime(event.startTime)} - {formatTime(event.endTime)}
            </div>
          </div>

          {event.description && (
            <div>
              <div 
                className="mb-1"
                style={{ color: theme.textSecondary }}
              >
                ▸ DESCRIPTION:
              </div>
              <div className="ml-2" style={{ color: theme.text }}>
                {event.description}
              </div>
            </div>
          )}

          {event.details && (
            <div>
              <div 
                className="mb-1"
                style={{ color: theme.textSecondary }}
              >
                ▸ DETAILS:
              </div>
              <div className="ml-2" style={{ color: theme.text }}>
                {event.details}
              </div>
            </div>
          )}

          {event.tags && event.tags.length > 0 && (
            <div>
              <div 
                className="mb-1"
                style={{ color: theme.textSecondary }}
              >
                ▸ TAGS:
              </div>
              <div className="flex gap-2 flex-wrap ml-2">
                {event.tags.map((tag, i) => (
                  <span 
                    key={i}
                    className="px-2 py-1"
                    style={{ 
                      color: theme.accent,
                      border: `1px solid ${theme.border}`,
                      backgroundColor: theme.bgSecondary
                    }}
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div 
            className="pt-3 mt-3"
            style={{ 
              borderTop: `1px dashed ${theme.border}`,
              color: theme.textMuted
            }}
          >
            <div className="flex justify-between">
              <span>PRIORITY: {event.priority ? event.priority.toUpperCase() : 'NONE'}</span>
              <span>ID: {event.id}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
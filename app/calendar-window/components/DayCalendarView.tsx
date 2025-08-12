'use client';

import { useRef, useEffect } from 'react';
import { useCalendarStore } from '../store/calendarStore';
import { useThemeStore } from '@/store/themeStore';
import { useCalendarKeyboard } from '../logic/useCalendarKeyboard';
import { useEventLayout } from '../logic/useEventLayout';
import EventDetails from './EventDetails';

export default function DayCalendarView() {
  const { 
    currentDate, 
    navigateDay, 
    getEventsForDate, 
    selectedEventId, 
    setSelectedEvent,
    showEventDetails,
    setShowEventDetails 
  } = useCalendarStore();
  const { getTheme } = useThemeStore();
  const theme = getTheme();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  
  // Use keyboard navigation
  useCalendarKeyboard();
  
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { 
      weekday: 'short', 
      month: 'short', 
      day: 'numeric' 
    });
  };
  
  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
    return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`;
  };

  const formatHourLabel = (hour: number) => {
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour}.00 ${period}`;
  };
  
  const formatTimeRange = (startTime: string, endTime: string) => {
    return `${formatTime(startTime)}-${formatTime(endTime)}`;
  };
  
  const hours = Array.from({ length: 24 }, (_, i) => i);
  const todayEvents = getEventsForDate(currentDate);
  const eventsWithLayout = useEventLayout(todayEvents);
  
  const getEventPosition = (startTime: string) => {
    const [hours, minutes] = startTime.split(':').map(Number);
    return (hours * 60 + minutes) * (60 / 60);
  };
  
  const getEventHeight = (startTime: string, endTime: string) => {
    const [startHours, startMinutes] = startTime.split(':').map(Number);
    const [endHours, endMinutes] = endTime.split(':').map(Number);
    const duration = (endHours * 60 + endMinutes) - (startHours * 60 + startMinutes);
    return duration * (60 / 60);
  };

  // Find the selected event for details
  const selectedEvent = todayEvents.find(e => e.id === selectedEventId);
  
  // Auto-scroll to selected event
  useEffect(() => {
    if (selectedEventId && scrollContainerRef.current) {
      const selectedElement = document.getElementById(`event-${selectedEventId}`);
      if (selectedElement) {
        const container = scrollContainerRef.current;
        const containerRect = container.getBoundingClientRect();
        const elementRect = selectedElement.getBoundingClientRect();
        
        // Check if element is outside visible area
        if (elementRect.top < containerRect.top + 100 || elementRect.bottom > containerRect.bottom - 50) {
          selectedElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    }
  }, [selectedEventId]);

  return (
    <div 
      className="flex flex-col font-mono text-sm h-full relative"
      style={{
        backgroundColor: theme.bg,
      }}
    >
      {/* Event Details Modal */}
      {showEventDetails && selectedEvent && (
        <EventDetails 
          event={selectedEvent} 
          onClose={() => setShowEventDetails(false)} 
        />
      )}

      <div 
        className="px-3 py-2 text-xs"
        style={{
          backgroundColor: theme.bgSecondary,
          borderBottom: `1px solid ${theme.border}`,
          color: theme.textMuted,
        }}
      >
        <div className="flex items-center justify-between">
          <span style={{ color: theme.text }}>crude.space // calendar_window</span>
          <div className="flex items-center gap-2">
            <span className="flex items-center" style={{ color: theme.success }}>
              <span 
                className="inline-block w-2 h-2 rounded-full mr-1"
                style={{ 
                  backgroundColor: theme.success,
                }}
              ></span>
              Calendar Active
            </span>
          </div>
        </div>
      </div>

      {/* Fixed header with date and keyboard hints */}
      <div 
        className="px-4 py-3 border-b"
        style={{
          backgroundColor: theme.bg,
          borderBottom: `1px solid ${theme.border}`,
          color: theme.prompt,
        }}
      >
        <div className="flex items-start justify-between">
          <div>[<span style={{ color: theme.accent }}>crude.space</span>@<span style={{ color: theme.textSecondary }}>calendar</span>]─[<span style={{ color: theme.link }}>{formatDate(currentDate)}</span>]</div>
          <div className="text-right" style={{ color: theme.textMuted, fontSize: '11px' }}>
            <div>[←→] navigate days</div>
            <div>[↑↓] select events</div>
            <div>[SPACE] view details</div>
          </div>
        </div>
      </div>
      
      <div 
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto min-h-0 terminal-scrollbar scrollbar-thin scrollbar-thumb-accent scrollbar-track-bg-secondary font-mono p-4"
        style={{
          backgroundColor: theme.bg,
          lineHeight: '1.5'
        }}
      >
        <div className="relative">
          <div className="absolute left-0 top-0 w-16 z-10">
            {hours.map(hour => (
              <div 
                key={hour} 
                className="h-[60px] flex items-start justify-end pr-2 whitespace-nowrap"
                style={{ color: theme.textMuted, fontSize: '11px' }}
              >
                {formatHourLabel(hour)}
              </div>
            ))}
          </div>
          
          <div className="ml-20 relative">
            <div className="relative z-0">
              {hours.map(hour => (
                <div 
                  key={hour} 
                  className="h-[60px]"
                  style={{ 
                    borderTop: hour === 0 ? 'none' : `1px dotted ${theme.border}40`,
                  }}
                />
              ))}
            </div>
            
            <div className="absolute inset-0 z-10">
              {eventsWithLayout.map(event => {
                const top = getEventPosition(event.startTime);
                const height = getEventHeight(event.startTime, event.endTime);
                const isSelected = event.id === selectedEventId;
                const isDimmed = selectedEventId && !isSelected;
                const width = `calc((100% - 8px) / ${event.totalColumns})`;
                const left = `calc(${event.column} * (100% - 8px) / ${event.totalColumns})`;
                
                // Determine display mode based on height
                const minHeight = 20;
                const actualHeight = Math.max(height, minHeight);
                const expandedHeight = isSelected && height < 80 ? Math.max(100, height) : actualHeight;
                
                // Content visibility thresholds
                const showTime = actualHeight >= 35 || isSelected;
                const showStatus = actualHeight >= 45 || isSelected;
                const showDescription = (actualHeight >= 60 || isSelected) && event.description;
                const showDetails = isSelected && event.details;
                
                return (
                  <div
                    id={`event-${event.id}`}
                    key={event.id}
                    className="absolute overflow-hidden cursor-pointer transition-all"
                    style={{
                      top: `${top}px`,
                      height: `${expandedHeight}px`,
                      width: width,
                      left: left,
                      padding: actualHeight < 30 ? '2px 4px' : '4px',
                      borderTop: isSelected ? `2px solid ${theme.accent}` : `1px solid ${theme.border}`,
                      borderRight: isSelected ? `2px solid ${theme.accent}` : `1px solid ${theme.border}`,
                      borderBottom: isSelected ? `2px solid ${theme.accent}` : `1px solid ${theme.border}`,
                      borderLeft: isSelected ? `3px solid ${event.color || theme.accent}` : `2px solid ${event.color || theme.accent}`,
                      backgroundColor: isSelected ? theme.bgSecondary : theme.bg,
                      boxShadow: isSelected ? `0 0 8px ${theme.accent}40` : 'none',
                      zIndex: isSelected ? 20 : event.totalColumns > 1 ? 5 : 1,
                      opacity: isDimmed ? 0.5 : 1,
                      transition: 'opacity 0.2s ease-in-out'
                    }}
                    onClick={() => setSelectedEvent(event.id)}
                    onMouseEnter={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.backgroundColor = theme.bgSecondary;
                        e.currentTarget.style.zIndex = '10';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.backgroundColor = theme.bg;
                        e.currentTarget.style.zIndex = event.totalColumns > 1 ? '5' : '1';
                      }
                    }}
                  >
                    <div className="h-full flex flex-col">
                      {/* Title and Priority - Always visible */}
                      <div className="flex items-center gap-1" style={{ minHeight: '14px' }}>
                        <span 
                          className="truncate flex-1" 
                          style={{ 
                            color: isSelected ? theme.accent : theme.text,
                            fontSize: '13px',
                            fontWeight: isSelected ? 'bold' : 'normal'
                          }}
                        >
                          {event.title}
                        </span>
                        {event.priority && actualHeight >= 20 && (
                          <span 
                            className="flex-shrink-0"
                            style={{ 
                              color: event.priority === 'high' ? theme.error :
                                     event.priority === 'medium' ? theme.warning :
                                     theme.success,
                              fontSize: '11px'
                            }}
                          >
                            [{event.priority[0]}]
                          </span>
                        )}
                      </div>
                      
                      {/* Time - Show if space or selected */}
                      {showTime && (
                        <div style={{ color: theme.textMuted, fontSize: '11px', marginTop: '1px' }}>
                          {formatTimeRange(event.startTime, event.endTime)}
                          {showStatus && event.status && ` [${event.status}]`}
                        </div>
                      )}
                      
                      {/* Description - Show if space or selected */}
                      {showDescription && (
                        <div 
                          className={isSelected ? "" : "truncate"}
                          style={{ 
                            color: theme.textSecondary, 
                            fontSize: '11px',
                            marginTop: '2px',
                            whiteSpace: isSelected ? 'normal' : 'nowrap',
                            wordBreak: isSelected ? 'break-word' : 'normal'
                          }}
                        >
                          {event.description}
                        </div>
                      )}
                      
                      {/* Details - Show only when selected */}
                      {showDetails && (
                        <div 
                          style={{ 
                            color: theme.textMuted, 
                            fontSize: '10px',
                            marginTop: '4px',
                            paddingTop: '4px',
                            borderTop: `1px dashed ${theme.border}`,
                            whiteSpace: 'normal',
                            wordBreak: 'break-word'
                          }}
                        >
                          {event.details}
                        </div>
                      )}
                      
                      {/* Tags - Show when selected and has tags */}
                      {isSelected && event.tags && event.tags.length > 0 && (
                        <div 
                          style={{ 
                            marginTop: '4px',
                            fontSize: '10px'
                          }}
                        >
                          {event.tags.map((tag, i) => (
                            <span 
                              key={i}
                              style={{ 
                                color: theme.accent,
                                marginRight: '4px'
                              }}
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                      
                      {/* Show hint for more info if content is hidden */}
                      {!isSelected && actualHeight < 40 && (event.description || event.details) && (
                        <div 
                          style={{ 
                            color: theme.textMuted, 
                            fontSize: '10px',
                            marginTop: 'auto',
                            opacity: 0.7
                          }}
                        >
                          ...
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
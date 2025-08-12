import { CalendarEvent } from '../store/calendarStore';

interface EventWithLayout extends CalendarEvent {
  column: number;
  totalColumns: number;
}

export function useEventLayout(events: CalendarEvent[]): EventWithLayout[] {
  if (!events || events.length === 0) return [];

  // Sort events by start time and duration
  const sortedEvents = [...events].sort((a, b) => {
    const aStart = timeToMinutes(a.startTime);
    const bStart = timeToMinutes(b.startTime);
    if (aStart !== bStart) return aStart - bStart;
    // If start times are equal, longer events come first
    const aDuration = timeToMinutes(a.endTime) - aStart;
    const bDuration = timeToMinutes(b.endTime) - bStart;
    return bDuration - aDuration;
  });

  // Build groups of overlapping events
  const groups: CalendarEvent[][] = [];
  
  for (const event of sortedEvents) {
    const eventStart = timeToMinutes(event.startTime);
    const eventEnd = timeToMinutes(event.endTime);
    
    // Find a group this event overlaps with
    let added = false;
    for (const group of groups) {
      // Check if event overlaps with any event in this group
      const overlaps = group.some(e => {
        const eStart = timeToMinutes(e.startTime);
        const eEnd = timeToMinutes(e.endTime);
        return (eventStart < eEnd && eventEnd > eStart);
      });
      
      if (overlaps) {
        group.push(event);
        added = true;
        break;
      }
    }
    
    // If no overlap found, create new group
    if (!added) {
      groups.push([event]);
    }
  }

  // Merge groups that should be together
  const mergedGroups: CalendarEvent[][] = [];
  for (const group of groups) {
    let merged = false;
    for (const existingGroup of mergedGroups) {
      // Check if any event in group overlaps with any in existingGroup
      const shouldMerge = group.some(e1 => {
        const e1Start = timeToMinutes(e1.startTime);
        const e1End = timeToMinutes(e1.endTime);
        return existingGroup.some(e2 => {
          const e2Start = timeToMinutes(e2.startTime);
          const e2End = timeToMinutes(e2.endTime);
          return (e1Start < e2End && e1End > e2Start);
        });
      });
      
      if (shouldMerge) {
        existingGroup.push(...group);
        merged = true;
        break;
      }
    }
    
    if (!merged) {
      mergedGroups.push([...group]);
    }
  }

  // Assign columns within each group
  const eventsWithLayout: EventWithLayout[] = [];
  
  for (const group of mergedGroups) {
    // Sort group by start time
    group.sort((a, b) => {
      const aStart = timeToMinutes(a.startTime);
      const bStart = timeToMinutes(b.startTime);
      return aStart - bStart;
    });
    
    const columns: CalendarEvent[][] = [];
    
    for (const event of group) {
      const eventStart = timeToMinutes(event.startTime);
      
      // Find first available column
      let columnIndex = 0;
      for (let i = 0; i < columns.length; i++) {
        const lastInColumn = columns[i][columns[i].length - 1];
        const lastEnd = timeToMinutes(lastInColumn.endTime);
        
        if (lastEnd <= eventStart) {
          columnIndex = i;
          break;
        } else if (i === columns.length - 1) {
          // Need new column
          columnIndex = columns.length;
        }
      }
      
      if (!columns[columnIndex]) {
        columns[columnIndex] = [];
      }
      columns[columnIndex].push(event);
      
      eventsWithLayout.push({
        ...event,
        column: columnIndex,
        totalColumns: columns.length
      });
    }
    
    // Update total columns for all events in group
    eventsWithLayout.forEach(e => {
      if (group.includes(events.find(orig => orig.id === e.id)!)) {
        e.totalColumns = columns.length;
      }
    });
  }

  return eventsWithLayout;
}

function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}
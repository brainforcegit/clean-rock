# Calendar Window

## Overview
The Calendar Window is a terminal-style calendar interface that displays events and work tickets in a day view format with full keyboard navigation and event management.

## Components

### DayCalendarView
Main calendar component that displays:
- Current date header with navigation controls
- 24-hour time grid
- Events and work tickets positioned by time
- Smart overlapping event layout
- Selected event highlighting
- Keyboard navigation instructions

### EventDetails
Modal component for displaying full event information:
- Event title, time, and type
- Description and detailed notes
- Priority and status badges
- Assignee information
- Tags

## Logic Hooks

### useCalendarKeyboard
Handles keyboard navigation:
- `←/→`: Navigate between days
- `↑/↓`: Select events within current day
- `SPACE`: Open event details
- `TAB`: Close event details
- `ESC`: Close modals

### useEventLayout
Calculates optimal layout for overlapping events:
- Assigns columns to prevent visual overlap
- Calculates width based on concurrent events
- Maintains visual hierarchy

## Data Flow

### calendarStore
Zustand store managing:
- `currentDate`: Currently selected date
- `selectedEventId`: Currently selected event
- `showEventDetails`: Details modal visibility
- `events`: Map of date-keyed event arrays
- `navigateDay()`: Navigate to previous/next day
- `navigateEvents()`: Navigate through events with keyboard
- `getEventsForDate()`: Get events for specific date
- `setSelectedEvent()`: Select an event
- `setShowEventDetails()`: Toggle details modal

## Features
- **Keyboard Navigation**: Full keyboard control for navigation and interaction
- **Smart Event Layout**: Overlapping events displayed in columns
- **Event Selection**: Visual highlighting of selected events
- **Event Details**: Detailed view with all event information
- **Stateful Events**: Different events for each date
- **Priority Indicators**: H/M/L badges for work tickets
- **Terminal UI**: Consistent terminal-style interface

## Event Types
- **Events**: Regular calendar events (meetings, appointments)
- **Work Tickets**: Development tasks with:
  - Priority levels (high, medium, low)
  - Status tracking (pending, in-progress, completed)
  - Assignee information
  - Tags for categorization

## Keyboard Shortcuts
- `←` / `→`: Navigate to previous/next day
- `↑` / `↓`: Select previous/next event
- `SPACE` / `ENTER`: Open event details
- `TAB`: Close event details
- `ESC`: Close any open modal
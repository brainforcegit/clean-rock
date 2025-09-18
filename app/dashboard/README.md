# Dashboard Feature Documentation

## Overview
The dashboard is the main interface for trackings.ai, providing comprehensive AI search ranking tracking capabilities for SEO agencies managing multiple client brands.

## Architecture

### Layout Structure
```
dashboard/
├── layout.tsx          # Main dashboard layout with sidebar
├── page.tsx           # Dashboard overview page
├── components/
│   └── Sidebar.tsx    # Navigation sidebar component
├── projects/          # Project management feature
├── billing/           # Billing and subscription management
├── share/             # Public project sharing feature
└── README.md         # This documentation
```

## Features Implemented

### 🎯 Core Dashboard (January 2025)
- **Project Listing**: Displays a grid of all user projects with key details (logo, name, website, keywords count, creation date).
- **Search Functionality**: Allows filtering projects by name or website.
- **Empty States**: Provides clear guidance when no projects are found or no search query is active.
- **Discount Banner**: Displays promotional messages at the top of the page.

### 🗂️ Sidebar Navigation
- **Logo and Branding**: trackings.ai logo with clean typography
- **Expandable Sections**: 
  - Projects (with "All Projects" and "Add Project" sub-items)
  - Billing
  - Share
- **User Profile Section**: Shows user avatar, name, and plan type
- **Settings & Help**: Quick access to account settings and support

### 🤖 Reddit Automations (February 2025)
- **Landing**: Keyword intake flow that spins up reddit automations from a modal-driven wizard.
- **Detail Route**: `/dashboard/reddit-automations/[id]` renders a two-pane experience with conversation tabs and match details.
- **Sync now**: Manual trigger wired to the same pipeline as the 10-minute cron.
- **Documentation**: `dashboard/reddit-automations/README.md` covers schema, cron cadence, and Discord integration.

### 🎨 Design System
- **Color Coding**: Semantic color system for rankings and status indicators
- **Typography**: Light font weights throughout for modern, clean appearance
- **Spacing**: Consistent padding and margins using Tailwind CSS
- **Responsive**: Mobile-first design with breakpoint considerations

## Data Flow

### State Management
- **Client State**: Zustand stores for non-Convex features
- **Server State**: Direct Convex hooks for real-time data
- **Component State**: React useState for UI interactions

### Key Interfaces
(Note: These interfaces are conceptual for dashboard overview stats and not directly implemented in `app/dashboard/page.tsx` in its current iteration.)
```typescript
interface DashboardStats {
  totalBrands: number;
  totalKeywords: number; 
  totalScans: number;
  avgRanking: number;
}

interface RecentActivity {
  scans: RecentScan[];
  keywords: TopKeyword[];
}
```

## Components

### Sidebar Component
- **Location**: `components/Sidebar.tsx`
- **Props**: None (uses Next.js router for navigation state)
- **Features**: 
  - Expandable navigation sections
  - Active state indication
  - User profile display
  - Responsive collapse on mobile

### Dashboard Page
- **Location**: `page.tsx`
- **Data Sources**: Convex (`api.projects.getUserProjects`)
- **Sections**:
  - Project cards grid (displays user's projects)
  - Search bar
  - Discount banner

## Navigation Flow
1. **Dashboard Home** → Overview of projects
2. **Projects Section** → Project management and detailed analytics
3. **Billing Section** → Subscription and usage tracking
4. **Share Section** → Public project sharing
5. **Settings** → Account and billing management
6. **Profile** → User details and plan information

## Future Enhancements
- **Real-time Updates**: WebSocket integration for live scan progress
- **Advanced Filtering**: Multi-parameter filtering across all sections
- **Customizable Dashboard**: User-configurable widgets and layouts
- **Dark Mode**: Theme switching capability
- **Keyboard Shortcuts**: Power user navigation improvements

## Integration Points
- **Authentication**: User session management via Convex
- **DataForSEO API**: Backend integration for AI search ranking data
- **Billing System**: Subscription and usage tracking
- **Notification System**: Real-time alerts and updates

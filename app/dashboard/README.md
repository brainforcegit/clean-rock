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
├── brands/            # Brand management feature
├── keywords/          # Keyword tracking feature
├── scans/            # Scan management feature
└── README.md         # This documentation
```

## Features Implemented

### 🎯 Core Dashboard (January 2025)
- **Stats Overview**: Total brands (12), keywords (347), scans (89), and average ranking
- **Recent Activity**: Live feed of recent scans and top performing keywords
- **Quick Actions**: Direct access to run new scans and manage brands

### 🗂️ Sidebar Navigation
- **Logo and Branding**: trackings.ai logo with clean typography
- **Expandable Sections**: 
  - Brands (with "All Brands" and "Add Brand" sub-items)
  - Keywords (with "All Keywords" and "Upload CSV" sub-items)  
  - Scans (with "All Scans" and "Schedule Scan" sub-items)
- **User Profile Section**: Shows user avatar, name, and plan type
- **Settings & Help**: Quick access to account settings and support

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
- **Data Sources**: Mock data (will integrate with Convex)
- **Sections**:
  - Stats cards grid
  - Recent scans table
  - Top keywords list

## Navigation Flow
1. **Dashboard Home** → Overview stats and recent activity
2. **Brands Section** → Brand management and detailed analytics
3. **Keywords Section** → Keyword tracking and CSV management
4. **Scans Section** → Scan history and scheduling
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
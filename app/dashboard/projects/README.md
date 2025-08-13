# Brands Feature Documentation

## Overview
The Brands feature enables SEO agencies to manage and track AI search rankings for their client brands across multiple AI-powered search engines.

## Architecture

### File Structure
```
brands/
├── page.tsx              # Brand listing grid
├── new/
│   └── page.tsx         # Brand creation form
├── [id]/
│   ├── page.tsx         # Brand detail page with tabbed interface
│   └── components/      # Modular UI components for brand detail
│       ├── types.ts                    # Shared TypeScript interfaces
│       ├── ProjectHeader.tsx           # Brand info, logo, and action buttons
│       ├── StatsOverview.tsx          # Key metrics cards
│       ├── RankingPerformanceChart.tsx # Main rankings chart
│       ├── KeywordsSection.tsx        # Keywords management with editing and CSV upload
│       ├── AnalyticsSection.tsx       # Distribution and growth charts
│       ├── ScansHistorySection.tsx    # Scan management with filtering
│       ├── ScanCard.tsx              # Standardized reusable scan card component
│       ├── KeywordDrawer.tsx         # Global keyword competitor drawer component
│       └── KeywordsTable.tsx         # Unified keywords table component
└── README.md            # This documentation
```

## File Structure Update
```
app/
├── store/
│   └── keywordDrawerStore.ts         # Global Zustand store for keyword drawer state
└── dashboard/projects/[id]/
    ├── page.tsx                      # Main page with KeywordDrawer included
    ├── scans/[scanId]/
    │   └── page.tsx                  # Scan detail page with KeywordDrawer
    └── components/
        ├── KeywordDrawer.tsx         # Global standardized drawer component
        ├── KeywordsSection.tsx       # Updated to use global state
        └── ScanCard.tsx              # Updated with clickable keywords
```

## Features Implemented

### 🏢 Brand Management (January 2025)

#### Brand Listing (`page.tsx`)
- **Grid Layout**: Responsive cards showing brand information
- **Search Functionality**: Real-time search across brand names and websites
- **Brand Cards**: Display logo, name, website, keyword count, average ranking, and status
- **Visual Indicators**: Color-coded status badges and ranking trends
- **Quick Actions**: Direct links to brand details and scan scheduling

#### Brand Creation (`new/page.tsx`)
- **Enhanced UX**: 2/3 form + 1/3 tips panel layout to reduce whitespace
- **Auto-fetch**: Website logo and information fetching (planned)
- **Keyword Management**: Add keywords during brand creation
- **Real-time Preview**: Live preview of brand card as user types
- **Helpful Tips**: Step-by-step guidance for brand setup

#### Brand Detail Page (`[id]/page.tsx`)
- **Tabbed Interface**: Three-tab layout with Overview, Keywords, and Scans tabs
- **Modular Architecture**: Broken down into focused components for maintainability
- **Component Orchestration**: Main page acts as state container and component coordinator
- **Overview Tab**: Default view showing all key metrics, charts, and summarized data
- **Keywords Tab**: Dedicated tab for keyword management with editing and CSV upload capabilities
- **Scans Tab**: Full scan management with advanced filtering options
- **Enhanced Tables**: Sticky headers, alternating row colors, separate columns per search engine
- **Visual Ranking System**: Color-coded badges with semantic meanings:
  - 🥇 **Position 1**: Yellow (Excellent)
  - 🥈 **Positions 2-3**: Green (Very Good) 
  - 🥉 **Positions 4-5**: Blue (Good)
  - 📊 **Positions 6-10**: Orange (Needs Improvement)
  - 📉 **Positions 11+**: Red (Poor)

### 📑 Tabbed Interface Implementation (January 2025)

#### Tab Structure
The brand detail page now uses a three-tab layout for better organization:

1. **Overview Tab** (Default)
   - All key metrics and charts in a single view
   - Summarized keywords table (top 10 keywords)
   - Recent scans preview (top 3 scans)
   - Performance charts and analytics overview

2. **Keywords Tab**
   - Full keywords table with all keywords
   - Manual keyword editing via comma-separated input
   - CSV file upload functionality
   - Advanced keyword filtering and management

3. **Scans Tab**
   - Complete scan history with full details
   - Advanced filtering by type (recurring/one-time), status, and time
   - Standardized scan result cards with ranking previews
   - Full scan management capabilities

### 🎨 Standardized Scan Card Component (January 2025)

#### ScanCard.tsx Features
- **Reusable Component**: Extracted scan card logic into a standardized component
- **Status Indicators**: Color-coded badges for scan status (completed, running, failed, etc.)
- **Type Indicators**: Visual distinction between recurring and one-time scans
- **Action Buttons**: Context-sensitive action buttons (pause for running scans, retry for completed/failed)
- **Progress Tracking**: Progress bars for running scans with percentage completion
- **Ranking Preview**: Embedded table showing top 3 keywords with ranking badges
- **Gradient Effect**: Visual polish with gradient blur overlay for card depth
- **Click Navigation**: Cards navigate to detailed scan results page
- **Action Handling**: Callback props for handling pause/retry actions
- **Clickable Keywords**: Keywords in scan cards now open the global keyword drawer

### 🌐 Global Keyword Drawer System (January 2025)

#### Global State Management
- **Zustand Store**: Centralized state management for keyword drawer using `keywordDrawerStore.ts`
- **Global Availability**: Single drawer instance available across all pages and components
- **Consistent Experience**: Unified keyword competitor viewing experience

#### KeywordDrawer.tsx Features
- **Standardized Component**: Extracted from individual page implementations
- **Global State Integration**: Uses Zustand store for open/close state and selected keyword
- **Competitor Data**: Displays ranking data for companies competing for the same keyword
- **Responsive Design**: Full-width drawer with proper mobile support
- **Color-coded Rankings**: Consistent ranking badge styling across all search engines

#### Implementation Coverage
- **Keywords Tab**: Main keyword table with clickable keyword names
- **Scan Cards**: Keywords in scan result previews are clickable
- **Scan Detail Pages**: Individual scan result keywords open the global drawer
- **Cross-page Consistency**: Same drawer experience regardless of entry point

### 📊 Unified Keywords Table System (January 2025)

#### KeywordsTable.tsx Component
- **Flexible Data Support**: Handles both standard `Keyword` objects and scan `ScanResult` data structures
- **Configurable Columns**: Optional average ranking column, change indicators, and position changes
- **Dual Mode Operation**: 
  - **Keywords Mode**: Shows average rankings, position changes, and trend indicators
  - **Scan Results Mode**: Shows individual rankings with previous position comparisons
- **Global Integration**: Uses global keyword drawer store for competitor viewing
- **Responsive Design**: Sticky keyword column with horizontal scrolling for search engine data

#### Implementation Coverage
- **Keywords Tab**: Main keyword management interface
- **Overview Tab**: Summary keyword display with row limits
- **Scan Detail Pages**: Detailed scan results with position change tracking
- **Consistent Styling**: Unified ranking badges and color coding across all usage

### 🧩 Component Architecture (January 2025)

#### Component Breakdown
Each section of the brand detail page has been extracted into focused, reusable components:

1. **BrandHeader.tsx**: Brand information display and primary actions
   - Brand logo, name, and website link
   - Back navigation button
   - Schedule scan and run scan action buttons

2. **NavigationTabs.tsx**: Page navigation and metadata
   - Smooth-scroll navigation to page sections
   - Brand creation date and last scan timestamp

3. **StatsOverview.tsx**: Key performance metrics
   - Keywords count, average ranking, last scan, status
   - Color-coded status indicators and trend arrows

4. **RankingPerformanceChart.tsx**: Main analytics visualization
   - Bar chart showing rankings across AI search engines over time
   - Time period filtering (7d, 30d, 90d, 1y)
   - Custom legend with search engine colors

5. **KeywordsSection.tsx**: Keyword management and rankings
   - Comprehensive keywords table with search engine columns
   - Top performing keywords highlight section
   - Filter and add keywords actions

6. **AnalyticsSection.tsx**: Advanced analytics charts
   - Ranking distribution chart
   - Keywords growth over time
   - Responsive two-column layout

7. **ScansHistorySection.tsx**: Scan history and management
   - Scan history table with status, type, and performance data
   - Time filtering and scan detail navigation

#### Benefits of Component Architecture
- **Maintainability**: Each component has single responsibility
- **Reusability**: Components can be reused in other brand-related pages
- **Type Safety**: Shared types file ensures consistency across components
- **Performance**: Smaller components enable better React optimization
- **Testability**: Individual components can be unit tested in isolation

### 📊 Data Structure

#### Brand Interface
```typescript
interface Brand {
  id: string;
  name: string;
  website: string;
  logo?: string;
  description: string;
  keywordsCount: number;
  avgRanking: number;
  lastScan: string;
  rankingChange: number;
  status: "active" | "paused" | "scanning";
  createdAt: string;
}
```

#### Keyword Ranking Interface
```typescript
interface Keyword {
  id: string;
  keyword: string;
  currentRanking: number;
  previousRanking?: number;
  positionChange: number;
  searchEngines: {
    chatgpt: number;
    perplexity: number;
    claude: number;
    gemini: number;
  };
  lastUpdated: string;
}
```

## Visual Design Improvements

### Enhanced Tables
- **Sticky Left Column**: Brand keyword column stays visible during horizontal scroll
- **Search Engine Columns**: Separate column for each AI search engine
- **Row Striping**: Alternating background colors for better readability
- **Centered Data**: Rankings centered in cells for cleaner appearance

### Color Coding System
- **Beyond Red/Green**: Sophisticated color palette for different ranking ranges
- **Status Indicators**: Clear visual status for active, paused, and scanning states
- **Trend Arrows**: Up/down arrows with numerical position changes

### Responsive Design
- **Grid Layouts**: Responsive brand grid adapting to screen size
- **Mobile Optimization**: Touch-friendly interactions and readable text
- **Flexible Columns**: Table columns adapt to content and screen width

## Data Flow

### Brand Listing
1. **Load Brands**: Fetch all brands from Convex database
2. **Search Filter**: Real-time filtering based on user input
3. **Status Updates**: Live updates of scan status and rankings

### Brand Detail
1. **Load Brand Data**: Main page fetches brand details, keywords, and scan history
2. **Component Props**: Data is passed down to individual components via props
3. **State Management**: Time filter state is managed at page level and shared across components
4. **Section Navigation**: Smooth scrolling between page sections via ref forwarding
5. **Real-time Updates**: Live scan progress and ranking changes propagate through prop updates

### Brand Creation
1. **Form Validation**: Real-time validation of required fields
2. **Website Analysis**: Auto-fetch brand information from website
3. **Keyword Addition**: Dynamic keyword list management
4. **Brand Creation**: Submit to Convex with proper error handling

## Navigation Flow
```
/dashboard/brands → Brand grid listing
├── /new → Brand creation form
└── /[id] → Brand detail page
    ├── Keywords & Rankings section
    ├── Scans History section  
    └── Analytics section
```

## Integration Points

### DataForSEO API Integration
- **Ranking Data**: Fetch AI search rankings for brand keywords
- **Competitor Analysis**: Compare brand performance against competitors
- **Historical Tracking**: Store and analyze ranking changes over time

### Future Enhancements
- **Competitor Tracking**: Add competitor brands for comparison
- **Automated Reporting**: Generate PDF reports for clients
- **White-label Options**: Custom branding for agency use
- **Advanced Analytics**: Deeper insights into ranking patterns
- **Bulk Operations**: Mass keyword upload and brand management

## Performance Considerations
- **Lazy Loading**: Brand grid pagination for large datasets
- **Optimistic Updates**: Immediate UI updates with background sync
- **Caching Strategy**: Efficient data caching for frequently accessed brands
- **Search Optimization**: Debounced search input for better performance
# Projects Feature Documentation

## Overview
The Projects feature is the core of trackings.ai, allowing SEO agencies to manage and track their clients' websites (projects) across AI search engines. Each project represents a website that the agency wants to monitor for AI search rankings.

## Terminology
- **Project**: A website that the SEO agency wants to track rankings for (e.g., their client's website)
- **Keywords**: Search terms to monitor for each project
- **Scans**: Automated or manual checks to see how the project ranks for its keywords

## Current Implementation (January 2025)

### Features Implemented
- ✅ **Project Creation with Auto-fetch**: Automatically fetches website metadata (name, logo, description)
- ✅ **Project Listing**: Grid view of all projects with key metrics
- ✅ **Convex Integration**: Real-time data synchronization
- ✅ **Advanced Keyword Management**: Full CRUD operations with CSV import/export
- ✅ **Live Project Details**: Real-time project header with live data from Convex
- ✅ **User Isolation**: Each user sees only their projects
- ✅ **Enhanced UI**: Improved keyword editing modal with CSV upload support
- ✅ **Project Settings**: Edit project details (name, website, description) via Settings button
- ✅ **Unified Scan Creation**: Single "Run Scan Now" CTA opens scan creation modal
- ✅ **Live Scan Filters**: Real-time filtering by type, status, and granular time ranges
- ✅ **Performance Optimized**: Eliminated UI flickers with React.memo and batched updates

### Recent UX & Performance Improvements (January 2025)

#### Enhanced Project Management
- **Settings Modal**: Added project editing functionality accessible via Settings button in project header
- **Streamlined CTAs**: Removed redundant "Schedule Scan" and "New Scan" buttons, unified under "Run Scan Now"
- **Consistent UI**: All scan creation flows now use the same modal component

#### Advanced Filtering System
- **Live Filters**: All filter changes apply immediately without page refresh
- **Granular Time Options**: 30 minutes, 1 hour, 24 hours, 7 days, 30 days, 90 days, 1 year
- **Filter Feedback**: Shows "X scans found with current filters" with real-time count updates
- **Complete Status Coverage**: All scan statuses including pending, running, completed, failed, scheduled, paused

#### Performance Optimizations
- **React.memo**: Wrapped ScanCard and other components to prevent unnecessary re-renders
- **useMemo Hooks**: Memoized computed values in hooks to reduce flicker during real-time updates
- **Batched Updates**: Scan progress updates now batch every 10% instead of every keyword completion
- **Atomic Operations**: All CRUD operations use atomic patterns to prevent race conditions

### Architecture

#### Data Model (Convex Schema)
```typescript
projects: {
  userId: Id<"users">        // Owner of this project
  name: string               // Project/company name
  website?: string           // Company website URL
  logo?: string              // Logo image URL
  description: string        // Business description for LLM context
  keywords: string[]         // Keywords to monitor
  createdAt: number         // Creation timestamp
  updatedAt: number         // Last modification timestamp
}
```

#### File Structure
```
projects/
├── page.tsx              # Projects listing page
├── new/
│   └── page.tsx         # Create new project with auto-fetch
├── [id]/
│   ├── page.tsx         # Individual project details (single-page layout)
│   ├── components/
│   │   ├── ProjectsPreview.tsx               # Component displayed when no projects exist and no search query is active
│   │   ├── KeywordsSection.tsx               # Keywords management section (formerly KeywordTab)
│   │   ├── KeywordCompetitorAnalysisDrawer.tsx # Competitor analysis (formerly KeywordDrawer)
│   │   ├── KeywordsTable.tsx                 # Reusable keywords table component
│   │   ├── ProjectHeader.tsx                 # Live project header with Convex data
│   │   ├── CompactScansList.tsx              # Displays recent scans
│   │   └── ScansPreview.tsx                  # Component displayed when no scans exist
│   └── logic/
│       └── useProjectKeywords.ts             # Custom hook for keyword management
└── README.md            # This documentation
```

#### Component Naming Improvements (January 2025)
- **`KeywordTab.tsx`** (formerly `KeywordsSection.tsx`): More accurate name for the tab content
- **`KeywordCompetitorAnalysisDrawer.tsx`** (formerly `KeywordDrawer.tsx`): Clearer about its purpose
- **Better Descriptive Names**: All component names now clearly indicate their functionality

## Key Features

### 1. Automatic Website Metadata Fetching
When creating a project, users simply enter a website URL and the system automatically:
- Fetches the website's title/name
- Extracts the meta description
- Retrieves the favicon or Open Graph image for the logo
- Pre-fills the project form with this information

**Implementation Details:**
- API endpoint: `/api/fetch-website-metadata`
- Debounced fetching (1 second after user stops typing)
- Fallback to manual entry if fetch fails
- Refetch button for manual retry

### 2. Project Management Flow
```
Enter Website URL → Auto-fetch Metadata → Customize Details → Add Keywords → Create Project
```

### 3. Real-time Updates
- Uses Convex for real-time data synchronization
- Projects update across all open tabs/windows instantly
- No manual refresh needed

### 4. Discount Banner
- **Purpose**: Displays promotional messages or discount offers at the top of the projects page.
- **Visibility**: Currently always shown on the main projects listing page (`/dashboard/projects`), but not on the new project creation page (`/dashboard/projects/new`). Can be conditionally rendered based on business logic.
- **Implementation**: Uses the `DiscountBanner` component.

## User Interface

### Projects Listing Page (`/dashboard/projects`)
- **Grid Layout**: 3 columns on desktop, responsive on mobile
- **Project Cards**: Show logo, name, website, keywords count, creation date. Includes a "Test Mode" badge for projects in test mode.
- **Search**: Filter projects by name or website
- **Empty State**:
  - **No Search Query**: Displays `ProjectsPreview` component with a welcoming message and CTA to add the first project.
  - **With Search Query**: Shows "No projects found" message with an option to adjust search terms or add a new project.

### Create Project Page (`/dashboard/projects/new`)
- **Smart Form**: Auto-fills from website metadata
- **Localization**: Users can select a target country and city for the project, influencing future scan results.
- **Live Preview**: Shows how the project will appear
- **Keyword Management**: Enter comma-separated keywords in a single input; keywords are parsed, de-duplicated, and shown as badges below for quick removal
- **Test Mode Integration**: Allows creating a project in "test mode" which pre-fills with sample data (e.g., Ahrefs.com) and enables testing without consuming credits. A dedicated demo modal guides the user through this process. The `seedTestModeProjectData` Convex action is responsible for populating these test projects with comprehensive historical ranking data.
- **Help Panel**: Quick tips and next steps guidance

### Project Detail Page (`/dashboard/projects/[id]`)
- **Live Project Header**: Real-time project name, logo, website, and description from Convex
- **Inlined Stats**: Key metrics (Keywords, Total Scans, Last Scan) are displayed directly within the page for quick overview.
- **Keywords Section**: Advanced keyword management with full CRUD operations, displayed prominently at the top.
- **Scans List**: Displays recent scans, with a dedicated component (`ScansPreview`) for creating new scans when no scans are present.
- **Settings**: Edit project details

#### Enhanced Keywords Tab Features
- **Live Data Integration**: Keywords connected to real Convex data
- **Advanced Edit Modal**: Large, intuitive interface for keyword management
- **CSV Import/Export**: 
  - Upload CSV files to add keywords in bulk
  - Download demo CSV to see expected format
  - Support for both newline and comma-separated formats
- **Real-time Preview**: See keyword count and review before saving
- **Smart Parsing**: Automatic duplicate removal and validation
- **Empty States**: Helpful guidance when no keywords exist
- **One-line Format**: Each keyword on its own line for clarity

#### Comprehensive Scan Management
- **AI Engine Coverage**: Monitor rankings across ChatGPT, Claude, Gemini, and Perplexity
- **One-time Scans**: Ad-hoc ranking analysis for competitive research
- **Recurring Scans**: Automated daily/weekly/monthly monitoring
- **Real-time Progress**: Live scan progress tracking with detailed status updates
- **Historical Data**: Track ranking changes over time with trend analysis
- **Company Detection**: LLM-enhanced company matching with 95%+ accuracy
- **Error Resilience**: Individual engine failures don't stop entire scans
- **Automated Scheduling**: Hourly cron jobs for recurring scan execution

## API Integration

### Convex Functions (`convex/projects.ts`)
- `getUserProjects`: Get all projects for authenticated user
- `getProject`: Get single project by ID with ownership check
- `createProject`: Create new project with validation
- `updateProject`: Update project details
- `deleteProject`: Delete project and all associated data
- `getProjectKeywords`: Get keywords with latest ranking data
- `addKeywordsToProject`: Add new keywords to existing project
- `removeKeywordsFromProject`: Remove specific keywords
- `updateProjectKeywords`: Replace all keywords for a project
- `getKeywordHistory`: Get historical ranking data for trend analysis (located in `convex/projects.ts`)
- `getProjectRankingDistribution`: Get the distribution of project rankings (e.g., how many keywords rank 1, 2-3, etc.)
- `getProjectStats`: Get various statistics for a project (total keywords, scan runs, costs, etc.)

### Scan Management Functions (`convex/projectScans.ts`, `convex/projectScanRuns.ts`)
- `createProjectScan`: Create one-time or recurring scan configurations
- `triggerScanRun`: Manually trigger scan execution
- `getScanRuns`: Get all scan runs for a project with pagination
- `getScanRun`: Get detailed scan run results
- `getDueRecurringScans`: Internal function for cron job execution
- `processRecurringScansAction`: Automated cron job for recurring scans
- `testCompanyDetection`: Utility for testing company detection accuracy

### Website Metadata API (`/api/fetch-website-metadata`)
Fetches website information using server-side rendering to avoid CORS issues:
```typescript
POST /api/fetch-website-metadata
Body: { url: "example.com" }
Response: {
  name: "Example Company",
  description: "Company description...",
  logo: "https://example.com/logo.png",
  website: "https://example.com"
}
```

## Technical Implementation

### State Management
- **Server State**: Convex handles all project data
- **UI State**: React useState for form inputs and loading states
- **No Zustand**: Following architecture guidelines, project data comes directly from Convex

### Error Handling
- Graceful fallback if metadata fetch fails
- Toast notifications for user feedback
- Form validation before submission
- Network error recovery

### Performance Optimizations
- Debounced metadata fetching
- Image lazy loading for project logos
- Optimistic UI updates
- Efficient Convex queries with indexes

## Usage Examples

### Creating a Project
1. Navigate to `/dashboard/projects/new`
2. Enter website URL (e.g., "techcorp.com")
3. System auto-fetches logo, name, and description
4. Customize the auto-filled information if needed
5. Add initial keywords to track
6. Click "Create Project"

### Managing Projects
1. View all projects at `/dashboard/projects`
2. Search/filter projects using the search bar
3. Click on a project card to view details
4. Edit or delete projects from detail page

## Security Considerations
- **Ownership Verification**: All Convex functions verify user ownership
- **URL Validation**: Website URLs are validated and sanitized
- **CORS Protection**: Metadata fetching happens server-side
- **Rate Limiting**: Debounced fetching prevents API abuse

## Future Enhancements
- [ ] Bulk project import via CSV
- [ ] Project templates for common industries
- [ ] Competitor tracking within projects
- [ ] Project sharing with team members
- [ ] Custom project categories/tags
- [ ] Advanced filtering and sorting
- [ ] Project archiving instead of deletion
- [ ] Website change detection and alerts

## Testing Checklist
- [ ] Create project with valid website URL
- [ ] Create project with invalid/unreachable URL
- [ ] Edit project details
- [ ] Add/remove keywords
- [ ] Delete project (cascading deletion)
- [ ] Search/filter projects
- [ ] Verify user isolation (multi-user testing)

## Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| Metadata fetch fails | Manual entry still works, refetch button available |
| Logo doesn't load | Fallback to initials avatar |
| CORS errors | All fetching happens server-side |
| Slow metadata fetch | Debounced with loading indicator |

## Related Documentation
- [Dashboard README](../README.md) - Overall dashboard architecture
- [Scans README]([id]/scans/README.md) - Comprehensive scan system documentation
- [Convex Schema](../../../../convex/schema.ts) - Database schema
- [Root README](../../../../README.md) - Project overview and DataForSEO integration

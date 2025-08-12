# History Route - Pagination Implementation

## Overview
This route displays scan history with server-side pagination (20 items per page) and background prefetching for improved performance. The implementation follows the codebase's frontend development best practices using Zustand for global state management and custom hooks for business logic.

## Architecture

### File Structure
```
history/
├── README.md                    # This file
├── page.tsx                     # Main page component (UI only)
├── logic/
│   └── useHistoryLogic.tsx     # Custom hook with all business logic
├── store/
│   └── historyStore.tsx        # Zustand store for global state
└── components/
    └── PreviousScansDropdown.tsx # Reusable component
```

### Key Components

#### 1. Zustand Store (`store/historyStore.tsx`)
- **Purpose**: Centralized state management without React re-render issues
- **State**:
  - `scans`: Current page of scan data
  - `pageCache`: Map for caching fetched pages
  - `pagination`: Pagination state (currentPage, totalCount, etc.)
  - `filters`: Filter state (keyword, tab, sorting, etc.)
  - `isLoading`/`isPageLoading`: Loading states
  - `error`: Error state
- **Actions**:
  - `setScans`, `updatePageCache`, `clearPageCache`
  - `setPagination`, `setCurrentPage`
  - `setFilters`, `resetFilters`
  - `setLoading`, `setPageLoading`, `setError`

#### 2. Custom Hook (`logic/useHistoryLogic.tsx`)
- **Purpose**: Encapsulates all data fetching and business logic
- **Features**:
  - Initial data fetching on mount
  - Page navigation with caching
  - Background prefetching of next page
  - Request cancellation with AbortController
  - Filter handling
  - Data transformation from backend format
- **Returns**: All state and actions needed by the UI

#### 3. Page Component (`page.tsx`)
- **Purpose**: Thin UI wrapper focused only on rendering
- **Local State**: Only UI-specific state (modals, individual loading states)
- **Uses**: `useHistoryLogic` hook for all business logic

## Key Features

### 1. Server-Side Pagination
- Uses `ApiService.apiScansList()` from generated API client
- Fetches 20 items per page from backend
- Backend has 2-second artificial delay for testing

### 2. Background Prefetching
- Automatically prefetches next page after current page loads
- 500ms delay before prefetching to avoid interference
- Cached data displayed instantly while fresh data loads in background

### 3. Race Condition Prevention
- **Request Cancellation**: AbortController cancels outdated requests
- **Stable State Management**: Zustand prevents stale closure issues
- **Proper Dependencies**: No complex useEffect chains

## Implementation Details

### State Management Pattern
```typescript
// Zustand store manages all global state
const useHistoryStore = create<HistoryState>()((set, get) => ({
  scans: [],
  pageCache: new Map(),
  pagination: defaultPagination,
  filters: defaultFilters,
  // ... actions
}));

// Custom hook handles all logic
const useHistoryLogic = () => {
  const { /* state and actions from store */ } = useHistoryStore();
  
  // All business logic here
  const fetchPage = async (page: number) => { /* ... */ };
  
  return { /* cleaned interface for UI */ };
};

// Component is just UI
export default function HistoryPage() {
  const { /* everything from hook */ } = useHistoryLogic();
  
  // Only local UI state
  const [shareNotification, setShareNotification] = useState();
  
  return /* JSX */;
}
```

### Data Flow
1. User clicks page navigation
2. `goToPage` action called from UI
3. Hook updates current page in store immediately
4. Check cache for instant display
5. Fetch fresh data in background
6. Update store with new data
7. Prefetch next page after 500ms

## Recent Refactoring (2025-07-09)

### Problems Solved
1. **Stuck Loading State**: Removed complex `useCallback`/`useEffect` chains causing stale closures
2. **Page Reset Bug**: Fixed issue where rapid pagination would reset to page 1
3. **Double Loading**: Eliminated multiple fetches on mount
4. **React State Issues**: Replaced local state with proper Zustand store

### Changes Made
1. **Created Zustand Store**: Centralized all global state management
2. **Extracted Logic to Hook**: Moved all business logic to `useHistoryLogic`
3. **Simplified Component**: Made page component a thin UI wrapper
4. **Removed Dependencies**: Eliminated complex dependency arrays
5. **Fixed Race Conditions**: Proper request management with refs

### Before vs After
```typescript
// Before: Complex local state with race conditions
const [pageCache, setPageCache] = useState(new Map());
const fetchPage = useCallback(async (page) => {
  // Complex logic with stale closures
}, [pageCache, /* many dependencies */]);

// After: Clean separation with Zustand
const useHistoryStore = create((set, get) => ({
  pageCache: new Map(),
  updatePageCache: (page, data) => { /* ... */ }
}));
```

## Testing Setup

### Backend Configuration
- **Artificial Lag**: 2-second delay in `/server/apps/ranktracker/views.py`
- **Test Data**: 1001 scans (1 original + 1000 clones)
- **Pagination**: 51 pages total (20 items per page)

### Creating Test Data
```bash
# Clone existing scan 1000 times
docker exec server-localrank-web-1 python manage.py clone_scans \
  --scan-uuid <UUID> \
  --count 1000 \
  --batch-size 50
```

## Console Debugging
The implementation includes console logs with 🔥 emoji for tracking request flow:
- Initial mount
- Page navigation
- Cache hits/misses
- Background prefetch

## Best Practices Applied

### Frontend Development Rules
1. **Global State over useState**: Using Zustand for all shared state
2. **Thin UI Components**: Page component only handles rendering
3. **Custom Hooks for Logic**: All business logic in `useHistoryLogic`
4. **No Direct API Calls**: Using generated service functions
5. **TypeScript Safety**: Using backend-provided types

### Performance Optimizations
1. **Instant Navigation**: Cached pages load immediately
2. **Reduced Server Load**: Prefetching spreads requests over time
3. **Smooth UX**: No flickering or state resets
4. **Scalable**: Handles thousands of records efficiently

## Common Issues and Solutions

### Page Reset Prevention
- Store manages `currentPage` consistently
- No dependency on local state that could reset
- Immediate UI updates before async operations

### Loading State Management
- Separate `isLoading` (initial) and `isPageLoading` (pagination)
- Always clear loading states in finally blocks
- Defensive programming to prevent stuck states

### Cache Management
- Cache cleared when filters change
- Prefetch cache separate from display cache
- Background updates don't interfere with UI

## Future Improvements
1. **Server-Side Filtering**: Move all filtering to backend
2. **Optimistic Updates**: Update UI before server confirms
3. **Error Recovery**: Retry failed requests automatically
4. **Infinite Scroll**: Alternative to pagination
5. **Real-time Updates**: WebSocket for live scan status
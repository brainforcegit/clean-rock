# Audit Share Route Documentation

## Overview

The `/share/audit/[auditId]` route provides a public interface for sharing SEO audit results with clients and prospects. This route follows our established architecture patterns with proper separation of concerns between components, logic, and state management.

## Route Structure

```
app/(public)/share/audit/[auditId]/
├── components/           # UI components (thin wrappers over data)
├── logic/               # Data fetching and business logic hooks
├── store/               # Global state management (Zustand)
├── page.tsx            # Main page component
└── README.md           # This documentation
```

## Architecture Patterns

### 1. Component Architecture

All components follow our established patterns:

- **Thin UI wrappers**: Components handle rendering, not business logic
- **Typed props**: All props use backend service types from `/lib/api/generated`
- **No direct API calls**: Components never call APIs directly
- **ShadCN components**: Consistent with app-wide design system

#### Component Breakdown:

- **`page.tsx`**: Main orchestrator, handles routing and high-level layout
- **`BusinessHeader.tsx`**: Business information display with ratings and stats
- **`CreatorSidebar.tsx`**: SEO professional profile and contact information
- **`OverviewTab.tsx`**: Summary view with critical issues and recommendations
- **`ReviewsTab.tsx`**: Review analysis with sentiment and distribution data
- **`CitationsTab.tsx`**: Citations analysis across directories and platforms
- **`GMBDataTab.tsx`**: Google My Business profile completeness analysis
- **`LoadingState.tsx`**: Loading indicator for data fetching
- **`ErrorState.tsx`**: Error display with user-friendly messages
- **`MapPreview.tsx`**: Business location preview component

### 2. Logic Layer

The `logic/` folder contains custom hooks that manage:

- **Data fetching**: API calls to backend services
- **Component lifecycle**: useEffect management and cleanup
- **Data processing**: Transforming raw API responses for UI consumption
- **Loading states**: Managing loading, error, and success states

#### `useAuditData.tsx`:
- Fetches audit data using the share token
- Processes GMB analysis from raw SERP API responses
- Manages citations data extraction
- Coordinates with global state store
- Handles error states and loading indicators

### 3. State Management

The `store/` folder uses Zustand for global state:

#### `auditStore.tsx`:
- **Audit data**: Main audit result from backend
- **GMB analysis**: Processed Google My Business data
- **Citations data**: Business directory and mention analysis
- **Active tab**: Current tab selection state
- **Processing functions**: Data transformation utilities

## Data Flow

```mermaid
graph TD
    A[URL /share/audit/abc123] --> B[page.tsx]
    B --> C[useAuditData hook]
    C --> D[GmbAuditService.apiGmbAuditShareRetrieve]
    D --> E[auditStore.setAuditData]
    E --> F[processGMBAnalysis]
    F --> G[Component Rendering]
```

### Step-by-Step Flow:

1. **Route Access**: User visits `/share/audit/[auditId]` with share token
2. **Data Fetching**: `useAuditData` hook calls backend service
3. **Data Processing**: Raw SERP API responses transformed into UI-friendly format
4. **State Management**: Processed data stored in Zustand store
5. **Component Rendering**: Components consume data from store
6. **User Interaction**: Tab switching updates store state

## Backend Integration

### Service Functions Used:
- **`GmbAuditService.apiGmbAuditShareRetrieve(shareToken)`**: Main audit data fetch
- Returns `AuditResult` type with business info, review stats, and revenue impact

### Data Processing:
- **GMB Analysis**: Transforms `serpapi_maps_response.place_results` into scored analysis
- **Citations Processing**: Extracts `citations_analysis` for directory listings
- **Type Safety**: All data uses generated types from backend schema

## Component Communication

### Props Flow:
```typescript
page.tsx
├── auditData: AuditResult (from useAuditData)
├── BusinessHeader({ auditData })
├── CreatorSidebar({ auditData })
└── Tab Components({ auditData, gmbAnalysis, citationsData })
```

### State Sharing:
- **Global state**: Shared via Zustand store across all components
- **Local state**: Tab selection managed in store for persistence
- **Derived state**: GMB scores and recommendations computed from raw data

## Type System

### Backend Types Used:
```typescript
import type { AuditResult } from '@/lib/api/generated/models/AuditResult';
```

### Custom Interface Extensions:
```typescript
interface GMBDataPoint {
  key: string;
  label: string;
  value: any;
  status: 'excellent' | 'good' | 'average' | 'poor' | 'missing';
  icon: React.ReactNode;
  description: string;
}
```

### Type Safety Rules:
- **No custom types**: Always use backend-generated types
- **Proper type annotations**: Array methods properly typed
- **Interface extensions**: When needed, extend backend types rather than creating new ones

## Styling and UX

### Design Patterns:
- **Framer Motion**: Smooth animations for page transitions
- **Tailwind CSS**: Consistent styling with design system
- **Responsive Design**: Mobile-first approach with lg: breakpoints
- **Loading States**: Skeleton states and spinners for better UX

### Layout Structure:
- **Two-column layout**: Creator sidebar + main content
- **Sticky sidebar**: Creator info remains visible while scrolling
- **Tab interface**: Organized content in digestible sections
- **Card-based design**: Consistent visual hierarchy

## Performance Considerations

### Optimization Strategies:
- **Component splitting**: Logical separation prevents unnecessary re-renders
- **State management**: Zustand provides efficient updates
- **Type checking**: Compile-time error prevention
- **Image optimization**: Next.js Image components where applicable

### Loading Strategy:
- **Progressive loading**: Core data first, enhanced features second
- **Error boundaries**: Graceful fallbacks for API failures
- **Caching**: Service worker caching for repeat visits

## Security and Access

### Public Route Considerations:
- **Share tokens**: Secure, time-limited access tokens
- **No authentication**: Public access for client convenience
- **Data sanitization**: All user data properly escaped
- **Rate limiting**: Protected by middleware

### SEO and Sharing:
- **Meta tags**: Dynamic meta tags for social sharing
- **Open Graph**: Preview cards for social platforms
- **Responsive**: Mobile-friendly for all devices

## Development Workflow

### Adding New Features:
1. **Update types**: Modify store interfaces if needed
2. **Add components**: Create focused, single-responsibility components
3. **Update logic**: Extend useAuditData hook for new data needs
4. **Test thoroughly**: Ensure TypeScript compliance and build success

### Common Patterns:
```typescript
// Component pattern
interface ComponentProps {
  data: BackendType; // Always use backend types
}

export const Component = ({ data }: ComponentProps) => {
  // UI logic only, no business logic
  return <div>{/* JSX */}</div>;
};

// Hook pattern
export const useFeature = () => {
  const { state, setState } = useStore();
  
  useEffect(() => {
    // Data fetching and side effects
  }, [dependencies]);
  
  return { data, loading, error };
};
```

## Testing Strategy

### What to Test:
- **Component rendering**: Snapshot tests for UI consistency
- **Data processing**: Unit tests for GMB analysis logic
- **Error handling**: Error boundary and fallback testing
- **Type safety**: TypeScript compilation as test gate

### Testing Tools:
- **Jest**: Unit testing framework
- **React Testing Library**: Component testing
- **TypeScript**: Compile-time error detection
- **ESLint**: Code quality and pattern enforcement

## Troubleshooting

### Common Issues:
1. **Share token invalid**: Check token expiry and format
2. **Data not loading**: Verify backend service availability
3. **Type errors**: Ensure generated types are up to date
4. **Layout issues**: Check responsive breakpoints and container sizing

### Debugging Steps:
1. Check browser console for API errors
2. Verify share token in URL parameters
3. Test backend service endpoint directly
4. Review store state in Redux DevTools

## Future Enhancements

### Planned Features:
- **PDF export**: Generate shareable PDF reports
- **Interactive maps**: Enhanced location visualization
- **Real-time updates**: Live data refresh capabilities
- **Custom branding**: White-label options for agencies

### Technical Debt:
- **Image optimization**: Convert img tags to Next.js Image components
- **Performance monitoring**: Add analytics and performance tracking
- **Accessibility**: ARIA labels and keyboard navigation
- **Internationalization**: Multi-language support

## Related Documentation

- [Frontend Development Workflow](/CLAUDE.md#frontend-development-workflow)
- [Component Architecture Guidelines](/CLAUDE.md#component-development-guidelines)
- [State Management Patterns](/CLAUDE.md#ui-and-state-management)
- [Backend Integration Rules](/CLAUDE.md#backend-and-data-consumption)
# trackings.ai Frontend Application

The main Next.js application directory containing all frontend components, pages, and client-side logic for the AI search ranking tracker.

## 📁 Directory Structure

### Core Application Files
- **`layout.tsx`** - Root layout with Convex provider and global styling
- **`page.tsx`** - Landing page with authentication flow
- **`globals.css`** - Global styles and shadcn/ui theme configuration
- **`interfaces.tsx`** - Centralized TypeScript type definitions

### Feature Directories

#### 🔐 `auth/` - Authentication System
- **Purpose**: Provides secure email/password and Google OAuth authentication for agency users.
- **Components**: `AuthForm.tsx`, `AuthHero.tsx`
- **Flow**: 
  - **Email/Password**: User enters email/password → Backend authentication → JWT token storage → Convex user creation (on signup) → Dashboard.
  - **Google OAuth**: User signs in with Google → Credential exchange with backend → JWT token storage → Convex user creation (if new) → Dashboard.

#### 📊 `dashboard/` - Main Application Interface
- **Purpose**: Core dashboard for tracking AI search rankings
- **Sub-features**: Projects, Billing, Share management
- **Layout**: Sidebar navigation with responsive design
- **Documentation**: See `dashboard/README.md` for detailed information

#### 🤖 `dashboard/reddit-automations/` - Reddit Automations
- **Purpose**: Create and manage reddit automations that monitor Reddit and route conversations to Discord.
- **Lander**: Keyword prompt input + modal collects business context before creating a playbook.
- **Detail View**: Two-pane layout with conversation tabs, match timeline, and Discord reply history.
- **Logic hooks**: `useRedditAutomations` provides playbook/match/reply queries and the manual “Sync now” action.
- **Documentation**: See `dashboard/reddit-automations/README.md` for full flow, data model, and backend integration.

#### 🎨 `components/ui/` - Design System
- **Purpose**: shadcn/ui component library for consistent UI
- **Components**: 30+ pre-built components (buttons, forms, tables, etc.)
- **Theming**: Configured with custom design tokens in `globals.css`

#### 🔧 `hooks/` - Custom React Hooks
- **Purpose**: Reusable logic separation from UI components
- **Current**: Mobile detection hook
- **Future**: Data fetching, form management, and feature-specific hooks

#### 📚 `lib/` - Utility Functions
- **Purpose**: Shared utility functions and helpers
- **Current**: Tailwind CSS utilities, ranking utilities
- **Architecture**: Pure functions for business logic

#### 🔗 `providers/` - React Context
- **Purpose**: Application-wide context providers
- **Current**: Convex client provider for real-time database connection
- **Future**: Theme provider, notification provider

## 🏗️ Architectural Patterns

### Component Hierarchy
```
App Layout (layout.tsx)
├── Convex Provider (providers/)
├── Authentication Pages (auth/)
└── Dashboard Application (dashboard/)
    ├── Sidebar Navigation (components/)
    ├── Feature Pages (brands/, keywords/, scans/)
    └── Shared UI Components (components/ui/)
```

### State Management Strategy
- **Server State**: Convex hooks for real-time data (brands, keywords, scans)
- **Client State**: Zustand stores for UI interactions and local state
- **Form State**: React useState for form management
- **Component State**: React useState for local component interactions

### Type Safety Implementation
- **Centralized Types**: All shared types defined in `interfaces.tsx`
- **Feature Types**: Component-specific types defined in feature directories
- **API Types**: Auto-generated types from Convex schema
- **Component Props**: Explicit interface definitions for all components

## 🎯 Feature Integration

### Cross-Feature Data Flow
1. **Dashboard Overview**: Aggregates data from all features (projects, keywords, scans)
2. **Project Management**: Links to keywords and scans for comprehensive project analysis
3. **Keywords System**: Connects to projects and generates scans for ranking tracking
4. **Scan Management**: Processes keywords for projects and updates ranking data

### Navigation Flow
```
Landing Page → Authentication → Dashboard Home
├── Projects Section → Project Details → Keywords & Scans
├── Keywords Section → Project Details → Brand Rankings
└── Scans Section → Scan Details → Results Analysis
```

### Component Reusability
- **Ranking Badges**: Consistent visual indicators across all features
- **Status Indicators**: Shared status components for scans, brands, and keywords
- **Tables**: Reusable table components with sorting and filtering
- **Forms**: Consistent form patterns using shadcn/ui components

## 🎨 Design System Integration

### shadcn/ui Configuration
- **Theme Variables**: Defined in `globals.css` with custom color palette
- **Component Overrides**: Minimal customization to maintain consistency
- **Responsive Design**: Mobile-first approach with Tailwind CSS breakpoints
- **Accessibility**: ARIA labels and keyboard navigation support

### Visual Consistency
- **Color Coding**: Semantic color system for rankings and status
- **Typography**: Light font weights for modern appearance
- **Spacing**: Consistent padding and margins using Tailwind utilities
- **Icons**: Lucide React icons for consistent iconography

## 🚀 Development Workflow

### Adding New Features
1. Create feature directory under appropriate section (dashboard/)
2. Add feature-specific README.md with documentation
3. Implement components following modular architecture
4. Add types to centralized interfaces or feature-specific types
5. Integrate with existing navigation and data flow

### Component Development
1. Use shadcn/ui components as base building blocks
2. Separate logic into custom hooks when complexity increases
3. Follow TypeScript best practices with explicit typing
4. Document complex components with JSDoc comments
5. Test components in isolation when possible

### Future Expansion Points
- **Client Management**: Multi-tenant capabilities for agencies
- **Advanced Analytics**: Deeper insights and visualizations
- **Report Generation**: PDF and dashboard report creation
- **API Integrations**: Additional AI search platforms and data sources

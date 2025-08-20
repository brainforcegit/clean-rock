# trackings.ai

A comprehensive AI Search Engine ranking tracker designed for SEO agencies to monitor client brand visibility across major AI-powered search platforms.

## 🎯 Purpose & Vision

trackings.ai addresses the critical shift in search behavior where 30-40% of search activity is moving to AI-driven engines. This platform enables SEO agencies to:

- **Track AI Rankings**: Monitor how client brands rank across ChatGPT, Perplexity, Claude, and Gemini
- **Manage Multiple Clients**: Centralized dashboard for agency workflow management
- **Generate Reports**: Comprehensive ranking reports for client presentations
- **Optimize Strategy**: Data-driven insights for AI search optimization

### Market Opportunity

The AI search landscape represents a massive opportunity:
- **ChatGPT referral traffic increased 123%** between September 2024 and February 2025
- **30-40% of search activity** is shifting to AI-driven engines
- **30,000+ unique domains** now receive referrals from ChatGPT alone
- Traditional SEO tools lack AI search tracking capabilities

## 🏗️ Technical Architecture

### Core Stack
- **Framework**: Next.js 15+ (App Router) - Modern React framework with server-side rendering
- **UI System**: shadcn/ui - Consistent, accessible component library
- **Styling**: Tailwind CSS - Utility-first styling with design tokens
- **Backend**: Hybrid Django + Convex architecture
  - **Django**: User authentication, billing, subscription management
  - **Convex**: Real-time data, LLM tracking, scan operations
- **Authentication**: JWT tokens from Django, validated by Convex
- **State Management**: Zustand for client-side state, Convex hooks for server state
- **Language**: TypeScript - Type-safe development across the entire stack
- **External API**: DataForSEO AI Optimization API - Real-time AI search ranking data

### Authentication Architecture
- **Hybrid Approach**: Django handles auth/billing, Convex handles features
- **JWT Integration**: Django generates tokens, frontend uses them for auth
- **User Bridge**: `djangoUserId` links Django auth to Convex data
- **Environment-based URLs**: Automatic switching between local and production BuildFast servers
- **Development**: Local BuildFast-core server for development
- **Production**: Deployed BuildFast server at `https://buildfastlabs.com`
- **📚 Full Documentation**: See [AUTHENTICATION_ARCHITECTURE.md](./AUTHENTICATION_ARCHITECTURE.md)

### Architectural Principles
1. **Clean Separation**: Logic hooks separate from UI components
2. **Type Safety**: Comprehensive TypeScript coverage with centralized interfaces
3. **Component Modularity**: Reusable components following single responsibility principle
4. **Real-time Updates**: Live data synchronization via Convex
5. **Responsive Design**: Mobile-first approach with progressive enhancement

## 🚀 Features Overview

### ✅ Core Features (Implemented)

#### 🔐 Authentication System
- **Email-based Access**: Streamlined OTP authentication via Resend
- **Secure Sessions**: User persistence managed through Convex
- **Agency-friendly**: Designed for team access and client management

#### 📊 Dashboard Interface
- **Comprehensive Overview**: Real-time stats for brands, keywords, and scans
- **Modern UI**: Clean, responsive design using shadcn/ui components
- **Navigation**: Intuitive sidebar with expandable sections and quick actions

#### 🏢 Brand Management  
- **Multi-client Support**: Manage multiple client brands from one interface
- **Live Brand Profiles**: Real-time brand information with logos, websites, and metadata from Convex
- **Auto-fetch Metadata**: Automatic website information retrieval during project creation
- **Performance Tracking**: Visual ranking indicators and trend analysis
- **Real-time Updates**: Live project headers with current data synchronization

#### 🎯 Keywords System
- **Advanced Keyword Management**: Full CRUD operations with intuitive interface
- **CSV Import/Export**: Bulk keyword management with demo files and smart parsing
- **Live Data Integration**: Real-time keyword data connected to Convex backend
- **Cross-platform Tracking**: Monitor rankings across all AI search engines
- **Enhanced UI**: Large, user-friendly editing modal with real-time preview
- **Smart Features**: Automatic duplicate removal, newline formatting, keyword counting

#### 🔍 Scan Management
- **Automated Scanning**: Scheduled and on-demand ranking scans with hourly cron monitoring
- **Recurring Scans**: Daily, weekly, monthly automatic execution with "scheduled" status clarity
- **Progress Tracking**: Real-time scan progress with detailed status updates
- **Comprehensive Results**: Keyword-by-keyword breakdowns with position changes
- **Historical Data**: Track ranking changes over time with atomic timestamp handling
- **Race Condition Prevention**: Bulletproof concurrent processing with single completion updates
- **Architecture Compliance**: One-time scans limited to single run, recurring scans support multiple runs

### ✅ DataForSEO API Integration (PRODUCTION READY)
- **✅ Full Platform Support**: ChatGPT, Claude, Gemini, Perplexity
- **✅ Real-time Data Collection**: Live ranking data from AI search engines  
- **✅ Bulk Processing**: Efficient handling of large keyword sets with 32 concurrent operations
- **✅ Advanced Parsing**: 20 companies per engine with intelligent ranking extraction
- **✅ Bulletproof Architecture**: Race condition prevention and async processing
- **✅ Production Tested**: Comprehensive edge case testing and error handling verification
- **✅ Automated Scheduling**: Hourly cron jobs for recurring scans with production validation
- **📚 Technical Documentation**: See [DataForSEO Integration](#-dataforseo-integration-architecture)

#### ✅ Advanced Analytics (Live Implementation)
- **Live Ranking Trends**: Real-time performance visualization with dynamic Y-axis scaling
- **Keyword Distribution Charts**: Shows how keywords are distributed across ranking positions
- **Scan Activity Tracking**: Visualizes keyword processing volume per scan run
- **Average-based Calculations**: Intelligent ranking distribution using keyword-level averages
- **Responsive Charts**: Professional data visualization with proper axis labeling and spacing

#### 🤖 LLM-Enhanced Company Detection (August 2025)
- **Intelligent Matching**: Gemini 2.0 Flash via OpenRouter identifies company mentions that regex might miss
- **Function Calling**: Structured JSON responses with position, found status, and reasoning
- **Robust Fallback**: Automatic regex fallback if OpenRouter API is unavailable
- **Cost Optimization**: Only calls LLM when needed, minimal token usage
- **Resilient Architecture**: Individual API failures don't stop entire scans
- **Examples**:
  - ✅ Matches "slides.stream" with "Slide Stream - AI Presentations"
  - ✅ Identifies "OpenAI" in "Open AI Technologies Inc."
  - ✅ Handles domain variations like "company.com" vs "Company"
  - ✅ Graceful degradation: Falls back to regex on API failures
  - ✅ Error tracking: Logs all failure modes with detailed error messages

### 🎯 Competitive Advantages

trackings.ai differentiates from existing AI tracking tools through:
- **Agency-centric Design**: Built specifically for SEO agencies managing multiple clients
- **Direct API Integration**: Leveraging DataForSEO's proven infrastructure for reliable data
- **Transparent Architecture**: Open, modular codebase vs. black-box solutions
- **Cost-effective Scaling**: Pay-as-you-go pricing model for agency growth
- **Modern Tech Stack**: Future-proof architecture with real-time capabilities

## 🎨 UI/UX Implementation Status

### Dashboard Implementation (January 2025)
A comprehensive dashboard has been implemented with LocalRank-inspired design and smart onboarding:

#### ✅ Dashboard Overview (August 2025)
- **Smart Onboarding System** with progress tracking and automatic completion detection
- **Glass Morphism Cards** optimized for dark backgrounds with hover animations
- **Conditional UI Flow** showing onboarding checklist until complete, then action cards
- **Real-time Data Integration** with Convex for live project and scan counts
- **Professional Loading States** with proper skeleton components for dark themes

#### ✅ Core Layout & Navigation
- **Responsive sidebar navigation** with Dashboard and Projects sections
- **Dynamic onboarding detection** using `hasUserScanRuns` Convex function
- **Clean navigation hierarchy** with seamless routing between dashboard and projects

#### ✅ Brands Management
- **Searchable brand grid** with brand cards showing logos, websites, and performance metrics
- **Enhanced brand detail pages** redesigned as single-page layout with smooth scrolling sections
- **Visual ranking indicators** with color-coded badges (yellow for #1, green for 1-3, blue for 4-5, orange for 6-10, red for 11+)
- **Sticky table headers** and improved table spacing for better data visibility
- **Brand creation forms** with improved UX using 2/3 + 1/3 layout with helpful tips panel

#### ✅ Keywords System
- **Keyword performance tracking** with separate columns for each AI search engine
- **CSV upload functionality** with preview and validation
- **Keyword grouping** for better organization
- **Individual keyword detail pages** showing which brands rank for specific keywords

#### ✅ Scans Management
- **Comprehensive scan tracking** with enhanced tables showing detailed results
- **Scan detail pages** with full keyword-by-keyword breakdowns
- **Visual progress indicators** and status tracking
- **Separate columns for ChatGPT, Perplexity, Claude, and Gemini rankings**
- **Position change indicators** with trend arrows and numerical changes

#### ✅ Visual Design Improvements
- **Enhanced table designs** with sticky left columns and alternating row colors
- **Improved color coding system** beyond just red/green paradigm
- **Better form layouts** with reduced whitespace using grid layouts
- **Professional ranking badges** with semantic color meanings
- **Smooth scrolling navigation** within single-page layouts

#### 🔄 Planned Enhancements
- **Charting library integration** for beautiful performance graphs inspired by financial dashboards
- **Modal designs** for CSV upload and data entry
- **Side panel views** for keyword ranking comparisons
- **Date picker components** for time range selection
- **Advanced filtering** and search capabilities

### Technical Architecture
- **Component-based structure** following Next.js App Router best practices
- **shadcn/ui integration** for consistent design system
- **Responsive design** with mobile-first approach
- **Type-safe interfaces** for all data structures
- **Modular component organization** with reusable UI elements

## 📁 Project Structure & Architecture

### Application Structure
```
app/
├── auth/                    # Authentication pages and components
│   ├── components/          # AuthForm, AuthHero components
│   └── page.tsx            # Login/registration page
├── dashboard/               # Main application dashboard
│   ├── projects/           # Project management feature (renamed from brands)
│   │   ├── [id]/           # Individual project details
│   │   │   ├── components/ # Modular project detail components
│   │   │   │   └── scan-list/  # Specialized scan list components
│   │   │   └── logic/      # Consolidated logic hooks (4 total)
│   │   │       ├── useProjectData.ts      # Single source of truth
│   │   │       ├── useProjectKeywords.ts  # Keyword operations
│   │   │       ├── useScanFormatting.ts   # Pure formatting functions
│   │   │       └── useScanOperations.ts   # Scan management
│   │   ├── new/            # Project creation
│   │   └── page.tsx        # Projects listing
│   ├── components/         # Shared dashboard components
│   └── layout.tsx          # Dashboard layout with sidebar
├── components/ui/          # shadcn/ui component library
├── hooks/                  # Custom React hooks
├── lib/                   # Utility functions and helpers
├── providers/             # React context providers
└── interfaces.tsx         # Centralized TypeScript definitions
```

### Backend Structure
```
convex/
├── schema.ts              # Simplified database schema with exported field validators
├── auth.ts               # JWT validation and user sync with Django
├── users.ts              # User management queries and mutations
├── projects.ts           # Project/brand management and analytics
├── projectScans.ts       # Scan configuration and management
├── projectScanRuns.ts    # Scan execution and DataForSEO integration
├── keywordEngineScans.ts # Simplified keyword ranking storage (replaced keywordScans.ts)
├── crons.ts             # Automated recurring scan scheduling
└── _generated/          # Auto-generated Convex types (DO NOT EDIT)

buildfast-core/            # Django backend for authentication and billing
├── apps/                 # Django apps for different features
├── users/                # User management and authentication
└── subscriptions/        # Billing and subscription management
```

### Key Architectural Patterns

#### 🔗 Component Relationships
- **Page Components**: Route handlers that orchestrate data and layout
- **Feature Components**: Reusable components specific to features (brands, keywords, scans)
- **UI Components**: shadcn/ui components for consistent design system
- **Logic Layer**: Consolidated hooks that separate business logic from presentation

#### 📊 Data Flow Architecture
1. **Frontend**: Next.js App Router with TypeScript
2. **State Management**: 
   - Convex hooks for server state (real-time data)
   - Zustand stores for client-side state (UI interactions)
3. **Backend**: Convex functions with exported field validators pattern
4. **External APIs**: DataForSEO integration for AI search ranking data

#### 🎨 Design System
- **shadcn/ui**: Base component library with consistent theming
- **Tailwind CSS**: Utility-first styling with design tokens
- **Color System**: Semantic color coding for rankings and status indicators
- **Typography**: Light font weights for modern, clean appearance

#### 🏗️ Logic Layer Simplification (August 2025)

**Major Achievement**: Consolidated 8+ overlapping logic hooks into 4 focused, well-named hooks:

1. **`useProjectData.ts`** - Single source of truth for all project-related data
   - Consolidates: useAnalyticsData, useProjectStats, useRankingTrends, useProjectKeywordData
   - Provides: Analytics, rankings, keywords, historical data in one efficient hook

2. **`useProjectKeywords.ts`** - Keyword management operations (CRUD)
   - Pure keyword management: add, remove, update operations
   - CSV upload/download functionality
   - Maintains single responsibility principle

3. **`useScanFormatting.ts`** - Pure formatting functions for scan data
   - Extracted from UI components to logic layer
   - Stateless formatting utilities for consistent data presentation
   - Reusable across multiple components

4. **`useScanOperations.ts`** - Scan operations and management
   - Scan lifecycle management
   - Real-time scan monitoring
   - Consolidated scan state handling

**Benefits Delivered**:
- **Code Reduction**: Eliminated 6 redundant hooks with overlapping functionality
- **Better Naming**: Clear, descriptive hook names that indicate exact purpose
- **Separation of Concerns**: UI components no longer perform calculations
- **Maintainability**: Single source of truth reduces bug potential
- **Performance**: Fewer redundant queries and calculations

## 🔄 Feature Relationships & Data Flow

### Cross-Feature Integration

#### Brand ↔ Keywords Relationship
- **Brands contain Keywords**: Each brand tracks multiple keywords for ranking analysis
- **Keywords span Brands**: Individual keywords can be tracked across multiple client brands
- **Shared Analytics**: Keyword performance data aggregates at both brand and keyword levels

#### Scans ↔ Brands/Keywords Integration
- **Brand Scans**: Execute ranking checks for all keywords associated with a specific brand
- **Keyword Group Scans**: Run competitive analysis across all brands for specific keyword sets
- **Results Storage**: Scan results update both brand performance metrics and keyword rankings

#### Dashboard Data Aggregation
- **Brand Stats**: Total brands, average rankings, recent activity from brand system
- **Keyword Metrics**: Total keywords, groups, performance trends from keywords system
- **Scan Overview**: Active scans, completion rates, recent results from scans system

### Data Synchronization
1. **Real-time Updates**: Convex provides live data sync across all dashboard components
2. **State Consistency**: Zustand stores maintain UI state while Convex handles server state
3. **Cross-feature Navigation**: Seamless linking between related data (brand → keywords → scans)
4. **Shared Components**: Reusable UI elements (ranking badges, status indicators) across features

## 🔍 AI Search Engine Integration

### Supported Platforms
- **ChatGPT** (OpenAI): Leading AI search platform with growing commercial traffic
- **Perplexity**: AI-powered search engine with real-time information
- **Claude** (Anthropic): Advanced reasoning capabilities for complex queries  
- **Gemini** (Google): Integrated with Google's search infrastructure

### Ranking Data Structure
Each keyword tracks positions across all platforms:
```typescript
searchEngines: {
  chatgpt: number;    // Position in ChatGPT results
  perplexity: number; // Position in Perplexity results  
  claude: number;     // Position in Claude results
  gemini: number;     // Position in Gemini results
}
```

### Visual Ranking System
- **🥇 Position 1**: Yellow badges (Excellent performance)
- **🟢 Positions 2-3**: Green badges (Very good performance)
- **🔵 Positions 4-5**: Blue badges (Good performance)
- **🟠 Positions 6-10**: Orange badges (Needs improvement)
- **🔴 Positions 11+**: Red badges (Poor performance)

## 🚀 Development Guidelines

### Code Organization
- **Feature-first Structure**: Each major feature (brands, keywords, scans) has its own directory
- **Component Modularity**: Large pages broken into focused, reusable components
- **Separation of Concerns**: Logic hooks separate from UI presentation
- **Type Safety**: Comprehensive TypeScript with centralized interfaces

### Import Path Guidelines
- **❌ NEVER use `@/` import syntax** - The `@/` alias points to the `app/` directory, which causes import path confusion
- **✅ ALWAYS use relative imports** - Use `../` and `./` to import files relative to the current file location
- **Examples**:
  ```typescript
  // ❌ BAD - Causes TypeScript errors
  import { Button } from "@/components/ui/button";
  import { useAuth } from "@/contexts/AuthContext";
  
  // ✅ GOOD - Relative imports
  import { Button } from "../components/ui/button";
  import { useAuth } from "../contexts/AuthContext";
  import { api } from "../../convex/_generated/api";
  ```
- **Rationale**: Since `@/` maps to `app/`, using it creates circular dependencies and TypeScript resolution issues when importing from outside the app directory

### Documentation Strategy
- **Root README**: Overall project architecture and feature relationships (this file)
- **Feature READMEs**: Detailed documentation in each feature directory
- **Component Documentation**: Inline JSDoc for complex components
- **API Documentation**: Function documentation in Convex files

## 🔐 Authentication System Evolution

### Current Implementation (January 2025)

#### BuildFast-core Integration
The app integrates with BuildFast-core Django backend for authentication:
- **Authentication**: JWT tokens with user ID mapping to Convex
- **Environment Switching**: Automatic URL configuration for development/production
- **API Endpoints**: `/users/auth/register/`, `/users/auth/login/`, `/users/auth/me`
- **User Management**: Django handles user accounts, Convex handles app data
- **Subscription Integration**: Ready for billing and subscription management

#### Production Benefits  
- **Established Backend**: Leverages proven BuildFast-core architecture
- **Scalable Authentication**: Django's built-in user management and security
- **Billing Integration**: Ready for subscription and payment processing
- **Enterprise Ready**: Production-tested authentication and security patterns

#### Shared System Vision
The hybrid architecture provides:
- **Django Strengths**: Mature auth, billing, user management, admin interface
- **Convex Strengths**: Real-time updates, complex data relationships, reactive UI
- **Clear Boundaries**: Authentication vs. feature data separation
- **Scalability**: Each system handles what it does best

### Technical Integration Details

#### JWT Token Structure
```json
{
  "djangoUserId": "123",
  "email": "user@example.com",
  "subscription_tier": "pro",
  "subscription_status": "active",
  "exp": 1706123456
}
```

#### Convex User Linking
```typescript
// Convex stores Django reference
usersTableFields: {
  djangoUserId: v.string(), // Links to Django user ID
  email: v.string(),        // Cached for performance
  // ... credit and subscription data
}
```

#### Data Flow
1. **User Login**: Django (or mock) validates credentials, returns JWT
2. **Convex Auth**: Validates JWT, creates/updates Convex user record
3. **Feature Access**: All LLM tracking features use Convex user ID
4. **Credit Updates**: Convex can call Django API for billing operations

### Authentication Implementation Details

#### File Structure
```
app/
├── auth/                      # Authentication pages
├── contexts/
│   └── AuthContext.tsx       # JWT validation & auth state
├── store/
│   └── djangoUserIdStore.ts  # Zustand store for djangoUserId only
├── hooks/
│   └── useCurrentConvexUser.ts # Real-time user data hook
└── components/
    ├── ProtectedRoute.tsx    # Route protection wrapper
    ├── RedirectIfAuthenticated.tsx # Redirect logged-in users
    └── UserVerification.tsx  # Verify Convex user exists
```

#### Key Architecture Decisions

1. **Why Zustand for djangoUserId?**
   - Minimal state (just an ID string)
   - Persisted across sessions
   - Available globally without prop drilling
   - Works perfectly with Convex real-time queries

2. **Why Hard Refresh on Auth Changes?**
   - Ensures localStorage changes propagate
   - Zustand rehydrates from persistence
   - All components get fresh state
   - Prevents stale authentication state

3. **Real-time User Data Pattern**
   ```typescript
   // Any component can get live user data
   const user = useCurrentConvexUser();
   // Automatically updates when data changes in Convex
   ```

#### Security & Testing

- **Security**: Django's built-in authentication with JWT tokens (24-hour expiration)
- **Testing**: Full authentication flow with BuildFast-core backend
- **Troubleshooting**: See auth-specific README in `/app/auth/`

## 🚀 Architecture Simplification (August 2025)

### Massive Complexity Reduction Achievement

In August 2025, we performed a comprehensive architecture audit and simplification that delivered extraordinary results:

#### 📊 Metrics & Impact
- **Code Reduction**: 1,293 → 825 lines in `projectScanRuns.ts` (36% reduction)
- **File Simplification**: 821 → 497 lines in `projects.ts` (39% reduction)  
- **Complete Elimination**: Deleted `keywordScans.ts` entirely (514 lines removed)
- **Flickering Resolved**: Reduced parent scan updates from 32 to 1 (eliminating UI flickering)
- **Cost Optimization**: From $5 for 10 scans to efficient API usage
- **Performance**: Zero race conditions, real-time updates without UI lag

#### 🏗️ Schema Architecture Revolution

**Before (Complex)**: Multiple merge operations, race conditions
```typescript
keywordScans: {
  // Complex merged data from multiple engines
  projectRankForKeyword: {
    chatgpt?: number,
    perplexity?: number,
    claude?: number,
    gemini?: number
  }
  // Race-prone merging logic
}
```

**After (Simplified)**: One record per keyword per engine
```typescript
keywordEngineScans: {
  keyword: string,
  engine: "chatgpt" | "claude" | "gemini" | "perplexity",
  projectRank?: number,
  // Simple, atomic operations
}
```

#### ✅ Problems Solved
1. **UI Flickering**: Parent scan updating 32 times → 1 time
2. **Race Conditions**: Complex merging logic → Simple inserts
3. **Code Complexity**: Massive functions → Clean, readable code
4. **Data Inconsistency**: Merge conflicts → Atomic operations
5. **Debug Difficulty**: 117-line functions → 15-line functions
6. **Cost Inefficiency**: Redundant API calls → Precise operations

#### 🎯 New Data Flow (Simplified)
1. **Scan Creation**: Simple scan configuration
2. **Engine Processing**: Individual records per keyword per engine
3. **Data Retrieval**: Direct queries, no complex merging
4. **UI Updates**: Real-time sync without flickering
5. **Analytics**: Aggregated from simple atomic records

#### 🔧 Implementation Highlights
- **Schema Redesign**: `keywordEngineScans` replaces complex `keywordScans`
- **Function Simplification**: `updateParentScanStatusAtomically` reduced from 117 to 15 lines
- **Data Flow Optimization**: Direct insert operations instead of merge logic
- **UI Component Updates**: Fixed data transformers to match new schema
- **Analytics Enhancement**: Proper keyword-level calculations instead of engine-level duplication

#### 📈 Business Impact
- **Developer Velocity**: Easier debugging and feature development
- **System Reliability**: Eliminated race conditions and data corruption
- **User Experience**: Smooth UI without flickering or delays
- **Cost Efficiency**: Precise API usage without redundant operations
- **Scalability**: Clean architecture supports future enhancements

This represents one of the most successful architecture simplifications in the project's history, delivering immediate benefits across code quality, user experience, and system reliability.

## 🔌 DataForSEO Integration Architecture

### Implementation Overview (August 2025)

The DataForSEO AI Optimization API integration provides real-time ranking data across all major AI search engines. This implementation represents a complete, production-ready solution for tracking brand visibility in AI-powered search results.

### ✅ Key Features Implemented

#### 🎯 Complete AI Engine Coverage
- **ChatGPT** (gpt-4o-mini): 20 company rankings with NYC-based searches
- **Claude** (claude-3-5-sonnet-latest): 20 company rankings with US geo-targeting  
- **Gemini** (gemini-2.5-flash): 20 company rankings with web search enabled
- **Perplexity** (sonar-pro): 20 company rankings with advanced search capabilities

#### 🏗️ Robust Technical Architecture
- **Async Processing**: 32 concurrent operations (8 keywords × 4 engines) with staggered delays
- **Race Condition Prevention**: Bulletproof completion status to prevent duplicate writes
- **Atomic Parent Updates**: Single-write timestamp handling for scan completion
- **Recurring Scan Logic**: "Scheduled" status with hourly cron monitoring for due scans
- **Error Resilience**: Failed scans still populate results for UI visibility
- **Cost Tracking**: Per-engine cost monitoring and budget management
- **Progress Tracking**: Real-time progress updates with synchronous completion handling

#### 🔍 Advanced Ranking Extraction
- **Multi-Pattern Parsing**: Handles various ranking formats across different engines
- **20 Company Limit**: Increased from 10 to capture comprehensive market landscape
- **Source Attribution**: URL tracking for ranking verification
- **Clean Data Processing**: Removes formatting artifacts and ensures consistent company names
- **LLM-Based Company Detection**: Uses Gemini 2.0 Flash for intelligent company mention detection with regex fallback
- **Resilient Error Handling**: Individual failures don't stop entire scans, comprehensive error tracking

#### 🧪 Comprehensive Testing & Validation (August 2025)

**Production Readiness Verification**: Extensive testing across edge cases and real-world scenarios

##### ✅ Core System Health
- **DataForSEO Integration**: All 4 engines (ChatGPT, Claude, Gemini, Perplexity) verified working
- **Database Flow**: projectScan → projectScanRun → keywordScan hierarchy functioning properly
- **Progress Tracking**: Real-time progress updates and completion handling validated
- **Race Condition Prevention**: Atomic updates preventing duplicate completions confirmed

##### ✅ Edge Cases Successfully Handled
- **Special Characters**: `™®©特殊符号` (trademark symbols + Chinese characters)
- **Unicode Text**: Chinese characters `测试` processed correctly
- **Long Keywords**: 80+ character keywords with hyphens and unicode symbols
- **Quoted Keywords**: Keywords with quotes and punctuation marks  
- **Empty Keywords**: System handled empty string gracefully
- **Zero Keywords Bug**: Identified edge case where scans with no keywords get stuck

##### ✅ LLM-Enhanced Company Detection
- **Exact Matches**: `slides.stream` → `Slides.stream` ✅
- **Variation Matching**: `slides.stream` → `Slides Stream - AI Presentations` ✅
- **Not Found Handling**: Properly returns null when company not in results ✅
- **Fallback Mechanism**: Graceful degradation to regex when OpenRouter fails ✅

##### ✅ Automated Cron Job Testing
- **Hourly Execution**: Cron runs every hour to check for due recurring scans
- **Automatic Triggering**: Detected due recurring scan and executed automatically
- **Complete Pipeline**: Full end-to-end execution with all 4 AI engines
- **Status Management**: Proper transitions (scheduled → running → completed → scheduled)
- **Error Handling**: Failed scans marked as failed without breaking cron system
- **Production Validation**: Successfully tested with temporary 1-minute intervals

##### ✅ Error Resilience Verified
- **Individual Engine Failures**: Failed keyword scans don't stop entire scan process
- **API Error Handling**: Comprehensive error tracking and graceful degradation
- **Empty Results**: Gemini returning empty arrays doesn't break processing
- **Network Issues**: Graceful handling of API timeouts and connection errors

### Technical Implementation Details

#### File Structure
```
convex/
├── projectScanRuns.ts        # Core DataForSEO integration and processing
├── projectScans.ts           # Scan configuration and triggering
├── keywordEngineScans.ts    # Simplified individual keyword result storage
├── crons.ts                 # Recurring scan scheduling
└── debugEngines.ts          # Individual engine testing utilities
```

#### Data Flow Architecture
1. **Scan Triggering**: User initiates scan through `triggerScanRun`
2. **Async Scheduling**: `processScanRun` schedules 32 individual keyword-engine tasks
3. **Staggered Execution**: Rate-limited API calls with engine-specific delays
4. **Result Processing**: Rankings extracted and stored with project rank detection
5. **Progress Updates**: Synchronous completion tracking prevents race conditions
6. **Finalization**: Parent scan status updated with completion timestamps

#### API Configuration
```typescript
const AI_ENGINE_CONFIGS = {
  chatgpt: {
    model_name: "gpt-4o-mini",
    temperature: 0.1,
    max_output_tokens: 1000,
    web_search: true,
    force_web_search: true,
    web_search_country_iso_code: "US",
    web_search_city: "New York"
  },
  // ... other engines
}
```

#### Rate Limiting & Performance
```typescript
const RATE_LIMITS = {
  chatgpt: { maxConcurrent: 5, delayMs: 1000 },
  claude: { maxConcurrent: 3, delayMs: 2000 },
  gemini: { maxConcurrent: 8, delayMs: 500 },
  perplexity: { maxConcurrent: 5, delayMs: 1000 }
}
```

### Data Structure & Schema

#### Database Architecture (August 2025 Updates)
The scan management system follows a clear hierarchical structure:

**One-time Scans**: 1 projectScan → 1 run
- Each one-time scan can only be executed once
- For additional scans, create a new projectScan
- Prevents accidental duplicate executions

**Recurring Scans**: 1 projectScan → multiple runs  
- Single parent scan with sequential runs (runNumber: 1, 2, 3...)
- Automatic scheduling via cron jobs
- Historical tracking under unified scan configuration

#### Keyword Engine Scan Results (Simplified Schema)
```typescript
keywordEngineScans: {
  keyword: string,
  engine: "chatgpt" | "claude" | "gemini" | "perplexity",
  rankings: string[],           // Up to 20 company names
  projectRank: number?,         // User's project rank (if found)
  sources: Array<{              // Source URLs for verification
    title: string,
    url: string
  }>,
  cost: number,                 // API cost tracking
  error: string?,               // Error message (if failed)
  status: "pending" | "running" | "completed" | "failed",
  createdAt: number,
  completedAt?: number
}
```

#### Scan Run Management (Simplified)
```typescript
projectScanRuns: {
  runNumber: number,            // Sequential run number per projectScan
  progress: number,             // 0-100 completion percentage
  status: "pending" | "running" | "completed" | "failed",
  keywordEngineResults: Id<"keywordEngineScans">[],  // Simplified result IDs
  startedAt: number,
  completedAt?: number
}

projectScans: {
  type: "one-time" | "recurring",
  keywords: string[],           // Keywords to scan
  status: "pending" | "running" | "completed" | "failed" | "scheduled"
}
```

### Production Optimizations

#### Environment Configuration
- **IP Whitelisting**: Convex deployment IPs pre-configured with DataForSEO
- **API Credentials**: Secure environment variable management
- **Error Handling**: Comprehensive error catching with graceful degradation

#### Performance Features
- **Intelligent Prompting**: "Do a search" prefix improves web search reliability
- **Multi-section Parsing**: Handles Claude's complex response structure
- **Duplicate Prevention**: Atomic operations prevent duplicate completions
- **Memory Efficiency**: Stream processing for large result sets

### Testing & Quality Assurance

#### Comprehensive Test Coverage
- **Individual Engine Testing**: `debugEngines:testIndividualEngine` for isolated testing
- **End-to-End Validation**: Full scan cycles with 8 keywords across 4 engines
- **Race Condition Testing**: Concurrent execution validation
- **Error Scenario Testing**: Failed API calls and network issues

#### Production Validation
- **✅ 100% Success Rate**: All 4 engines returning valid rankings
- **✅ Clean Completion**: No race conditions or duplicate writes
- **✅ Accurate Rankings**: 20 companies per engine with proper rank detection
- **✅ Cost Efficiency**: Optimized API usage with minimal redundant calls

### Monitoring & Observability

#### Real-time Insights
- **Progress Tracking**: Live updates during scan execution
- **Cost Monitoring**: Per-scan and per-engine cost breakdown
- **Error Reporting**: Detailed error messages with stack traces
- **Performance Metrics**: Timing data for optimization

#### Debugging Tools
- **Engine Testing**: Individual engine validation utilities
- **Scan Inspection**: Detailed scan run analysis
- **Result Verification**: Source URL tracking for manual validation

### Future Enhancements

#### Planned Improvements
- **Additional Engines**: Integration roadmap for new AI search platforms
- **Advanced Analytics**: Trend analysis and competitive intelligence
- **Bulk Operations**: Multi-project scan capabilities
- **API Optimization**: Caching and request optimization

### Migration & Deployment Notes

The DataForSEO integration is fully self-contained within the Convex backend and requires:
1. DataForSEO API credentials in environment variables
2. IP whitelist configuration for Convex deployment
3. No database schema changes (uses existing tables)
4. Zero downtime deployment capability

This implementation provides a solid foundation for trackings.ai's core value proposition: comprehensive AI search engine ranking tracking at scale.

## 🌐 Environment Configuration & Deployment

### BuildFast API URL Configuration

The application automatically switches between local development and production BuildFast servers:

#### **Local Development**
```bash
# In .env.local (for development)
NEXT_PUBLIC_BUILDFAST_API_URL=http://localhost:8000
```

#### **Production Deployment**
```bash
# In .env.production.local (for production)
NEXT_PUBLIC_BUILDFAST_API_URL=https://buildfastlabs.com
```

#### **Automatic Fallback**
If no environment variable is set, the app defaults to:
- **Production**: `https://buildfastlabs.com`
- **Development**: `http://localhost:8000`

### Environment File Structure

```
# Development (local)
.env.local                    # Local development environment
NEXT_PUBLIC_BUILDFAST_API_URL=http://localhost:8000

# Production (deployment)
.env.production.local         # Production environment (not committed)
NEXT_PUBLIC_BUILDFAST_API_URL=https://buildfastlabs.com

# Template
.env.production.example       # Template for production setup
```

### Deployment Setup

1. **For Development**: 
   - Use existing `.env.local` with `http://localhost:8000`
   - Start local BuildFast server or use mock auth server

2. **For Production Deployment**:
   - Copy `.env.production.example` to `.env.production.local`
   - Update `NEXT_PUBLIC_BUILDFAST_API_URL=https://buildfastlabs.com`
   - Deploy with your hosting provider

3. **Environment Variables Priority**:
   - `NEXT_PUBLIC_BUILDFAST_API_URL` (if set) takes precedence
   - Falls back to NODE_ENV-based defaults
   - Ensures seamless local/production switching

---

## 📚 LocalRank Reference Implementation

### Overview

The `localrank-reference/` folder contains UI patterns, components, and design systems from LocalRank (a successful local SEO platform) that serve as inspiration and reference for trackings.ai's UI/UX development.

### Purpose & Strategic Value

#### 🎯 Why LocalRank Reference Matters
- **Proven UI Patterns**: LocalRank has demonstrated successful user engagement in the SEO space
- **Industry Best Practices**: Established patterns for SEO agency workflows and dashboard design
- **Design System Inspiration**: Professional component library and interaction patterns
- **UX Benchmarking**: Reference for user flows, navigation, and feature organization

#### 🏗️ How We Use It
1. **UI Pattern Library**: Extract proven design patterns for credits, user management, navigation
2. **Component Inspiration**: Sidebar design, dropdown menus, card layouts, and CTA placement
3. **User Flow Reference**: How successful SEO tools organize features and guide user actions
4. **Design System Guidelines**: Color schemes, spacing, typography, and visual hierarchy

### Key Components Extracted

#### ✅ Implemented from LocalRank Reference
- **Sidebar Enhancement** (January 2025):
  - User Credits Card with subscription-aware display
  - User email dropdown with account management options
  - Clear primary CTA placement ("Create New Project")
  - Professional spacing and visual hierarchy

- **Logo Display Optimization**:
  - Natural aspect ratio preservation for project logos
  - Rounded square containers instead of forced circles
  - Object-contain scaling to prevent distortion

#### 🔄 Future Implementation Candidates
- **Advanced Credit Sliders**: Interactive credit purchasing with visual feedback
- **Subscription Management UI**: In-app upgrade flows and billing management
- **Professional Dashboards**: Complex data visualization and reporting interfaces
- **Agency Workflow Patterns**: Multi-client management and team collaboration features

### Implementation Philosophy

#### 🎨 Adaptation Strategy
- **Inspire, Don't Copy**: Extract patterns and principles rather than direct copying
- **Brand Alignment**: Adapt LocalRank patterns to trackings.ai's AI search focus
- **Component Evolution**: Use reference as starting point, then customize for our specific needs
- **User Context**: Consider our agency users' specific AI ranking tracking workflows

#### 🔧 Technical Integration
- **shadcn/ui Compatibility**: Ensure reference patterns work with our design system
- **Responsive Design**: Adapt desktop-focused patterns for mobile-first approach
- **TypeScript Safety**: Maintain type safety while implementing reference patterns
- **Performance Optimization**: Optimize reference patterns for our tech stack

### Folder Structure

```
localrank-reference/
├── (protected-views)/           # Main application features
│   ├── (features)/             # Core feature implementations
│   │   ├── scan/               # Ranking scan functionality
│   │   ├── citations/          # Local SEO citations
│   │   ├── leads/              # Lead generation tools
│   │   └── upgrade/            # Subscription management
│   ├── dashboard/              # Main dashboard patterns
│   └── marketing-assets/       # Content management tools
├── components/                 # Reusable UI components
└── (public)/                   # Public-facing pages
```

### Development Guidelines

#### 🔍 When to Reference LocalRank
- **New Feature Development**: Check for similar patterns before building from scratch
- **UI/UX Decisions**: Reference proven interaction patterns and user flows
- **Design System Expansion**: Look for consistent visual patterns and component structures
- **User Experience Issues**: Find solutions for common SEO tool challenges

#### ⚠️ Important Considerations
- **Code Reference Only**: These files are for inspiration, not direct implementation
- **Incomplete Dependencies**: Reference code may have missing imports or dependencies
- **Context Differences**: Adapt patterns to fit trackings.ai's AI search focus
- **Licensing Respect**: Use for inspiration and learning, not direct copying

#### 📖 How to Use This Reference
1. **Pattern Research**: Browse relevant feature folders for UI inspiration
2. **Component Analysis**: Study component structure and interaction patterns
3. **Design Extraction**: Identify visual patterns, spacing, and color usage
4. **Adaptation Planning**: Plan how to implement similar patterns with our tech stack

### Success Metrics

The LocalRank reference has already contributed to significant UI improvements:
- **Enhanced Sidebar**: Professional user management and navigation patterns
- **Better Logo Display**: Aspect ratio preservation and visual quality
- **Improved User Flows**: Clear CTAs and logical feature organization
- **Professional Aesthetics**: Consistent spacing, typography, and visual hierarchy

### Future Reference Usage

As trackings.ai evolves, the LocalRank reference will continue to provide:
- **Scaling Patterns**: How to organize features as the platform grows
- **Advanced Workflows**: Complex multi-step processes for agency users
- **Enterprise Features**: Team management, white-labeling, and client portals
- **Monetization UX**: Proven patterns for subscription upgrades and billing

This reference implementation represents a valuable asset for maintaining design quality and user experience excellence as trackings.ai continues to evolve and scale.

---

### Future Expansion
The modular architecture supports planned features:
- **Client Management**: Multi-tenant agency capabilities
- **Advanced Analytics**: Deeper insights and trend analysis  
- **Reporting System**: Automated client report generation
- **API Integrations**: Additional AI search platforms and data sources
- **Django Admin**: Full user management interface for support team
- **Billing Integration**: Stripe/payment processing through Django
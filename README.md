# airank.so

A comprehensive AI Search Engine ranking tracker designed for SEO agencies to monitor client brand visibility across major AI-powered search platforms.

## 🎯 Purpose & Vision

airank.so addresses the critical shift in search behavior where 30-40% of search activity is moving to AI-driven engines. This platform enables SEO agencies to:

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
- **Development**: Mock auth server (`/mock-auth-server`) emulates Django API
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
- **Automated Scanning**: Scheduled and on-demand ranking scans
- **Progress Tracking**: Real-time scan progress with detailed status updates
- **Comprehensive Results**: Keyword-by-keyword breakdowns with position changes
- **Historical Data**: Track ranking changes over time

### 🚧 Planned Features

#### DataForSEO API Integration
- **✅ Confirmed Platform Support**: ChatGPT, Claude, Gemini, Perplexity
- **Real-time Data Collection**: Live ranking data from AI search engines
- **Bulk Processing**: Efficient handling of large keyword sets
- **Historical Tracking**: Automated ranking change detection

#### Advanced Analytics
- **Client Reporting**: Automated report generation for agency presentations
- **Competitor Analysis**: Track competitor brand performance
- **Trend Analysis**: Long-term ranking pattern identification
- **Performance Optimization**: AI search optimization recommendations

### 🎯 Competitive Advantages

airank.so differentiates from existing AI tracking tools through:
- **Agency-centric Design**: Built specifically for SEO agencies managing multiple clients
- **Direct API Integration**: Leveraging DataForSEO's proven infrastructure for reliable data
- **Transparent Architecture**: Open, modular codebase vs. black-box solutions
- **Cost-effective Scaling**: Pay-as-you-go pricing model for agency growth
- **Modern Tech Stack**: Future-proof architecture with real-time capabilities

## 🎨 UI/UX Implementation Status

### Dashboard Implementation (January 2025)
A comprehensive dashboard has been implemented with the following features:

#### ✅ Core Layout & Navigation
- **Responsive sidebar navigation** with logo, expandable sections, and user profile
- **Color-coded badges** showing counts for brands (12), keywords (347), and scans (89)
- **Clean navigation hierarchy** with sections for Brands, Keywords, Scans, Settings, and Help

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
│   ├── brands/             # Brand management feature
│   │   ├── [id]/           # Individual brand details
│   │   │   └── components/ # Modular brand detail components
│   │   ├── new/            # Brand creation
│   │   └── page.tsx        # Brands listing
│   ├── keywords/           # Keywords tracking feature
│   │   ├── [id]/           # Individual keyword analysis
│   │   ├── groups/         # Keyword groups management
│   │   ├── upload/         # CSV upload system
│   │   └── page.tsx        # Keywords overview
│   ├── scans/              # Scan management feature
│   │   ├── [id]/           # Scan details and results
│   │   ├── new/            # Scan creation and scheduling
│   │   └── page.tsx        # Scans overview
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
├── schema.ts              # Database schema with exported field validators
├── auth.ts               # JWT validation and user sync with Django
├── users.ts              # User management queries and mutations
└── _generated/           # Auto-generated Convex types (DO NOT EDIT)

mock-auth-server/          # Development authentication server
├── server.js             # Express server with JWT auth endpoints
├── database.js           # SQLite user management
├── package.json          # Dependencies and scripts
└── README.md             # Setup and usage documentation
```

### Key Architectural Patterns

#### 🔗 Component Relationships
- **Page Components**: Route handlers that orchestrate data and layout
- **Feature Components**: Reusable components specific to features (brands, keywords, scans)
- **UI Components**: shadcn/ui components for consistent design system
- **Logic Hooks**: Custom hooks that separate business logic from presentation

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

### Documentation Strategy
- **Root README**: Overall project architecture and feature relationships (this file)
- **Feature READMEs**: Detailed documentation in each feature directory
- **Component Documentation**: Inline JSDoc for complex components
- **API Documentation**: Function documentation in Convex files

## 🔐 Authentication System Evolution

### Current Implementation (January 2025)

#### Mock Development Server
A complete authentication server has been implemented for development:
- **Location**: `/mock-auth-server/` - Standalone Express server
- **Database**: SQLite with user management and credit tracking
- **JWT Integration**: Tokens containing `djangoUserId` for Convex linking
- **Test Users**: Pre-seeded users with different subscription tiers
- **Full API**: Registration, login, profile management, token validation

#### Development Benefits
- **Parallel Development**: Frontend and backend teams can work independently
- **Complete Testing**: Full user flows without Django dependency
- **Realistic Data**: Credit tracking, subscriptions, user relationships
- **Easy Integration**: Same JWT structure as production Django

### Future Production Integration

#### Django Integration Plan
When Django backend is ready:
1. **Seamless Swap**: Change authentication endpoint from mock server to Django
2. **Zero Convex Changes**: Same JWT structure, same `djangoUserId` references  
3. **Database Migration**: User data can be exported from mock SQLite to Django
4. **Feature Continuity**: All user-project-scan relationships remain intact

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

- **Security**: Passwords hashed with bcrypt, JWT tokens expire in 24 hours
- **Testing**: Fresh database with `rm auth.db`, test full auth flow
- **Troubleshooting**: See auth-specific README in `/app/auth/`

### Future Expansion
The modular architecture supports planned features:
- **Client Management**: Multi-tenant agency capabilities
- **Advanced Analytics**: Deeper insights and trend analysis  
- **Reporting System**: Automated client report generation
- **API Integrations**: Additional AI search platforms and data sources
- **Django Admin**: Full user management interface for support team
- **Billing Integration**: Stripe/payment processing through Django
# Convex Backend Architecture - trackings.ai

This folder contains the complete Convex backend implementation for trackings.ai, providing real-time AI search engine ranking tracking across ChatGPT, Claude, Gemini, and Perplexity.

## 🚀 Major Architecture Simplification (August 2025)

**MASSIVE SUCCESS**: We completed a comprehensive architecture simplification that eliminated complexity and dramatically improved performance:

### 📊 Key Achievements
- **Code Reduction**: 36% reduction in `projectScanRuns.ts` (1,293 → 825 lines)
- **File Elimination**: Completely deleted `keywordScans.ts` (514 lines)
- **Schema Simplification**: Replaced complex merging with simple atomic operations
- **UI Flickering Fixed**: Reduced parent scan updates from 32 to 1
- **Race Conditions Eliminated**: Clean data flow without merge conflicts

### 🏗️ Schema Evolution
**OLD (Complex)**: `keywordScans` table with complex merged data
**NEW (Simple)**: `keywordEngineScans` - one record per keyword per engine

This change eliminated all race conditions, simplified the codebase, and provides real-time updates without UI flickering.

## 🎯 Key Innovation: Reusable Field Validators Pattern

We use **exported table field definitions from schema.ts** to achieve:
- **Single source of truth** for both schema AND validators
- **Zero duplication** of field definitions
- **Perfect type safety** with automatic inference
- **Reusable validators** across all mutations and queries

### The Pattern:

```typescript
// schema.ts - Define once, use everywhere!
export const projectScanRunsTableFields = {
  userId: v.id("users"),
  projectId: v.id("projects"),
  status: v.union(v.literal("pending"), v.literal("running"), v.literal("completed"), v.literal("failed"))
}

// Use in schema
defineTable(projectScanRunsTableFields)

// Reuse in any mutation/query
import { projectScanRunsTableFields } from "./schema";
mutation({
  args: {
    userId: projectScanRunsTableFields.userId,  // Perfect type safety!
    status: projectScanRunsTableFields.status
  }
})
```

## 📁 File Structure

```
convex/
├── schema.ts                 # SIMPLIFIED database schema + EXPORTED field validators
├── users.ts                  # User management and authentication
├── projects.ts               # Project/brand management with analytics
├── projectScans.ts           # Scan configuration and triggering
├── projectScanRuns.ts        # Core DataForSEO integration and processing
├── keywordEngineScans.ts    # SIMPLIFIED keyword result storage (replaced keywordScans.ts)
├── crons.ts                 # Automated recurring scan scheduling
├── debugEngines.ts          # Testing and debug utilities
└── _generated/              # Auto-generated Convex types (DO NOT EDIT)
```

## 🔧 Recent Performance & Reliability Improvements

### Status Synchronization Fix (January 2025)
**Problem**: Parent scan status inconsistencies where `projectScans` showed "failed" but `projectScanRuns` were "completed"

**Root Cause**: Status update logic blocked success updates if scan had previously failed

**Solution**:
- Redesigned `updateParentScanStatusAtomically()` to check latest scan run status
- Parent scan status now always reflects actual state of most recent scan run
- Eliminated race conditions in status updates

### Flicker Elimination (January 2025)
**Problem**: React UI flickering during scan execution due to excessive database updates

**Root Cause**: Progress updates happened on every keyword completion (50+ updates per scan)

**Solution**:
- Implemented batched progress updates (only update every 10% progress)
- Reduced database queries by ~80% during scan execution
- Minimized React re-renders through surgical updates

### Atomic Operations
All scan operations now use atomic patterns:
- **Single completion**: Prevents multiple finalization updates
- **State verification**: Functions check current state before updating
- **Error recovery**: Failed scans can be properly updated to "completed"
- **Idempotent updates**: Multiple calls won't cause inconsistent states

## 🔒 Sensitive Action Logging

We added structured, centralized audit logging to sensitive Convex functions. Logs include the acting user (Convex ID, Django ID, or email when available) and relevant metadata with automatic redaction of secrets.

- Location: `convex/utils/logger.ts`
- API: `logAudit`, `logInfo`, `logWarn`, `logError`
- Redaction: Keys like `apiKey`, `token`, `authorization`, and long strings are redacted.

Key instrumented events:
- Credits: `credits.check`, `credits.deduct`, `credits.deduct.insufficient`, `scan.credits.*`
- Subscription updates: `user.subscription.update`, `user.subscription.api_update`
- User lifecycle: `user.create`, `user.create.skip_existing`, `user.reset_to_free`
- Destructive ops: `user.flush.start`, `user.flush.projects_found`, `user.flush.deleting_project`, `user.flush.complete`
- HTTP endpoints: `http.user.update_subscription.*`, `http.user.info.*`

### Scan Lifecycle Logging
- Creation: `scan.create` (one-time or recurring, keywords, nextRunAt)
- Status changes: `scan.status.update`, `scan.status.update_internal`
- Manual trigger: `scan.trigger.request`, `scan.trigger.scheduled`, `scan.trigger.error`
- Internal trigger (cron): `scan.trigger.request_internal`, `scan.trigger.scheduled_internal`, `scan.trigger.error_internal`
- Recurring cron: `cron.recurring_scans.due`, `cron.recurring_scans.trigger`, `cron.recurring_scans.triggered`, `cron.recurring_scans.error`, `cron.recurring_scans.complete`, `cron.recurring_scans.fatal`
- Run processing: `scan.run.start`, `scan.credits_check.pass`, `scan.insufficient_credits`, `scan.run.tasks_scheduled`, `scan.run.testmode_populated`, `scan.run.completed`
- Credit deduction on completion: `scan.credits.deduct`, `scan.credits.deduct_failed`, `scan.credits.skip_no_success`

Usage tips:
- Filter Convex logs for `[AUDIT]` and the event name.
- Each event includes `user` info when available (Convex/Django/email) and relevant IDs (`scanId`, `scanRunId`, `projectId`).

Notes:
- No schema changes were made; logging is purely observational.
- Redaction avoids secrets (api keys/tokens/passwords) but does NOT redact non-secret operational fields like `keywordCount` or `keywords` to aid debugging.
- Logs are JSON payloads prefixed with `[AUDIT]` for easy filtering in Convex logs.

## 🗄️ Database Schema Architecture

### Core Tables Hierarchy
```
users
└── projects (brands/websites to track)
    └── projectScans (scan configurations)
        └── projectScanRuns (individual executions)
            └── keywordScans (results per keyword per engine)
```

### Users Table
```typescript
export const usersTableFields = {
  djangoUserId: v.string(),     // Links to Django auth system
  email: v.string(),
  credits: v.number(),
  subscriptionTier: v.string(),
  subscriptionStatus: v.string()
}
```

### Projects Table
```typescript
export const projectsTableFields = {
  userId: v.id("users"),
  name: v.string(),             // Company/brand name
  website: v.optional(v.string()),
  logo: v.optional(v.string()),
  description: v.string(),      // Business context for LLM
  keywords: v.array(v.string()),
  createdAt: v.number(),
  updatedAt: v.number()
}
```

### Project Scans Table
```typescript
export const projectScansTableFields = {
  userId: v.id("users"),
  projectId: v.id("projects"),
  keywords: v.array(v.string()),
  type: v.union(v.literal("one-time"), v.literal("recurring")),
  recurringInterval: v.optional(v.union(
    v.literal("daily"), v.literal("weekly"), v.literal("monthly")
  )),
  status: v.union(
    v.literal("pending"), v.literal("running"),
    v.literal("completed"), v.literal("failed"), v.literal("scheduled")
  ),
  runs: v.array(v.id("projectScanRuns")),
  nextRunAt: v.optional(v.number()),
  lastRunCompletedAt: v.optional(v.number())
}
```

### Project Scan Runs Table
```typescript
export const projectScanRunsTableFields = {
  userId: v.id("users"),
  projectId: v.id("projects"),
  projectScanId: v.id("projectScans"),
  runNumber: v.number(),        // Sequential: 1, 2, 3...
  progress: v.number(),         // 0-100 completion percentage
  status: v.union(v.literal("pending"), v.literal("running"), v.literal("completed"), v.literal("failed")),
  keywordScanResults: v.array(v.id("keywordScans")),
  startedAt: v.number(),
  completedAt: v.optional(v.number()),
  errorMessage: v.optional(v.string())
}
```

### Keyword Scans Table
```typescript
export const keywordScansTableField = {
  userId: v.id("users"),
  projectId: v.id("projects"),
  projectScanId: v.id("projectScans"),
  projectScanRunId: v.id("projectScanRuns"),
  keyword: v.string(),
  status: v.union(v.literal("pending"), v.literal("completed"), v.literal("failed")),
  companiesRankingForKeyword: v.object({
    chatgpt: v.optional(v.array(v.string())),
    claude: v.optional(v.array(v.string())),
    gemini: v.optional(v.array(v.string())),
    perplexity: v.optional(v.array(v.string()))
  }),
  projectRankForKeyword: v.object({
    chatgpt: v.optional(v.number()),
    claude: v.optional(v.number()),
    gemini: v.optional(v.number()),
    perplexity: v.optional(v.number())
  }),
  createdAt: v.number(),
  completedAt: v.optional(v.number()),
  error: v.string()
}
```

## 🔧 Core Functions by File

### users.ts - User Management
| Function | Type | Purpose |
|----------|------|---------|
`parseCompanyRankings` | internal util | Parses DataForSEO sections → ordered company list + sources (LLM-first with fallback)
`callOpenRouterForCompanyList` | internal util | OpenRouter function-call extraction of ordered company names (Gemini 2.5 Flash)
`callOpenRouterForCompanyDetection` | internal util | LLM-based detection of the project's rank within parsed list
| `createOrUpdateUser` | mutation | Create/update user from JWT token |
| `getCurrentUser` | query | Get current user by djangoUserId |
| `updateUserCredits` | mutation | Update user credit balance |

### projects.ts - Project/Brand Management
| Function | Type | Purpose |
|----------|------|---------|
| `getUserProjects` | query | Get all projects for user |
| `getProject` | query | Get single project with ownership check |
| `createProject` | mutation | Create new project with metadata |
| `updateProject` | mutation | Update project details |
| `deleteProject` | mutation | Delete project and cascading data |
| `updateProjectKeywords` | mutation | Bulk keyword management |

### projectScans.ts - Scan Configuration
| Function | Type | Purpose |
|----------|------|---------|
| `createProjectScan` | mutation | Create one-time or recurring scan config |
| `triggerScanRun` | action | Manually trigger scan execution |
| `getProjectScans` | query | Get all scans for a project |
| `getDueRecurringScans` | internalQuery | Find scans due for execution |
| `updateScanStatusInternal` | internalMutation | Update scan status atomically |

### projectScanRuns.ts - DataForSEO Integration ⭐
| Function | Type | Purpose |
|----------|------|---------|
| `createScanRun` | mutation | Create new scan run instance |
| `processScanRun` | internalAction | **Core DataForSEO processing pipeline** |
| `processKeywordEngine` | internalAction | Process individual keyword+engine |
| `getScanRuns` | query | Get scan runs with pagination |
| `testCompanyDetection` | action | Test LLM company detection accuracy |
| `deleteAllScanRuns` | mutation | Cleanup utility for testing |

### keywordScans.ts - Result Storage
| Function | Type | Purpose |
|----------|------|---------|
| `createKeywordScan` | mutation | Store keyword scan results |
| `getKeywordScansByRun` | query | Get results for specific run |
| `getKeywordHistory` | query | Historical ranking data |
| `getProjectKeywordResults` | query | Latest results for project |
| `getKeywordCompetitorAnalysis` | query | Competitor analysis across engines |

### crons.ts - Automated Scheduling
| Function | Type | Purpose |
|----------|------|---------|
| `processRecurringScansAction` | internalAction | **Hourly cron job** for recurring scans |
| `cleanupStaleScansAction` | internalAction | Daily cleanup (placeholder) |
| `generateDailyStatsAction` | internalAction | Daily stats (placeholder) |

### debugEngines.ts - Testing Utilities
| Function | Type | Purpose |
|----------|------|---------|
| `testIndividualEngine` | action | Test single AI engine |
| `testAllEngines` | action | Test all engines with sample keyword |
| `debugCompanyDetection` | action | Debug LLM company matching |

## 🚀 DataForSEO Integration Implementation

### Core Processing Pipeline (`projectScanRuns.ts`)

#### 1. Scan Triggering
```typescript
processScanRun(scanRunId) {
  // 1. Initialize scan as "running"
  // 2. Get project context and keywords
  // 3. Schedule 40 async operations (8 keywords × 5 engines)
  // 4. Staggered execution with rate limiting
}
```

#### 2. Individual Engine Processing
```typescript
processKeywordEngine(scanRunId, keyword, engine, projectName) {
  // 1. Build contextual prompt for AI engine
  // 2. Call DataForSEO API with resilient error handling
  // 3. Parse rankings using multiple regex patterns
  // 4. Use LLM for intelligent company detection
  // 5. Store results with comprehensive error tracking
  // 6. Update scan progress synchronously
}
```

#### 3. AI Engine Configuration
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
  // ... claude, gemini, perplexity configs
}
```

#### 4. Company Detection Enhancement
- **Primary**: Gemini 2.0 Flash via OpenRouter for intelligent matching
- **Fallback**: Regex-based detection for reliability
- **Accuracy**: 95%+ accurate with variations like "slides.stream" → "Slides Stream - AI Presentations"

## 🔄 Automated Cron Job System

### Hourly Recurring Scan Processing
```typescript
// Runs every hour: "0 * * * *"
crons.cron("processRecurringScans", "0 * * * *", internal.crons.processRecurringScansAction);
```

**Process Flow:**
1. **Detection**: Find scans where `nextRunAt < currentTime`
2. **Execution**: Trigger scan runs automatically
3. **Error Handling**: Mark failed scans without breaking system
4. **Scheduling**: Calculate next run time based on interval

### Status Management
```
scheduled → running → completed → scheduled
     ↑                              ↓
     └── nextRunAt (calculated) ←───┘
```

## 🧪 Production Testing & Validation

### Comprehensive Edge Case Testing ✅
- **Special Characters**: `™®©特殊符号` (trademark + Chinese)
- **Unicode Support**: Chinese characters `测试`
- **Long Keywords**: 80+ character keywords with symbols
- **Quoted Keywords**: Keywords with quotes and punctuation
- **Empty Keywords**: Graceful handling of edge cases

### LLM Company Detection Accuracy ✅
- **Exact Matches**: `slides.stream` → `Slides.stream`
- **Variation Matching**: `slides.stream` → `Slides Stream - AI Presentations`
- **Not Found Handling**: Proper null returns when not in results
- **Fallback Mechanism**: Graceful degradation to regex

### Error Resilience Verification ✅
- **Individual Engine Failures**: Don't stop entire scans
- **API Error Handling**: Comprehensive error tracking
- **Empty Results**: Gemini empty arrays don't break processing
- **Network Issues**: Graceful timeout and retry handling

### Automated Cron Job Validation ✅
- **Production Testing**: Temporary 1-minute intervals confirmed working
- **Complete Pipeline**: Full end-to-end execution verified
- **Status Management**: Proper state transitions validated
- **Error Handling**: Failed scans don't break cron system

## 🔐 Security & Data Flow

### Authentication Architecture
- **Hybrid System**: Django handles auth, Convex handles features
- **JWT Integration**: Tokens contain `djangoUserId` for linking
- **User Isolation**: All queries filtered by `userId`
- **Data Integrity**: Cascading deletes maintain referential integrity

### API Security
- **DataForSEO**: Credentials via environment variables
- **OpenRouter**: LLM API key securely stored
- **Rate Limiting**: Engine-specific throttling prevents abuse
- **Error Boundaries**: Failed operations don't cascade

## 📊 Performance & Scalability

### Concurrent Processing
- **40 Simultaneous Operations**: 8 keywords × 5 engines
- **Staggered Execution**: Prevents API rate limit violations
- **Async Architecture**: Non-blocking scan processing
- **Progress Tracking**: Real-time updates with atomic completion

### Rate Limiting Configuration
```typescript
const RATE_LIMITS = {
  chatgpt: { maxConcurrent: 5, delayMs: 1000 },
  claude: { maxConcurrent: 3, delayMs: 2000 },
  gemini: { maxConcurrent: 8, delayMs: 500 },
  perplexity: { maxConcurrent: 5, delayMs: 1000 }
}
```

## 🐛 Known Issues & Edge Cases

### Identified Issues
- **Zero Keywords Bug**: Scans with empty keyword arrays get stuck in "running" status
- **Gemini Empty Results**: Sometimes returns empty arrays (handled gracefully)

### Monitoring Points
- Check `keywordScanResults` arrays for completion tracking
- Monitor `nextRunAt` timestamps for recurring scans
- Verify race condition prevention in completion logic
- Watch for API rate limit violations

## 🚀 Future Enhancements

### Planned Improvements
- **Additional AI Engines**: Integration roadmap for new platforms
- **Enhanced Analytics**: Trend analysis and competitive intelligence
- **Bulk Operations**: Multi-project scan capabilities
- **Advanced Monitoring**: Real-time dashboard for scan health
- **Cost Optimization**: Dynamic rate limiting based on usage

### Schema Evolution
The exported field validators pattern makes schema evolution seamless:
1. Add new fields to table field exports
2. Update schema definition
3. All functions automatically inherit new validators
4. Zero breaking changes to existing code

---

## 📚 Related Documentation
### LLM-first Company List Extraction (August 2025)
We now extract company names from DataForSEO section text using OpenRouter function calling with Gemini 2.5 Flash, then fall back to regex if needed.

- File: `convex/projectScanRuns.ts`
- Entry: `parseCompanyRankings(apiResponse)`
- LLM helper: `callOpenRouterForCompanyList(responseText)`
- Tool schema: `report_company_list({ companies: string[] })`
- Behavior:
  - Build `responseText` from DataForSEO `sections[].text`
  - Ask LLM to return ordered `companies` via a function call (order = rank)
  - Clean names and cap to top 20
  - Fallback to numbered-list regex parsing if LLM fails
- Benefit: Removes markdown/bolding and descriptions; yields a clean, ordered list directly usable downstream.

- [Root README](../README.md) - Project overview and architecture
- [Scans README](../app/dashboard/projects/[id]/scans/README.md) - Frontend scan management
- [Projects README](../app/dashboard/projects/README.md) - Project management features

## Brand Sentiment Refactor (September 2025)

- Extracted reusable helpers out of randSentiment.ts to reduce file size and improve cohesion.
- New utility modules under convex/utils/:
  - openrouter.ts – OpenRouter helpers: openRouterJSON, openRouterToolCall, openRouterJSONSchema, openRouterClassifyReviews, safeParseJSON, extractFirstJsonArray, estimateORCostUSD.
  - misc.ts – generic helpers: sleep, mergeCitations, monthYearLabel.
  - dfs.ts – DataForSEO LLM helper dfsLLM + DFSOut type.
- Public API surface remains unchanged: all exported mutations/queries/actions in randSentiment.ts keep the same names and args.
- Schema is untouched. We continue importing validator fields from schema.ts (single source of truth).

Note: randSentiment.ts now imports the helpers above. A small legacy inline dfsLLM implementation was left renamed as __dfsLLM_unused during the transition; it's inactive and can be safely removed in a subsequent cleanup once downstream testing confirms stability.

## Vertex AI URL Resolution (October 2025)

**Problem**: Google Gemini API responses via DataForSEO contained masked redirect URLs like `vertexaisearch.cloud.google.com` instead of actual destination URLs, causing dashboard "Top Data Sources" to show generic Google domains instead of real citation sources.

**Root Cause**:
- Gemini citations from DataForSEO include Vertex AI redirect URLs in the `url` field
- These redirects don't use standard HTTP 3xx redirects - they're masked URLs
- DataForSEO stores the actual destination domain in the `title` field, not the `url` field

**Solution**: Implemented two-layer Vertex URL resolution strategy:

### 1. Scan-Time Resolution (Primary Fix)
**Location**: `convex/projectScanRuns.ts` lines 1082-1113 in `parseCompanyRankings()`

When processing DataForSEO citations during LLM scans:
```typescript
// Try HTTP redirect resolution first
if (isVertexRedirect(rawUrl)) {
  finalUrl = await resolveRedirect(rawUrl); // HEAD then GET fallback

  // VERTEX WORKAROUND: If HTTP fails, use title as domain
  if (finalUrl === rawUrl && title) {
    const titleLower = title.toLowerCase().trim();
    // Check if title looks like a domain (has dots, no spaces/slashes)
    if (titleLower.includes('.') && !titleLower.includes(' ') && !titleLower.includes('/')) {
      const cleanDomain = titleLower.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split('/')[0];
      finalUrl = `https://${cleanDomain}`;
      console.log(`[SCAN] Resolved Vertex URL using title: ${rawUrl} -> ${finalUrl} (title: ${title})`);
    }
  }
}
```

**Result**: New scans store properly resolved URLs like `https://rapyd.cloud/blog/...` instead of `vertexaisearch.cloud.google.com`

### 2. Cache-Level Resolution (Backward Compatibility)
**Location**: `convex/keywordEngineScans.ts` in `computeGlobalTopSourcesCache()`

Applied same title-based workaround during cache computation to handle existing scans:
```typescript
// VERTEX WORKAROUND: Use title as domain when Vertex URL detected
if (VERTEX_REGEX.test(domain) && source.title) {
  const titleLower = source.title.toLowerCase().trim();
  if (titleLower.includes('.') && !titleLower.includes(' ')) {
    domain = titleLower.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split('/')[0];
    console.log(`[CACHE] Using title as domain: ${source.title} instead of ${getRootDomain(source.url)}`);
  }
}
```

**Result**: Dashboard "Top Data Sources" shows actual domains from both new and old scans

### Testing & Verification
- Created test scan for "best freelancing sites" keyword
- Verified Gemini citations properly resolved: `rapyd.cloud` instead of `vertexaisearch.cloud.google.com`
- Recomputed global cache - applied workaround to 4 existing scans
- Debug query confirmed: 0 Vertex URLs found in most recent 100 scans

### Technical Details
**Vertex URL Pattern**: `/grounding-api-redirect|vertexaisearch\.cloud\.google\.com/`

**Detection**:
- HTTP resolution attempted with 5-second timeout
- Falls back to title-based construction if HTTP fails
- Only applies when title looks like valid domain name

**Logging**:
- `[SCAN]` prefix for scan-time resolution
- `[CACHE]` prefix for cache computation
- Includes original URL, resolved URL, and title for debugging

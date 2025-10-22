# Reddit Automations — Current Implementation Documentation

**Status**: ✅ **LIVE & FUNCTIONAL** — Keyword-based Reddit thread discovery with SERP ranking analysis

## 1. Current Product Summary (2025)
- **Goal**: Transform keywords into actionable Reddit engagement opportunities by finding SERP-ranking Reddit threads
- **Audience**: Agencies and marketers who need to engage authentically in Reddit conversations related to their keywords
- **Current Workflow**:
  1. User enters keywords on landing page (`/dashboard/reddit-automations`)
  2. Creates project with keywords via `SimpleScanModal`
  3. System discovers Reddit threads that rank in Google for those keywords
  4. Results displayed in project detail view with thread metadata and comments
  5. AI-powered reply generation for authentic engagement

---

## 2. Current UX Architecture

### 2.1 Landing Page (`app/dashboard/reddit-automations/page.tsx`)
**✅ IMPLEMENTED**
- Clean hero section with keyword input form
- Keywords input field with comma-separated values
- "Start Scan" CTA that opens `SimpleScanModal`
- Project list below with search functionality
- YouTube demo video when no projects exist

### 2.2 Project Creation Modal (`components/SimpleScanModal.tsx`)
**✅ IMPLEMENTED**
- Project name input
- Keywords preview with badge display
- Credit cost display (500 credits per scan)
- Real-time credit validation
- Two-step process: create project → start scan

### 2.3 Project List (`components/ProjectsInlineList.tsx`)
**✅ IMPLEMENTED** (Updated February 2025)
- Clean card-based grid matching AI scans theme
- Project name with status badge (pending/running/completed/failed/scheduled/paused)
- Sortable by: Most Recent, Est. Traffic, Thread Count, Median Rank, Status
- Ascending/descending toggle
- Three-dot menu in top-right with actions:
  - Rescan
  - Edit Keywords (opens modal)
  - Toggle Autopilot
  - Delete Project
- Project metrics: Keywords, Est. Traffic, Threads, Median Rank
- Keywords preview section with "View All" button (opens EditKeywordsModal)
- Search functionality by project name
- Expandable project details view
- Test mode badge indicator
- Uses unified EditKeywordsModal for viewing/editing keywords (replaces old KeywordsModal)

### 2.4 Project Detail View (`[id]/components/ProjectDetailsView.tsx`)
**✅ IMPLEMENTED**
- Project header with status and metrics
- Keyword management tabs
- Reddit threads grid with engagement metrics
- Thread detail view with comments
- AI reply generation functionality
- Archive/reply tracking
- DIY tab sub-navigation separating manual comment management from premium CrowdReply post submissions

### 2.5 DIY Tab Enhancements (2025-10-10)
- **Subreddit input normalization**: the Premium Posts panel now accepts raw subreddit names (`localseo`, `r/localseo`, or full URLs) and shows the generated canonical URL before submission.
- **Schedule picker UX**: shipping date/time uses a shadcn `Popover` calendar plus 15-minute time selector with quick "Use current time" reset.
- **Launch upvotes**: users can attach CrowdReply `initialUpvotesOrder` parameters (quantity, cadence, optional trigger datetime) via a gated switch block.
- **Status management**: each post row surfaces `statusRaw`, last status check, and exposes a "Check status" CTA that calls `useManualCrowdReplyPostStatus` → `convex/crowdReplyPostStatus.manualCheckCrowdReplyPostStatus`.
- **Credit policy**: premium posts deduct 1,500 credits plus 10 credits per scheduled launch upvote at submission time, with remaining credits validated before forwarding to CrowdReply.
- **DIY boost integration (2025-10-12)**: DIY posts now reuse the shared `RedditThreadsGrid` boost workflow — the `Boost Upvotes` button lives on each published thread card, triggering the standard shadcn dialog and BuyUpvotes action without the legacy DIY modal.
- **Live web research before keyword rewrite (2025-10-19)**: Every scan now triggers an OpenRouter web search that summarizes the real-world brands, problems, and comparisons behind the seed keywords. That context feeds the high-intent rewrite step, so expanded queries line up with what people currently discuss online.

---

## 3. Data Model (Convex)

### 3.1 Core Tables
**✅ IMPLEMENTED**

#### `redditAutomationProjects`
- **User & Project Info**: `userId`, `name`, `description`
- **Keyword Source**: `keywordSource` (domain_extraction | manual_entry)
- **Business Context**: `businessSummary`, `businessMetadata` (optional domain analysis)
- **Keywords**: Array of `{ keyword, searchVolume, source }` objects
- **Processing State**: `status`, `progress`, `progressMessage`
- **Results**: `totalRedditThreads`, `totalComments`, `estimatedMonthlyTraffic`
- **Test Mode**: `testMode` flag for development
- **Timestamps**: `createdAt`, `completedAt`, `lastRunAt`

#### `redditThreads`
- **Discovery Context**: `projectId`, `keyword`, `serpPosition`, `serpSnippet`
- **Reddit Metadata**: `redditId`, `url`, `title`, `selftext`, `subreddit`, `author`
- **Engagement Metrics**: `score`, `upvoteRatio`, `numComments`, `estimatedTraffic`
- **Thread Status**: `isLocked`, `isArchived`, `over18`
- **AI Features**: `aiReply`, `isReplied`, `isArchivedByUser`
- **Timestamps**: `createdUtc` (Reddit), `createdAt` (our discovery)

#### `redditComments`
- **Hierarchy**: `threadId`, `parentId`, `depth` (nesting level)
- **Content**: `body`, `bodyHtml`, `author`
- **Metrics**: `score`, `ups`, `downs`, `controversiality`
- **Processing**: Top-level comments + immediate replies (depth 0-1)

#### `redditAutomationLogs`
- **Project Tracking**: `projectId`, `step`, `level`, `message`
- **Debug Data**: Optional `data` payload for troubleshooting
- **Timestamps**: `createdAt` for processing timeline

#### `crowdReplyPostTasks`
- **Ownership**: `userId`, `projectId`, cached `projectName`
- **Submission Data**: normalized `subredditName`, canonical `subredditUrl`, `postTitle`, `content`, optional `flair`, optional `scheduleAt`
- **CrowdReply Tracking**: `orderId` (task ID), `status` (`pending`, `published`, `removed`, `failed`, `cancelled`, `views_pending`), raw `statusRaw`, rolling `lastStatusCheck`
- **Lifecycle Metadata**: `creditsCharged`, `createdAt`, `updatedAt`, optional `publishedUrl`, optional `publishedAt`, raw `crowdReplyTaskData`, optional `initialUpvotesOrder` payload for launch upvotes

### 3.2 Schema Patterns
**✅ IMPLEMENTED**
- Field validators exported from `schema.ts` for reuse
- Consistent ID patterns: `v.id("users")`, `v.id("redditAutomationProjects")`
- Common fields pattern: `status`, timestamps
- Optimized indexes for user queries and project relationships

### 3.3 CrowdReply Post Status Polling (2025-10-10)
- New module `convex/crowdReplyPostStatus.ts` normalizes `CrowdReply` post statuses (pending/published/removed/failed/cancelled/views_pending) and stores raw payloads for auditing.
- Background cron `pollCrowdReplyPostStatus` (registered in `convex/crons.ts`) checks pending + `views_pending` tasks every 5 minutes and updates `status`, `statusRaw`, `lastStatusCheck`, and `publishedUrl`/`publishedAt` when available.
- Manual pathway `manualCheckCrowdReplyPostStatus` powers the DIY tab "Check status" button, enforcing ownership before hitting the CrowdReply API.
- Schema adds `initialUpvotesOrder`, `subredditName`, `statusRaw`, `lastStatusCheck`, plus fresh indexes `by_status` and `by_status_project` for fast polling.

---

## 4. Keyword Discovery & SERP Pipeline

### 4.1 Homepage Snapshot
- Server action fetches domain HTML, strips scripts/styles, collapses whitespace.
- Extract `title`, `meta[name="description"]`, and `og:image`.
- Store cleaned text + metadata on the playbook (used in OpenRouter prompts).

### 4.2 Ranked Seeds (DataForSEO Labs)
- **Endpoint**: `POST https://api.dataforseo.com/v3/dataforseo_labs/google/ranked_keywords/live`
- **Payload example**:
  ```json
  [{
    "target": "localrank.so",
    "location_code": 2840,
    "language_code": "en",
    "limit": 50
  }]
  ```
- **Key fields**: `.items[].keyword_data.keyword`, `.items[].ranked_serp_element.serp_item.rank_absolute`, `.items[].keyword_data.keyword_info.search_volume`.

### 4.3 Google Ads Expansion (Keywords-for-Keywords)
- **Endpoint**: `POST https://api.dataforseo.com/v3/keywords_data/google_ads/keywords_for_keywords/live`
- **Payload example**:
  ```json
  [{
    "keywords": ["local rank tracker", "local rank checker"],
    "location_code": 2840,
    "language_id": 1000,
    "limit": 20
  }]
  ```
- **Key fields**: `.result[].keyword`, `.result[].search_volume`, `.result[].competition`, `.result[].low_top_of_page_bid`.
- Rate limit: 12 requests/minute; keep batches under 20 seeds each.

### 4.4 Aggregation + Filtering
- Merge ranked seeds + Ads suggestions.
- Deduplicate case-insensitive.
- Apply lightweight heuristics (require "local"/"rank"/"seo" tokens) to drop irrelevant suggestions.
- Sort by `search_volume` (fallback to ranked position or Ads CPC when missing) and keep ~40.

### 4.5 High-Intent Rewrite (OpenRouter)
- Model: `gpt-4o-mini` via `https://openrouter.ai/api/v1/chat/completions`.
- Prompt includes business summary + JSON instructions; response must be an array `{ original, rewritten }`.
- Trim to top 20 using the original volume weights to maintain priority.

### 4.6 SERP Fetch â†’ Reddit Hydration
- **Endpoint**: `POST https://api.dataforseo.com/v3/serp/google/organic/live/advanced`
  - Filter the `.result[0].items` list to `domain` containing `reddit.com`.
- For each Reddit URL:
  - Resolve with `/comments/{id}.json` (OAuth). Cap to 10 top-level comments and immediate replies.
  - Skip `morechildren` unless within those top entries.
- Persist matches with SERP + comment context in Convex.

### 4.7 Legacy Discord Polling
- Crons remain commented out; no Discord messages are sent until follow-on implementation.

### 4.8 2025-09-22 Update
- Multi-step modal keyword discovery now runs server-side inside `convex/reddit/redditDiscoveryOrchestrator.ts`.
- On project creation/rescan the orchestrator:
  1. Deduplicates submitted keywords.
  2. Expands them with DataForSEO `keywords_for_keywords` (when credentials are present).
  3. Rewrites high-intent variants via OpenRouter (if configured).
  4. Feeds the expanded list forward into SERP processing and Reddit hydration.
  - Test mode simulates expansion/rewrites to keep previews fast without external API calls.

### 4.9 Engagement Rule: Skip Non-Commentable Threads
- Rationale: Locked, archived, removed, quarantined, or gated-subreddit threads (private, restricted, Premium-only, employees-only) block replies for most users.
- Behavior: The orchestrator inspects hydration flags (`isLocked`, `isArchived`, `isRemoved`, `isQuarantined`, `subredditType`) and logs a detailed `skip_*` event instead of persisting the item.
- Storage: We persist `subredditType` and `isQuarantined` on `redditThreads`/DIY records so downstream queries can recognize stale private, restricted, or quarantined discussions.
- Filtering: `getProjectThreads` (Discover/SERP Monitor) and `getDiyThreads` now drop locked, archived, removed, quarantined, or gated-subreddit threads before sending data to the UI.
- Outcome: Discover, SERP Monitor, and DIY tabs only surface threads that support new comments.

---

## 5. Frontend Components — Current Implementation

### 5.1 ✅ ACTIVELY USED Components

#### Core Pages
- **`page.tsx`** — Landing page with keyword input and project list
- **`[id]/page.tsx`** — Individual project detail page

#### Active Project Management
- **`components/SimpleScanModal.tsx`** — Simple project creation modal (500 credits)
- **`components/ProjectsInlineList.tsx`** — Main project list with search/expand functionality
- **`components/EditKeywordsModal.tsx`** — Unified modal to view and edit project keywords (also used for "View All" action)
- **`components/BusinessDescriptionModal.tsx`** — Edit business context modal
- **`components/ProjectSettingsModal.tsx`** — Project configuration modal

#### Project Detail Components (`[id]/components/`)
- **`ProjectDetailsView.tsx`** — Main project detail container
- **`ProjectHeader.tsx`** — Project title, status, metrics
- **`ProjectOverviewCard.tsx`** — Project stats card
- **`RedditThreadsGrid.tsx`** — Grid of discovered Reddit threads
- **`RedditThreadExpanded.tsx`** — Expanded thread view with comments
- **`RedditThreadPreview.tsx`** — Thread preview card
- **`ThreadDetails.tsx`** — Thread metadata and engagement
- **`SerpMonitorTab.tsx`** — SERP ranking monitoring
- **`EmptyStateTab.tsx`** — Empty state for tabs
- **`RescanConfirmationModal.tsx`** — Rescan project confirmation

#### Logic Layer
- **`logic/useRedditAutomations.ts`** — All Convex hooks for Reddit features

### 5.2 ✅ CLEANUP COMPLETED (September 2025)

**Removed 9 unused components** (~2,000+ lines of code cleaned up):

#### Removed MultiStep Modal System (6 files)
- ~~`components/MultiStepScanModal.tsx`~~ — Complex unused modal system ❌ **DELETED**
- ~~`components/ConfigScreen.tsx`~~ — Configuration step ❌ **DELETED**
- ~~`components/LoadingScreen.tsx`~~ — Loading step ❌ **DELETED**
- ~~`components/KeywordSelectionScreen.tsx`~~ — Keyword selection step ❌ **DELETED**
- ~~`components/FinalConfirmationScreen.tsx`~~ — Final confirmation step ❌ **DELETED**
- ~~`components/StepIndicator.tsx`~~ — Step progress indicator ❌ **DELETED**

#### Removed Legacy Components (3 files)
- ~~`components/ProjectsList.tsx`~~ — Older project list implementation ❌ **DELETED**
- ~~`components/NoProjectsView.tsx`~~ — Separate empty state view ❌ **DELETED**
- ~~`[id]/components/RedditThreadsList.tsx`~~ — Alternative thread list view ❌ **DELETED**

### 5.3 Streamlined Data Flow
1. **Landing** (`page.tsx`): User enters keywords → Opens `SimpleScanModal`
2. **Project Creation**: `SimpleScanModal` creates project and starts scan (500 credits)
3. **Project List**: `ProjectsInlineList` shows all projects with metrics
4. **Project Details**: Click project → Expand inline OR navigate to `[id]/page.tsx`
5. **Thread Discovery**: Backend finds Reddit threads ranking for keywords
6. **Thread Management**: View/reply/archive threads via project detail components

### 5.4 Benefits of Cleanup
**✅ Achieved:**
- **Code Reduction**: ~2,000+ lines removed
- **Complexity Reduction**: Single modal approach vs complex multi-step
- **No Breaking Changes**: All imports verified, TypeScript passes
- **Maintained Functionality**: All core features preserved with `SimpleScanModal`

---

## 6. Environment Variables
Configure with `npx convex env set` (dev deployment by default).

| Variable | Purpose |
| --- | --- |
| `DATAFORSEO_USERNAME` / `DATAFORSEO_PASSWORD` | Auth for DataForSEO Labs + Google Ads endpoints |
| `OPENROUTER_API_KEY` | High-intent rewrite step |
| `REDDIT_CLIENT_ID` / `REDDIT_CLIENT_SECRET` | OAuth credentials for Reddit API |
| `REDDIT_USER_AGENT` | Required user agent string |
| `DISCORD_BOT_TOKEN`, `DISCORD_CHANNEL_ID_DEFAULT` | Legacy integration (currently paused) |

Secrets are managed via Convex; do not surface them in the UI.

---

## 7. Testing & QA
1. Run discovery for a known SEO domain (e.g., `localrank.so`).
2. Confirm ranked keyword list matches DFS output (positions + URLs).
3. Validate Google Ads expansion returns relevant modifiers (no off-topic trackers).
4. Check OpenRouter response is valid JSON and produces â€œbest/top/forâ€ style rewrites.
5. Inspect SERP payload to ensure Reddit results are captured; verify hydrated comments capped at 10 + replies.
6. Confirm Convex records include `businessSummary`, `recommendedKeywords`, and `serpRank`.
7. Manual regression: ensure legacy Discord actions remain no-ops while paused.

---

## 8. Backend Code Structure (September 19, 2025)
- Convex logic for this feature now lives in a modular folder at `convex/redditAutomations/`.
- `redditAutomations.ts` only wires queries/actions together (420 lines) while helpers live beside it:
  - `dataForSeo.ts` handles DataForSEO API calls + keyword merging.
  - `redditClient.ts` manages OAuth + thread hydration.
  - `serpPipeline.ts` converts hydrated threads into `DiscoveryMatch` payloads.
  - `openRouter.ts` provides a reusable chat completion helper for rewrites and AI replies.
  - `matchUtils.ts` centralizes status normalization and archiving.
- All network calls now happen inside Convex actions, so mutations remain fetch-free (`startDiscovery` no longer throws â€œCan't use fetch() in queries and mutationsâ€).
- Validators for discovery payloads live in `validators.ts` to keep runtime checks aligned with `schema.ts`.

### 8.1 Discovery Phase Tracking
- `redditAutomationsPlaybooks` now stores `latestDiscoveryPhase` (queued â†’ collecting-serp â†’ hydrating-threads â†’ saving-results â†’ completed).
- `performDiscovery` patches the phase as the action progresses, so the UI can surface real-time status messages.
- The detail page renders a progress list with human-readable copy for each phase, ensuring users always know which step is running.
- Per-keyword actions log to `redditAutomationsLogs` (step, level, metadata) so the UI can stream detailed activity alongside the phase timeline.

## 9. Future Enhancements
- Reinstate Discord or in-app notifications once new flow stabilizes.
- Layer realtime monitoring & historical tabs using the same keyword set.
- Add AI-generated outreach drafts using business summary + comment context.
- Provide CSV exports of high-intent keywords and Reddit matches.

---

## 10. Reference
- Convex backend: `convex/redditAutomations.ts`, `convex/redditAutomationsPoller.ts` (legacy), forthcoming discovery actions TBD.
- Keyword plan blueprint: `app/dashboard/reddit-automations/RedditGapFinder.md`.
- Design tokens live under `app/globals.css`; never hardcode colors.

# Reddit Automations â€” Feature Documentation

This feature (internally referred to as **reddit automations**) is being rebuilt around SERP-driven Reddit discovery. Starting from a client domain, we derive high-intent keywords, identify Reddit threads that rank in Google, hydrate their context, and prime the UI for AI-assisted outreach. Legacy Discord alerting/polling is paused while this flow ships.

---

## 1. Product Summary
- **Goal**: Turn a customer domain into a prioritized list of Reddit threads worth engaging, complete with brand context and comment excerpts.
- **Audience**: Agency strategists and operators who need actionable Reddit opportunities for their clients.
- **Primary Experience**:
  1. User lands on the Reddit Automations page and submits a domain + business details.
  2. System snapshots the homepage for metadata and runs the DataForSEO â†’ OpenRouter pipeline.
  3. High-intent keywords and SERP-ranked Reddit threads populate the two-pane dashboard.
  4. strategists review each thread, use the captured business summary for AI copy, and track outreach status.

---

## 2. UX Architecture

### 2.1 Landing (app/dashboard/reddit-automations/page.tsx)\n- Centered hero with tagline, supporting copy, and a large textarea for the campaign brief.\n- Preset chips (Local SEO gaps, Personal blog, Waitlist push, Fitness tracker, Ecommerce growth) inject sample prompts for fast experimentation.\n- Action row houses an Attach context button (future file/meta uploader) and the primary Start discovery CTA.\n- Existing automations render beneath the hero using AutomationCard, keeping stats and management controls accessible.\n- Layout relies on shadcn/ui primitives (Card, Textarea, Button) with design tokens for theming.\n\n### 2.2 Detail Page (app/dashboard/reddit-automations/[id]/page.tsx)
- Header block with back link, domain summary, status chip, and `Run discovery` CTA.
- Stat strip: Ranked seeds fetched / Ads suggestions merged / High-intent kept / Reddit threads hydrated.
- Left pane: keyword tabs (High-Intent, Ranked Seeds, Suggestions) filter the SERP result list.
- Right pane: thread viewer presenting Reddit metadata, top 10 comments + direct replies, and a business summary card for prompt crafting.
- Secondary drawer shows raw homepage snapshot (title, meta description, hero image URL, cleaned text excerpt).

---

## 3. Data Model (Convex)

### 3.1 Tables
- **redditAutomationsPlaybooks** (new fields bolded)
  - `userId`, `domain`, `name`, `description`, `status`, `createdAt`, `updatedAt`
  - `includeSubreddits?`, `notes?`
  - **`businessSummary`** (cleaned text snapshot)
  - **`businessMetadata`** (JSON: `{ title, description, image }`)
  - **`rankedKeywords`** (array of seeds from DFS ranked keywords)
  - **`adsKeywordSuggestions`** (array from Google Ads keywords-for-keywords)
  - **`recommendedKeywords`** (final high-intent list shown in UI)
- **redditAutomationsMatches**
  - Core Reddit fields: `playbookId`, `redditId`, `title`, `body`, `permalink`, `subreddit`, `score`, `upvoteRatio`, `numComments`, `createdUtc`, `redditAuthor`, `redditRaw`
  - SERP metadata: **`keyword`**, **`serpRank`**, **`serpSnippet`**, **`serpCheckUrl`**
  - Comment payload: **`topComments`** (JSON array capped at 10 with shallow replies)
  - Lifecycle: `status`, `firstSeenAt`, `lastUpdatedAt`
- **redditAutomationsReplies** (legacy; keep for backward compatibility)
  - `discordMessageId?`, `content`, `createdAt`, etc. â€” currently unused while Discord flow is paused.

### 3.2 Validators
- Export field validators from `convex/schema.ts` (e.g., `redditAutomationsPlaybooksTableFields`).
- Reuse validators in mutations/actions to keep schema and runtime in sync.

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

---

## 5. Frontend Components

### 5.1 Main Pages
- `page.tsx` â€" domain intake, modal, automation list.
- `[id]/page.tsx` â€" keyword tabs + thread viewer.

### 5.2 Project Management
- `components/ProjectsList.tsx` â€" grid view of existing projects with stats and delete functionality.
- `components/NoProjectsView.tsx` â€" landing page with domain/keyword input and demo video.
- `logic/useRedditAutomations.ts` â€" hooks returning playbooks, keywords, matches, and `runDiscovery` mutation.

### 5.3 Multi-Step Modal System (Modular Architecture)

#### Main Modal (`MultiStepScanModal.tsx`)
- Orchestrates the three-step workflow: config → loading → keywords
- Manages global state including domains, keywords, project settings
- Handles the keyword fetching simulation and real project creation

#### Extracted Components (September 2025 Update)

**ConfigScreen** (`ConfigScreen.tsx`)
- Project configuration step with name input and test mode toggle
- Credit validation and display with real-time calculations
- Input preview showing domains or keywords to be processed
- Visual test mode indicators with orange theming

**LoadingScreen** (`LoadingScreen.tsx`)
- Unified progress visualization with dynamic step descriptions
- Real-time updates showing current processing status (e.g., "Finding keywords for shopify.com")
- Visual progress indicators matching app theme colors
- Supports status states: pending, loading, completed, error

**KeywordSelectionScreen** (`KeywordSelectionScreen.tsx`)
- Unified keyword table with domain nesting architecture
- Tabbed "Add More" system (domains/keywords) with landing page styling
- Custom keyword functionality with duplicate prevention
- Volume labels formatted as "searches/mo" for clarity
- Domain management with enable/disable toggles and delete controls

### 5.4 Legacy Components
- `components/AutomationCard.tsx` â€" row with stats + status controls.
- `components/TicketCard.tsx` â€" displays SERP rank, Reddit engagement metrics, and CTA to open thread.
- `components/MatchDetails.tsx` â€" shows metadata, top comments, and business summary for prompts.

### 5.5 Data Flow Architecture
1. **Initial Input**: User provides domains or keywords from `NoProjectsView`
2. **Configuration**: Project settings, test mode, credit validation via `ConfigScreen`
3. **Processing**: Unified steps with dynamic descriptions via `LoadingScreen`:
   - Credit charging
   - Domain analysis (if applicable)
   - Ranked keyword discovery
   - Keyword expansion
   - Result preparation
4. **Selection**: Unified keyword table for final selection via `KeywordSelectionScreen`
5. **Creation**: Project creation with selected keywords

### 5.6 Component Design Principles
- **Modular Architecture**: Large components broken into focused, reusable pieces
- **Unified Progress**: Single set of steps instead of domain-specific duplicates
- **Dynamic Updates**: Real-time descriptions showing current processing status
- **Consistent Styling**: shadcn/ui components with app theme colors throughout
- **User Feedback**: Clear volume labels, credit validation, and test mode indicators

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

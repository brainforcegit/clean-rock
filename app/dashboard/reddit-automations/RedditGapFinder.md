# Reddit Automations — Project-Based Product & Data Flow Blueprint

> Goal: Enable users to create Reddit automation projects where they can discover high-traffic keywords (via domain extraction or manual entry), surface SERP-ranked Reddit threads worth engaging, and prep the data for downstream automations/AI copy on a per-project basis.

---

## 1. End-to-End Flow (High-Level)

```mermaid
flowchart TD
    A[User creates Reddit project] --> A1{Keyword source?}
    A1 -->|Domain extraction| B[User enters domain]
    A1 -->|Manual entry| B2[User adds keywords manually]
    B --> B1[HTTP fetch homepage]
    B1 --> B2[Parse title/description/image/text]
    B2 --> C[Persist project + business context]
    B2 --> C
    C --> D[DFS Ranked Keywords]
    D --> D1{≥5 keywords?}
    D1 -->|Yes| E[Use ranked keywords as seed]
    D1 -->|No| D2[DFS Keywords for Site fallback]
    D2 --> E
    E --> F[DFS Keywords-for-Keywords expansion]
    F --> G[Clean + dedupe combined list]
    G --> H[Sort by volume & cap at ~40]
    H --> I[OpenRouter: rewrite to high-intent keywords]
    I --> J[Trim to top 20]
    J --> K[Store keywords in project]
    K --> L[DFS SERP fetch per keyword]
    L --> M[Filter SERP results where domain == reddit.com]
    M --> N[Reddit API hydrate threads]
    N --> O[Store enriched results per project]
    O --> P[Project-specific UI tabs + AI reply suggestions]
```

---

## 2. Detailed API Call Sequence

| Step | Endpoint | Payload highlights | Purpose |
| --- | --- | --- | --- |
| 0 | Project Creation | User creates Reddit automation project with name, description | Establish project container for all keywords and Reddit data. |
| 0.1 | Keyword Source Selection | User chooses: Domain extraction OR Manual keyword entry | Determine keyword discovery method for the project. |
| 1 | HTTP GET (homepage) | `https://<user-domain>`; server-side fetch (if domain extraction chosen) | Capture raw HTML for the root domain. |
| 1.1 | HTML parsing (Cheerio/Readability) | Strip tags, collapse whitespace, extract `<title>`, meta description, `og:image` | Stage business metadata + text snapshot for project storage. |
| 2 | [`POST /v3/dataforseo_labs/google/ranked_keywords/live`](https://docs.dataforseo.com/v3/dataforseo_labs-google-ranked_keywords-live/) | `target=<user-domain>`, `location_code`, `language_code`, `limit` | Returns queries where the domain already ranks, with positions and landing URLs. |
| 2.1 | [`POST /v3/keywords_data/google_ads/keywords_for_site/live`](https://docs.dataforseo.com/v3/keywords_data-google_ads-keywords_for_site-live/) | `target=<user-domain>`, `location_code`, `language_id`, optional `limit` | **FALLBACK**: Generate keyword suggestions based on site content when ranked keywords < 5 results. |
| 3 | [`POST /v3/keywords_data/google_ads/keywords_for_keywords/live`](https://docs.dataforseo.com/v3/keywords_data-google_ads-keywords_for_keywords-live/) | `keywords=[...seed]`, `location_code`, `language_id`, optional `limit` | Google Ads expansion suggestions for each seed keyword from step 2 or 2.1. |
| 4 | Merge + dedupe keywords (case-insensitive), carry volume metrics when available. | — | Create unified keyword pool rooted in ranked + closely related queries. |
| 5 | Sort descending by search volume (fallback to rank or CPC if missing), cap at ~40. | — | Prioritise the most promising candidates. |
| 6 | OpenRouter completion | Prompt with domain context + keyword list to rewrite as high-intent variants ("best", "top", "for"). | Increase likelihood of Reddit SERP results. |
| 7 | Trim AI-tailored list to top 20 (by original volume weighting). | — | Finalize the high-intent list for SERP pulls. |
| 8 | Store keywords in project | Save final keyword list to `redditAutomationProjects` table | Associate discovered keywords with the specific project. |
| 9 | [`POST /v3/serp/google/organic/live/advanced`](https://docs.dataforseo.com/v3/serp/google/organic/overview/) per keyword | `keyword=<keyword>`, location + language codes | Fetch SERP and capture organic results. |
| 10 | Filter SERP results where `domain == "reddit.com"`. | — | Build "SERP-ranked Reddit threads" dataset. |
| 11 | Reddit API hydration | `https://oauth.reddit.com/by_id/t3_<id>` or `https://oauth.reddit.com/comments/<id>.json` | Pull title, body, score, upvote ratio, comments. |
| 12 | Persist project-scoped results | Store enriched Reddit data linked to specific project | Drives project-specific realtime/historical tabs & AI prompt context. |

> Optional sanity check: run [`keyword_data/google/bulk_search_volume`](https://docs.dataforseo.com/v3/keyword_data-google-bulk_search_volume/) on the merged list if any items lack volume metrics.

### SERP + Reddit API Payload Reference

```jsonc
// DataForSEO Google Organic SERP (Live Advanced)
[
  {
    "keyword": "best local rank tracker",
    "location_code": 2840,
    "language_code": "en",
    "device": "desktop",
    "os": "windows",
    "depth": 20,
    "load_async_ai_overview": true
  }
]
```

- Response path: `tasks[0].result[0].items` → filter items where `(domain ?? "" )` contains `"reddit.com"`.
- Each hit carries `rank_group`, `title`, `url`, `snippet`, `serp_item_types`, etc.—capture at least `rank_group`, `title`, `url`, `check_url`.

```bash
# Reddit thread hydration (client-credentials)
TOKEN=$(curl -s -X POST \
  -u "$REDDIT_CLIENT_ID:$REDDIT_CLIENT_SECRET" \
  -H "User-Agent: $REDDIT_USER_AGENT" \
  -d 'grant_type=client_credentials' \
  https://www.reddit.com/api/v1/access_token | jq -r '.access_token')

curl -s \
  -H "Authorization: Bearer $TOKEN" \
  -H "User-Agent: $REDDIT_USER_AGENT" \
  https://oauth.reddit.com/r/localseo/comments/1e3psy4.json
```

- Parse `data.children` → top object is the submission; second array holds comments. Slice the first 10 comments, and for each include only direct replies (`replies.data.children` where `kind == "t1"`).

---

## 3. Data Structures & Storage

- **Convex Tables**
  - `redditAutomationProjects`: Project container with fields:
    - `name` (string): Project name
    - `description` (string): Project description
    - `domain` (string, optional): Associated domain if using domain extraction
    - `businessSummary` (string): Extracted business context from homepage
    - `businessMetadata` (JSON: `{ title, description, image }`): Homepage metadata
    - `keywords` (array): Curated keyword list (domain-extracted OR manually added)
    - `keywordSource` (enum): "domain_extraction" | "manual_entry"
    - `userId` (string): Project owner
  - `redditAutomationsMatches`: Scoped to projects with additional fields:
    - `projectId` (string): Link to specific project
    - `keyword` (string): Keyword that discovered this thread
    - `serpRank` (number): Position in SERP when discovered
    - `serpSnippet` (string): SERP snippet text
    - Existing fields: `redditRaw`, `score`, `replyCount`, etc.
- **Transient Objects**
  - `KeywordCandidate`: `{ keyword, volume, serpFeatures, sourceDomain }`
  - `SerpThread`: `{ keyword, rank, url, title, snippet }`

---

## 4. UI Flow & Concept

### User Journey Flow
```mermaid
flowchart TD
    A[User lands on Reddit Automations lander] --> B{Has existing projects?}
    B -->|No| C[Shows video + domain input form]
    B -->|Yes| D[Shows horizontal scrollable project cards]
    C --> E[User enters domains + clicks Start Scan]
    D --> F[User clicks existing project card]
    E --> G[ScanConfigModal opens]
    G --> H[User enters project name + confirms]
    H --> I[Project created + route to /reddit-automations/[id]]
    F --> I
    I --> J[Individual Project Detail View]
```

### Detailed UI Components

#### **Landing Page (/reddit-automations)**
- **No Projects State**:
  - Hero section with description
  - **Tab System**: Domains tab | Keywords tab
    - **Domains Tab**: Domain input textarea with auto-discovery explanation
    - **Keywords Tab**: Keywords input textarea with manual entry explanation
  - "Start Scan" button
  - Demo video section
- **Has Projects State**:
  - Hero section (condensed)
  - Horizontal scrollable card list of existing projects
  - "Create New Project" button (opens tab system)
  - Demo video section (below projects)

#### **ScanConfigModal Updates**
- **Project Name Input**: Required field at top of modal
- **Input Display**: Shows domains OR keywords (no heading, just list with globe icons)
- **Dynamic Credits**: Different rates for domains (50 credits) vs keywords (25 credits)
- **Test Mode Toggle**: Positioned in top right of header
- **Validation**: Button disabled if project name is empty
- **Flow**: On confirm → create project → route to `/reddit-automations/[projectId]`

#### **Individual Project View (/reddit-automations/[id])**
- **Project Header**: Name, description, domain info, keyword count
- **Keyword Management**: View/edit project keywords, add more manually
- **Tabs**:
  - *SERP Ranked*: threads from DFS SERP API + Reddit hydration for this project's keywords
  - *Realtime*: live Reddit monitoring filtered by project keywords/subreddits
  - *Historical*: past matches for this specific project
- **AI Comment Pane**: Project-scoped prompt template pulls thread content, project business context

#### **Project Cards (Horizontal Scroll)**
- **Card Design**: Show project name, domain, keyword count, recent activity
- **Scrollable Layout**: Horizontal row with smooth scrolling
- **Click Action**: Navigate to individual project view
- **Add New Card**: "+" card at end to create new project

---

## 5. Logging & Progress Indicators

### **Comprehensive User Visibility**
The Reddit Automations feature must provide full transparency into every step of the process with real-time progress indicators and detailed logging.

#### **Project Creation Progress**
- **Project Setup**: Visual indicator when creating project record
- **Domain Analysis**: Progress bar for homepage fetching and parsing
- **Business Context Extraction**: Status for title/description/image extraction
- **Storage Confirmation**: Success indicator when project data is saved

#### **Keyword Discovery Progress (Domain-based)**
- **Per-Domain Processing**: Individual progress indicators for each domain
- **DataForSEO API Calls**: Real-time status for each API request
  - Ranked Keywords API status
  - Keywords for Site fallback status (if triggered)
  - Keywords for Keywords expansion status
- **Processing Steps**: Visual indicators for:
  - Fetching ranked keywords (with count found)
  - Fallback activation (if < 5 keywords found)
  - Keyword expansion and filtering
  - AI refinement via OpenRouter
  - Final keyword selection and storage
- **Per-Keyword Tracking**: Show individual keyword processing status

#### **Reddit Discovery Progress**
- **SERP Analysis**: Per-keyword SERP fetching status
  - DataForSEO SERP API calls
  - Reddit URL filtering results
  - Number of Reddit threads found per keyword
- **Reddit API Hydration**: Individual thread processing
  - Reddit thread metadata fetching
  - Comment extraction (top 10 + replies)
  - Thread enrichment and storage
- **Real-time Updates**: Live progress as threads are discovered and processed

#### **Progress Indicator Components**
- **Step-by-Step Progress Bars**: Show current step in multi-step process
- **Per-Item Status Lists**: Individual status for each domain/keyword/thread
- **Real-time Counters**: Live counts of processed vs total items
- **Error State Handling**: Clear error messages with retry options
- **Success Confirmations**: Completion indicators with result summaries

#### **Logging Architecture**
- **Structured Logging**: JSON-formatted logs for all API calls and processing steps
- **User-Facing Logs**: Clean, readable progress messages in the UI
- **Error Tracking**: Detailed error logs with context for debugging
- **Performance Metrics**: Timing data for each processing step
- **Cost Tracking**: Real-time credit usage tracking and display

#### **UI Implementation Requirements**
- **Project Dashboard**: Show overall project processing status
- **Live Progress Modal**: Real-time updates during keyword discovery
- **Results Timeline**: Chronological view of discovery process
- **Error Handling**: User-friendly error states with retry mechanisms
- **Status Persistence**: Progress state maintained across page refreshes

## 6. Edge Cases & Considerations

1. **Empty ranked keywords** → Use Keywords for Site API as fallback when < 5 ranked keywords found.
2. **Keyword noise** → Ranked + Google Ads suggestions are much tighter but still run a post-filter (require "local", "rank", "seo", etc.) before AI rewriting.
3. **Sparse SERP Reddit presence** → display fallback state ("No Reddit results; try alternative keywords").
4. **Rate limits** → batch DFS tasks (they allow up to 1000 tasks per POST). Track cost (credits) for SERP + Labs/Ads calls.
5. **Reddit API limits** → use existing client-credentials token; respect request pacing (1 req/sec per guidelines).
6. **Localization** → expose language & location selectors; DFS requires numeric codes (store defaults).
7. **Caching** → persist keyword results for a domain (TTL) to avoid re-billing when user reopens tool.
8. **Reddit depth guardrail** → cap to top 10 top-level comments and their direct replies to keep processing fast and relevant.
9. **Progress State Management** → Maintain processing state across browser refreshes and network interruptions.
10. **Error Recovery** → Implement retry mechanisms for failed API calls without losing overall progress.

---

## 6. Reddit Thread Hydration Guardrails

- Call `/comments/{id}.json` (optionally scoped to `/r/{subreddit}`) with OAuth token.
- Sort `data.children` by score/time, slice first 10 entries.
- For each top-level comment, keep its immediate `replies` (if present) and drop deeper nesting / `more` expansions outside the slice.
- Skip `morechildren` lookups unless the comment IDs appear in the top-10 slice to avoid expensive recursion.

---

## 7. Implementation Checklist

- [ ] Build DFS client (Labs + SERP) with utility functions for tasks + results polling.  
- [ ] Domain intake view → trigger homepage snapshot + keyword discovery pipeline (async job).  
- [ ] OpenRouter keyword refinement layer → convert top ~40 candidates into high-intent phrasing.  
- [ ] Persist keyword pool + business metadata in Convex; expose `useRedditGapKeywords` hook.  
- [ ] For each keyword → fetch SERP → hydrate Reddit (respect top-10/one-level constraint) → store matches.  
- [ ] Update automations UI to accept curated keywords and render new tabs with business summary context.  
- [ ] Implement AI reply endpoint (LLM prompt + guardrails).  
- [ ] Logging + metrics for DFS credits usage (per domain run).  

---

## 8. Reference Links

- DataForSEO Labs API overview: <https://dataforseo.com/apis/dataforseo-labs-api>
- Ranked Keywords docs: <https://docs.dataforseo.com/v3/dataforseo_labs-google-ranked_keywords-live/>
- Google Ads keywords-for-keywords docs: <https://docs.dataforseo.com/v3/keywords_data-google_ads-keywords_for_keywords-live/>
- SERP API (Google Organic) docs: <https://docs.dataforseo.com/v3/serp/google/organic/overview/>
- Reddit API by_id / comments reference: <https://www.reddit.com/dev/api/>
- Cheerio HTML parsing: <https://cheerio.js.org/>

---

## 9. SERP-Focused Flowchart (Plain English)

## Detailed User Flow

### **Landing Page Experience**
1. User navigates to `/reddit-automations`
2. **First Time User** (no projects):
   - Sees hero section with feature description
   - **Tab System**: Domains tab | Keywords tab
     - **Domains Tab**: Domain textarea with "We'll discover keywords automatically from each domain"
     - **Keywords Tab**: Keywords textarea with "We'll find Reddit threads where these keywords rank"
   - "Start Scan" button below active tab
   - Demo video section at bottom
3. **Returning User** (has projects):
   - Sees condensed hero section
   - Horizontal scrollable project cards displayed prominently
   - "Create New Project" button opens same tab system
   - Demo video section below project cards

### **Project Creation Flow**
4. User chooses tab (Domains OR Keywords) and enters input, then clicks "Start Scan"
5. ScanConfigModal opens with:
   - Project name input field (required)
   - Input list displayed (domains OR keywords) without heading
   - Dynamic credits calculation (50 per domain, 25 per keyword)
   - Test mode toggle in top right
6. User enters project name and clicks "Confirm & Run Scan"
7. System creates project and routes to `/reddit-automations/[projectId]`

### **Project Processing (Background)**
8. **If Domains Tab Used** (Domain Extraction Process):
   - System fetches homepage HTML over HTTP for each domain
   - Parser extracts visible text, title, meta description, primary image
   - Convex stores business summary + metadata on project record
   - DataForSEO "Ranked Keywords" request runs for each domain
   - If fewer than 5 ranked keywords found, fallback to DataForSEO "Keywords for Site"
   - Seed keywords feed into DataForSEO "Keywords for Keywords" (Google Ads) expansion
   - Combined pool is deduplicated, filtered, and sorted by volume (top ~40)
   - OpenRouter rewrites candidates into high-intent phrasing
   - Output trimmed to top 20 high-intent keywords per domain
   - Keywords stored in project record with source tracking (domain_extraction)
9. **If Keywords Tab Used** (Manual Entry Process):
   - Keywords are directly stored in project record with source tracking (manual_entry)
   - No domain analysis or keyword discovery needed
   - Project proceeds directly to Reddit discovery phase

### **Reddit Discovery Process**
10. For every project keyword, DataForSEO SERP (Google Organic) call executes
11. SERP results filtered to entries where domain is reddit.com
12. Each Reddit URL resolved via Reddit API to capture submission metadata
13. Thread hydration fetches up to 10 top-level comments and direct replies
14. Enriched Reddit records (SERP context + comments + project business context) saved in Convex linked to specific project

### **Project Detail View**
15. User lands on `/reddit-automations/[projectId]` showing:
    - Project header with name, description, domain info, keyword count
    - Keyword management interface
    - Tabbed views: SERP Ranked, Realtime, Historical
    - AI comment pane with project-scoped prompts

> **Scope note:** Realtime monitoring and historical-best Reddit flows remain out of scope for this sprint and will be layered in after the SERP-based pipeline ships.

### Mermaid view

```mermaid
flowchart TD
    A[User creates Reddit project] --> A1{Keyword source?}
    A1 -->|Domain extraction| B[User submits domain]
    A1 -->|Manual entry| B2[User adds keywords manually]
    B --> C[HTTP fetch homepage HTML]
    C --> D[Parse text/title/description/image]
    D --> E[Persist project + business summary]
    E --> F[DFS Ranked Keywords]
    F --> F1{≥5 keywords?}
    F1 -->|Yes| G[DFS Keywords-for-Keywords]
    F1 -->|No| F2[DFS Keywords for Site fallback]
    F2 --> G
    G --> H[Merge + dedupe pool]
    H --> I[Sort by volume & keep top ~40]
    I --> J[OpenRouter: rewrite to high-intent variants]
    J --> K[Trim to top 20 high-intent keywords]
    K --> K1[Store keywords in project]
    B2 --> K1
    K1 --> L[DFS SERP per keyword]
    L --> M[Filter SERP results to reddit.com]
    M --> N[Reddit API resolve submissions]
    N --> O[Fetch comments (top 10 + replies)]
    O --> P[Store project-scoped enriched threads]
    P --> Q[Render project-specific Reddit threads UI]
```

---

**Next Step**: Implement project-based Reddit automation system with:
1. Project creation and management UI
2. Dual keyword input methods (domain extraction + manual entry)
3. DataForSEO client integration with fallback logic
4. Project-scoped Reddit thread discovery and storage
5. Project-specific monitoring and AI reply generation

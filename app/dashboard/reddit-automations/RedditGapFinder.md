# Reddit Gap Finder — Product & Data Flow Blueprint

> Goal: Given nothing but a customer domain, surface high-traffic keywords worth targeting on Reddit, highlight the SERP-ranked Reddit threads worth engaging, and prep the data for downstream automations/AI copy.

---

## 1. End-to-End Flow (High-Level)

```mermaid
flowchart TD
    A[User enters domain] --> A1[HTTP fetch homepage]
    A1 --> A2[Parse title/description/image/text]
    A2 --> B[Persist business context (Convex)]
    B --> C[DFS Ranked Keywords]
    C --> D[Initial keyword pool]
    D --> E[DFS Keywords-for-Keywords expansion]
    E --> F[Clean + dedupe combined list]
    F --> G[Sort by volume & cap at ~40]
    G --> H[OpenRouter: rewrite to high-intent keywords]
    H --> I[Trim to top 20]
    I --> J[DFS SERP fetch per keyword]
    J --> K[Filter SERP results where domain == reddit.com]
    K --> L[Reddit API hydrate threads]
    L --> M[Store enriched results (Convex)]
    M --> N[UI tabs + AI reply suggestions]
```

---

## 2. Detailed API Call Sequence

| Step | Endpoint | Payload highlights | Purpose |
| --- | --- | --- | --- |
| 0 | HTTP GET (homepage) | `https://<user-domain>`; server-side fetch | Capture raw HTML for the root domain. |
| 0.1 | HTML parsing (Cheerio/Readability) | Strip tags, collapse whitespace, extract `<title>`, meta description, `og:image` | Stage business metadata + text snapshot for storage. |
| 1 | [`POST /v3/dataforseo_labs/google/ranked_keywords/live`](https://docs.dataforseo.com/v3/dataforseo_labs-google-ranked_keywords-live/) | `target=<user-domain>`, `location_code`, `language_code`, `limit` | Returns queries where the domain already ranks, with positions and landing URLs. |
| 2 | [`POST /v3/keywords_data/google_ads/keywords_for_keywords/live`](https://docs.dataforseo.com/v3/keywords_data-google_ads-keywords_for_keywords-live/) | `keywords=[...seed]`, `location_code`, `language_id`, optional `limit` | Google Ads expansion suggestions for each seed keyword. |
| 3 | Merge + dedupe keywords (case-insensitive), carry volume metrics when available. | — | Create unified keyword pool rooted in ranked + closely related queries. |
| 4 | Sort descending by search volume (fallback to rank or CPC if missing), cap at ~40. | — | Prioritise the most promising candidates. |
| 5 | OpenRouter completion | Prompt with domain context + keyword list to rewrite as high-intent variants (“best”, “top”, “for”). | Increase likelihood of Reddit SERP results. |
| 6 | Trim AI-tailored list to top 20 (by original volume weighting). | — | Finalize the high-intent list for SERP pulls. |
| 7 | [`POST /v3/serp/google/organic/live/advanced`](https://docs.dataforseo.com/v3/serp/google/organic/overview/) per keyword | `keyword=<keyword>`, location + language codes | Fetch SERP and capture organic results. |
| 8 | Filter SERP results where `domain == "reddit.com"`. | — | Build “SERP-ranked Reddit threads” dataset. |
| 9 | Reddit API hydration | `https://oauth.reddit.com/by_id/t3_<id>` or `https://oauth.reddit.com/comments/<id>.json` | Pull title, body, score, upvote ratio, comments. |
| 10 | Persist in Convex (reuse `redditAutomationsMatches` schema). | — | Drives realtime/historical tabs & AI prompt context. |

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
  - `redditAutomationsPlaybooks`: add field `recommendedKeywords` (array) to capture the curated list.
  - `redditAutomationsPlaybooks`: add `businessSummary` (string) + `businessMetadata` (JSON: `{ title, description, image }`) sourced from homepage snapshot.
  - `redditAutomationsMatches`: already holds `redditRaw`, `score`, `replyCount`, etc.—perfect for SERP + live data.
  - Add a lightweight `serpRank` + `serpSnippet` when saving SERP-derived matches.
- **Transient Objects**
  - `KeywordCandidate`: `{ keyword, volume, serpFeatures, sourceDomain }`
  - `SerpThread`: `{ keyword, rank, url, title, snippet }`

---

## 4. UI Concept

```mermaid
flowchart LR
    Keywords[Top 20 Keywords] --> SERP[SERP-ranked Threads]
    Keywords --> Realtime[Realtime Reddit]
    Keywords --> Historical[Historical Winners]
    SERP --> AIReply[AI Reply Suggestions]
    Realtime --> AIReply
    Historical --> AIReply
```

- **Keyword picker**: surface ranked + expanded keywords (volume, CPC), highlight the AI-refined high-intent set. User can accept all or cherry-pick.
- **Tabs**
  - *SERP Ranked*: threads from DFS SERP API + Reddit hydration.
  - *Realtime*: reuse existing poller results filtered by selected keywords/subreddits.
  - *Historical*: past matches (Convex) + SERP history if requested.
- **AI Comment Pane**: prompt template pulls thread content, brand notes, sample tone (“CrowdReply light touch”).

---

## 5. Edge Cases & Considerations

1. **Keyword noise** → Ranked + Google Ads suggestions are much tighter but still run a post-filter (require “local”, “rank”, “seo”, etc.) before AI rewriting.   
2. **Sparse SERP Reddit presence** → display fallback state (“No Reddit results; try alternative keywords”).   
3. **Rate limits** → batch DFS tasks (they allow up to 1000 tasks per POST). Track cost (credits) for SERP + Labs/Ads calls.   
4. **Reddit API limits** → use existing client-credentials token; respect request pacing (1 req/sec per guidelines).   
5. **Localization** → expose language & location selectors; DFS requires numeric codes (store defaults).   
6. **Caching** → persist keyword results for a domain (TTL) to avoid re-billing when user reopens tool.   
7. **Reddit depth guardrail** → cap to top 10 top-level comments and their direct replies to keep processing fast and relevant.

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

1. User lands on Reddit Automations and enters their domain.
2. System fetches the homepage HTML over HTTP.
3. Parser removes markup, extracts the visible text, title, meta description, and primary image.
4. Convex stores the business summary + metadata on the automation record.
5. DataForSEO “Ranked Keywords” request runs for the domain (keywords the site already ranks for).
6. Each ranked keyword seeds DataForSEO “Keywords for Keywords” (Google Ads) to pull closely related variants.
7. Combined pool is deduplicated, filtered, and sorted by volume; keep roughly the top 40.
8. OpenRouter call rewrites those candidates into high-intent phrasing (e.g., “best <topic> tool”).
9. Output is trimmed back to the top 20 high-intent keywords, weighted by the original volume signals.
10. For every high-intent keyword, DataForSEO SERP (Google Organic) call executes.
11. SERP results are filtered down to entries where the domain is reddit.com.
12. Each Reddit URL is resolved via Reddit’s API to capture submission metadata.
13. Thread hydration fetches up to 10 top-level comments and their direct replies.
14. Enriched Reddit records (SERP context + comments + business summary link) are saved in Convex.
15. UI displays the SERP-ranked Reddit threads alongside the stored business context for AI prompts.

> **Scope note:** Realtime monitoring and historical-best Reddit flows remain out of scope for this sprint and will be layered in after the SERP-based pipeline ships.

### Mermaid view

```mermaid
flowchart TD
    A[User submits domain] --> B[HTTP fetch homepage HTML]
    B --> C[Parse text/title/description/image]
    C --> D[Persist business summary in Convex]
    D --> E[DFS Ranked Keywords]
    E --> F[DFS Keywords-for-Keywords]
    F --> G[Merge + dedupe pool]
    G --> H[Sort by volume & keep top ~40]
    H --> I[OpenRouter: rewrite to high-intent variants]
    I --> J[Trim to top 20 high-intent keywords]
    J --> K[DFS SERP per keyword]
    K --> L[Filter SERP results to reddit.com]
    L --> M[Reddit API resolve submissions]
    M --> N[Fetch comments (top 10 + replies)]
    N --> O[Store enriched threads in Convex]
    O --> P[Render SERP-ranked Reddit threads UI]
```

---

**Next Step**: Wire the DFS client and cache layer, then prototype the keyword discovery job so product can review the curated keyword list before we hook it into the rest of reddit automations.

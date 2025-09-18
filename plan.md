# Implementation Plan — Reddit Automations SERP Pipeline

## Objective
Rebuild the reddit automations feature around SERP-ranked discovery using DataForSEO, OpenRouter, and Reddit APIs. Starting input is a customer domain; output is a curated list of Reddit threads ready for AI-assisted outreach.

## Milestones
1. **Infra & Config**
   - Verify required env vars in `.env.local` and `convex/.env.local` (`DATAFORSEO_*`, `OPENROUTER_API_KEY`, `REDDIT_*`).
   - Scaffold Convex actions for HTTP fetch (homepage snapshot) and DFS/OpenRouter calls.

2. **Keyword Pipeline**
   - Fetch ranked keywords via `dataforseo_labs/google/ranked_keywords/live`.
   - Batch ranked seeds through `keywords_data/google_ads/keywords_for_keywords/live` (limit ≤20 per request).
   - Merge + dedupe results, apply token heuristics, persist raw arrays on playbook.

3. **High-Intent Rewrite**
   - Call OpenRouter (`gpt-4o-mini`) with business summary + keyword list; enforce JSON schema.
   - Store final high-intent list (`recommendedKeywords`).

4. **SERP & Reddit Hydration**
   - For each high-intent keyword, run DFS SERP Advanced and filter `reddit.com` domains.
   - Resolve Reddit threads (`/comments/{id}.json`), cap to top 10 comments + one reply level.
   - Persist matches with SERP rank, snippet, comment payloads.

5. **UI Wiring**
   - Landing modal updates (domain + business info intake).
   - Detail view: keyword tabs, stats, thread viewer, business summary card.

6. **Docs & QA**
   - Keep `RedditGapFinder.md` and route README up to date (current doc).
   - Write test checklist covering DFS calls, OpenRouter output, SERP filtering, Convex persistence.

## Open Questions
- How aggressively should we filter Ads suggestions? (Current heuristic: require `local` OR `rank` OR `seo`).
- Should SERP fetch parallelize or throttle to respect DFS credit usage? (To evaluate during implementation.)
- Timeline for reintroducing Discord alerts once discovery flow stabilizes.

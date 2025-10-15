## Reddit Automations – Realtime + Historical Monitor Upgrade

### Phase 1 – Data Model & Schema
- Add `historicalRedditScans` table to track user-initiated historical runs (status, keyword batches, DFS credit spend, timestamps).
- Add `historicalRedditPosts` table mirroring realtime fields (aiReply, comment status, traffic metrics, matched keywords) plus `scanId`, `sourceKeyword`, `searchSort`, `searchWindow`.
- Create necessary indexes (`by_project`, `by_scan`, `by_user_project`) to align with existing query patterns and autopilot needs.
- Extend Convex schema exports so validators can be reused across actions/mutations.

### Phase 2 – Historical Fetch + Enrichment Pipeline
- Build `historicalSearch.runScan` internal action:
  - Respect credit limits using existing charge helpers.
  - For each keyword (cap 50 posts via Reddit OAuth search with `sort=top`, `t=all`), dedupe across existing historical/realtime/serp records.
  - Persist posts via new internal mutation, skipping locked/archived/NSFW when filters demand.
- After ingestion, call DFS traffic estimator on collected URLs (existing `estimateRedditTraffic`) and patch posts with metrics + credit usage.
- Log steps in `redditAutomationLogs` for frontend progress feedback.

### Phase 3 – API Surface & Hooks
- Create queries: `getHistoricalScans`, `getHistoricalPosts`, `getHistoricalPostsByScan`.
- Expose mutations/actions for triggering scans, retrying failed scans, and clearing histories if needed.
- Implement frontend hooks in `app/dashboard/reddit-automations/logic` mirroring realtime counterparts.

### Phase 4 – UI Refactor
- Refactor `RealtimeRedditMonitorTab` into parent tab with shadcn subtabs (`Realtime`, `Historical`).
- Reuse `RedditThreadsGrid` for historical posts with `dataType="historical"` (ensure grid gracefully handles field differences).
- Add scan trigger UI (CTA + progress state), filters (keyword, sort: top/best/new), and last-run summary.
- Update cost copy (credits per post, DFS usage) and surface scan error messages.

### Phase 5 – Autopilot Integration
- Update autopilot internal queries to include eligible historical posts (respect same filters for lock/archived/NSFW/duplicate orderIds).
- Ensure autopilot status updates and logs differentiate `historical` data type while sharing the same processing flow (AI reply generation, submission, retries).

### Phase 6 – Documentation & QA
- Update `app/dashboard/reddit-automations/README.md` with new workflow, API limits, and credit policy.
- Note plan constraints (Reddit search pagination limits ~1000 results, 50 posts per keyword cap).
- Smoke-test: create project, run historical scan, verify UI, confirm DFS enrichment stored, autopilot picks eligible posts.

---

### Extended Requirements & Implementation Notes

#### Historical Scan Engine
- Authenticate via Reddit OAuth `client_credentials`; cache token per run to minimize re-authentication churn.
- Use `/search` endpoint with `sort=top`, `t=all`, `limit=50` per keyword; consider fallback pagination via `after` until <50 results or duplicate saturation.
- Apply keyword scope dedupe (case-insensitive) before persisting; track matched keyword list on each post for UI filters.
- Enforce credit policy: 10 credits/post discovery + whatever DFS bulk traffic API deducts; block scan if `currentCycleCreditsAvailable` insufficient.
- Store scan progress increments: queued (0%), Reddit fetch (<=60%), DFS enrichment (75%), completed (100%); surface friendly messages for UI.

#### Frontend – Monitor Tab Split
- Replace single `TabsContent` with nested tabset: primary tab `Realtime`, sibling `Historical`.
- Historical subtab requirements:
  - CTA to trigger scan (disabled while scan pending).
  - Card list summarizing last ≥6 scans with status badge, timestamps, credit usage, error copy, retry button.
  - Table (reuse `RedditThreadsGrid`) with traffic sort, keyword filter chips, and status badges identical to SERP/Realtime.
- Update empty states for both subtabs with tailored copy + icons.
- Ensure `RedditThreadsGrid`, `DraftEditor`, `ThreadStatusDisplays`, `ReplyToggleUI`, `CheckStatusButton`, Upvote Boost dialog all accept `dataType="historical"` and wire proper Convex mutations/actions.

#### Convex API Surface
- `historicalRedditScans` and `historicalRedditPosts` must mirror realtime schema fields (AI reply metadata, comment status, autopilot tracking, removal retries).
- Add Convex actions/mutations:
  - `redditHistorical.createHistoricalScan`, `retryHistoricalScan`, `getHistoricalScans`, `getHistoricalPosts`, `getHistoricalPostsByScan`.
  - Internal schedule runner `processScan` orchestrating Reddit fetch + DFS enrichment.
  - Helpers for updating traffic, AI replies, archive toggles, sample comments.
- Update shared comment system (`fetchAllCommentsUnified`, `storeCommentsUnified`, `getCommentsUnified`) to include historical posts.
- Extend buy-upvotes & crowdreply integrations to accept `historicalPostId`, plus autopilot log + status mutations/queries.
- Autopilot must treat historical posts equivalently: candidate selection, AI generation pipeline, submission, retries, removal checks, status polling, comment status logging.
- Upvote order subsystem to support `dataType="historical"` and maintain indexes.

#### Comment & Status Monitoring
- `commentStatus` module needs historical awareness for:
  - Pending job polling (`getPendingComments`).
  - Manual status checks + updates.
  - Logging (include `historicalPostId` where relevant).
- Ensure removal retry cron includes historical posts and uses the historical retry metadata fields.
- Push CrowdReply/Buv status results back into historical documents (e.g., `commentPublishedAt`, `redditCommentId`).

#### Autopilot Flow Adjustments
- Selection order: evaluate SERP, realtime, historical (and DIY separately) – whichever yields eligible candidate per run.
- When historical item chosen:
  - Generate AI reply (hydrate via Reddit comments); reuse existing prompts, log steps with `historicalPostId`.
  - Submit comment using existing comment submission action (now supporting `historicalPostId`).
  - Update historical post autopilot status, retry metadata, removal metadata.
- Modify processed metrics to count historical posts separately in logs/telemetry.

#### Upvote Boost Integration
- Allow historical posts to request comment boosts; pass `historicalPostId` into upvote order payloads and Convex actions.
- Update boost status badges + `CheckStatusButton` to call historical comment status updates.

#### Documentation Deliverables
- Root `README.md`: add subsection describing Historical Monitor capabilities, credit costs, maintenance overhead.
- `app/dashboard/reddit-automations/README.md`: deep dive covering historical scan flow, UI walkthrough, autopilot + boost behaviors, comment status matrix.
- Include developer troubleshooting tips (Reddit API errors, DFS quota exhaustion, credit failure states).

#### QA & Observability
- Add logging hooks for historical scan steps (`traffic_batch_*`, `historical_scan_*` etc.) to assist debugging.
- Verify rate-limit handling (exponential backoff 2 retries) when Reddit search fails or DFS returns errors.
- Confirm autopilot & status-check cron jobs handle new data type without runtime exceptions (run `npx convex dev --once`).

### Implementation Checklist (High-Level)
- [ ] Finalize Convex schema definitions and indexes for historical scans/posts before wiring mutations.
- [ ] Ship backend orchestration (`processScan`, DFS enrichment) and smoke-test against a sandbox Reddit OAuth app.
- [ ] Deliver React hook layer plus Realtime/Historical tab split with clear empty/loading/error states.
- [ ] Update shared components (grid, draft editor, status displays, boost UI, comment viewers) to respect `dataType="historical"`.
- [ ] Extend buy-upvotes, CrowdReply, upvote orders, comment-status, and autopilot pipelines with historical awareness.
- [ ] Refresh feature documentation + run a regression checklist covering scan -> enrich -> engage -> autopilot -> boost cycle.

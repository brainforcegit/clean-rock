# Keyword Research

High-level route placeholder for keyword research workflows.

What exists now
- Sidebar tab: `Keyword Research` at `/dashboard/keyword-research`.
- Two modes:
  - Keywords: user enters keywords (10 credits/keyword).
  - Domain: user enters a domain; we fetch top N (default 10) ranked keywords from DataForSEO Labs Google Ranked Keywords (Live), then enrich with AI + Google volumes. Credits are charged per keyword actually found and enriched (10 credits each).

## Domain Mode Flow

1. Client calls Convex `keywordResearch.startDomainSession(userId, domain, limit=10)`.
2. Backend normalizes domain, creates session with `mode='domain'` and `seedDomain` set.
3. `processDomainSession` action:
   - Calls DataForSEO Labs `ranked_keywords/live` for the domain (US/en), excluding paid results.
   - Updates session `keywords` to the top N.
   - Reuses existing AI search volume and Google Ads volume lookups to enrich.
   - Persists results with ranked metadata (position, URL, type).
   - Charges credits = number of successfully populated keywords (up to N), at 10 credits each.

### Schema Additions
- `keywordResearchSessions`: `mode?: 'keywords' | 'domain'`, `seedDomain?: string`.
- `keywordResearchResults`: `rankedPosition?: number`, `rankedUrl?: string`, `rankedType?: string`.

- Centered layout matching dashboard, constrained content width.
- Form for comma-separated keywords and a results table.
- Right-side History panel sourced from Convex sessions.
- Convex integration: sessions/results persisted; DFS executed off-sync via Convex action.
- No Next.js API routes used; DFS calls run via Convex internal action.

Planned data flow
- Add filters/sorting and CSV export on results.

UI/UX notes
- Follow shadcn/ui tokens for styling. Do not override with arbitrary colors.
- Extend components in this route under `app/dashboard/keyword-research/components/` when functionality grows.

Next steps
- Replace AI traffic estimate with a proper metric or provider field if available.

Credits
- Charges 10 credits per successfully populated keyword (initial, related, and edits). UI reflects 10 credits/keyword.

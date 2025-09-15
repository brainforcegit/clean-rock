High-level route for Sentiment Analysis.

- Path: `/dashboard/sentiment` (launch new scan + history list)
- Detail: `/dashboard/sentiment/[id]` (full analysis view)

Data flow
- Client calls `brandSentiment.createReport(userId, brand)` which pre-checks credits, creates a report (status running), then schedules `brandSentiment.runReport`.
- Orchestrator (Convex action) calls DataForSEO LLM Responses for each engine (ChatGPT, Claude, Gemini, Perplexity) twice: Opinion and Reviews.
- It classifies Opinion via OpenRouter into `{label, confidence}` and extracts review items array via OpenRouter.
- Persists rows into `aiBrandSentiments` and `aiBrandReviews`, then marks the report completed. A flat **200 credits** are deducted once per successful scan (no per-engine billing).

UI refresh (September 2025)
- `/dashboard/sentiment` now focuses on three elements: hero headline, run form, and history list. When history is empty, a blurred preview (`SentimentEmptyPreview`) hints at the report layout.
- History items (and freshly created scans) navigate straight to `/dashboard/sentiment/[id]`.
- Detail route layout:
  - `SentimentEngineTable` replicates the keyword table aesthetic with engine icons, sentiment trend iconography, confidence bar, and review mood column.
  - A dual panel pairing: `ReviewSentimentPie` (aggregated positive/neutral/negative mix) and `ReviewStream` (scrollable feed of every extracted review).
  - `SentimentCitations` consolidates citations across engines with Gemini/Vertex URL normalization.

Components live in `app/dashboard/sentiment/components/`.

Components live in `app/dashboard/sentiment/components/`.

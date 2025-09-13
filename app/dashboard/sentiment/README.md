High-level route for Sentiment Analysis.

- Path: `/dashboard/sentiment` (run + history)
- Detail: `/dashboard/sentiment/[id]` (two tables: Engine Sentiment and Engine Reviews)

Data flow
- Client calls `brandSentiment.createReport(userId, brand)` which pre-checks credits, creates a report (status running), then schedules `brandSentiment.runReport`.
- Orchestrator (Convex action) calls DataForSEO LLM Responses for each engine (ChatGPT, Claude, Gemini, Perplexity) twice: Opinion and Reviews.
- It classifies Opinion via OpenRouter into `{label, confidence}` and extracts review items array via OpenRouter.
- Persists rows into `aiBrandSentiments` and `aiBrandReviews`, then marks the report completed. Credits are deducted per successful engine.

UI
- Start form: brand input + Run button, shows per-engine progress via status.
- History: simple list of past reports.
- Detail tables: one row per engine; first citation linked.


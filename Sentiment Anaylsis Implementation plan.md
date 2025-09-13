# Sentiment Analysis — Implementation Plan (AI Engines First)

This document captures the full design for the Sentiment feature focused on AI search engines (ChatGPT, Claude, Gemini, Perplexity). It covers data flow, APIs, data shapes, storage, UX, performance, errors, and rollout.


## 1) Objectives
- Ask AI engines what they think about a brand and get citations.
- Ask AI engines for top user reviews about the brand and parse to structured JSON.
- Classify overall sentiment per engine (positive | neutral | negative) with confidence.
- Display results in a dedicated dashboard tab with history and per-report detail.

MVP scope focuses on AI engines (not Google SERP). Google/GBP can be added later.


## 2) High-Level Architecture
- UI (Next.js App Router, shadcn/ui):
  - Route: `/dashboard/sentiment` (search + history)
  - Route: `/dashboard/sentiment/[id]` (report detail: 2 tables)
- Backend (Convex):
  - Action `brandSentiment.runReport` orchestrates calls and persists results
  - Mutations/queries for report create, insert rows, and reads
- External APIs:
  - DataForSEO AI Optimization (LLM Responses — Live) for each engine
  - OpenRouter LLM for post-processing: classification and review JSON extraction


## 3) End-to-End Flow (Sequence)
1) User → `/dashboard/sentiment`
2) Enter brand → click “Run” (Deep Research)
3) createReport(userId, brand) → returns `reportId` (status: running)
4) runReport(reportId) orchestrates per engine:
   - Opinion prompt → DFS LLM Responses → sections + annotations
   - Classify opinion text via OpenRouter → {label, confidence}
   - Persist aiBrandSentiments row
   - Delay (engine-specific; see §10)
   - Reviews prompt → DFS LLM Responses → sections + annotations
   - Extract structured reviews via OpenRouter → [{review, classification, confidence?}]
   - Persist aiBrandReviews row
5) Upon completion, status → completed. UI auto-updates.


## 4) External API Contracts

### 4.1 DataForSEO AI Optimization — LLM Responses (Live)
- Base: `https://api.dataforseo.com/v3/ai_optimization/{engine}/llm_responses/live`
- Engines (paths):
  - ChatGPT → `chat_gpt`
  - Claude → `claude`
  - Gemini → `gemini`
  - Perplexity → `perplexity`
- Auth: HTTP Basic with `DATAFORSEO_USERNAME` / `DATAFORSEO_PASSWORD`
- Request (array-of-one):
```json
[
  {
    "user_prompt": "<prompt>",
    "model_name": "<engine_model>",
    "web_search": true,
    "force_web_search": true // only used for ChatGPT
  }
]
```
- Models we use:
  - chatgpt: `gpt-4o-mini`
  - claude: `claude-3-5-sonnet-latest`
  - gemini: `gemini-2.5-flash`
  - perplexity: `sonar-pro`
- Success response (trimmed):
```json
{
  "status_code": 20000,
  "tasks": [
    {
      "status_code": 20000,
      "result": [
        {
          "items": [
            {
              "sections": [
                {
                  "type": "text",
                  "text": "... consolidated answer text ...",
                  "annotations": [
                    { "title": "Site A", "url": "https://..." },
                    { "title": "Site B", "url": "https://..." }
                  ]
                }
              ]
            }
          ]
        }
      ]
    }
  ],
  "cost": 0.0000
}
```
- We read:
  - `sections[*].text` → concatenated as body text
  - `sections[*].annotations[*].{title,url}` → citations

### 4.2 OpenRouter — Chat Completions
- Base: `https://openrouter.ai/api/v1/chat/completions`
- Auth: `OPENROUTER_API_KEY`
- Models:
  - `openai/gpt-4.1-mini` (primary for both tasks)
- Opinion classification prompt (strict JSON):
```json
{
  "model": "openai/gpt-4.1-mini",
  "messages": [
    {"role":"system","content":"Return ONLY JSON: {\"label\":\"positive|neutral|negative\",\"confidence\":0..1}"},
    {"role":"user","content":"<DFS sections text>"}
  ]
}
```
- Reviews extraction prompt (strict JSON array):
```json
{
  "model": "openai/gpt-4.1-mini",
  "messages": [
    {"role":"system","content":"Output only minified JSON: [{\"review\":string,\"classification\":\"positive|neutral|negative\"}] (max 20). No other keys."},
    {"role":"user","content":"<DFS sections text>"}
  ]
}
```


## 5) Convex Data Model (Schema)

### 5.1 brandSentimentReports
```ts
{
  userId: Id<"users">,
  projectId?: Id<"projects">,
  brand: string,
  status: "pending" | "running" | "completed" | "failed" | "scheduled",
  createdAt: number,
  completedAt?: number,
}
```
Index: by_user_created (userId, createdAt)

### 5.2 aiBrandSentiments
```ts
{
  reportId: Id<"brandSentimentReports">,
  engine: "chatgpt" | "claude" | "gemini" | "perplexity",
  summaryText: string,
  sentimentLabel: "positive" | "neutral" | "negative",
  confidence: number, // 0..1
  citations: { title: string; url: string }[],
  cost: number,
  createdAt: number,
}
```
Index: by_report_engine (reportId, engine)

### 5.3 aiBrandReviews
```ts
{
  reportId: Id<"brandSentimentReports">,
  engine: "chatgpt" | "claude" | "gemini" | "perplexity",
  rawText?: string, // source text from DFS, optional
  items: Array<{
    review: string,
    classification: "positive" | "neutral" | "negative",
    confidence?: number
  }>,
  citations: { title: string; url: string }[],
  createdAt: number,
}
```
Index: by_report_engine (reportId, engine)


## 6) Backend Interfaces (Convex)

- Mutations
  - `brandSentiment.createReport({ userId, projectId?, brand }) → Id` (status: running)
  - internal: `insertSentiment({ reportId, engine, summaryText, sentimentLabel, confidence, citations, cost })`
  - internal: `insertReviews({ reportId, engine, rawText?, items, citations })`
  - internal: `completeReport({ reportId, status })`

- Action (orchestrator)
  - `brandSentiment.runReport({ reportId })`
    - For each engine do Opinion → Classify; delay; Reviews → Extract; store

- Queries
  - `brandSentiment.listReports({ userId, limit? }) → Report[]`
  - `brandSentiment.getReport({ reportId, userId }) → { report, sentiments, reviews }`


## 7) UI Structure (Next.js + shadcn/ui)
- `/dashboard/sentiment`
  - Header with product logo/heading
  - Search bar + CTA (Run)
  - Recent history table (brand, status, created)
- `/dashboard/sentiment/[id]`
  - Title: `<brand> — Sentiment Report` + status
  - Table: Engine Sentiment (engine, label badge, confidence %, first citation link)
  - Table: Engine Reviews (engine, counts +/•/-, first citation link)

Styling strictly uses design tokens; no custom color overrides.


## 8) Data Flow (Detailed)
- DFS Opinion
  - user_prompt: "What do you think about '<brand>'? Provide citations."
  - model_name per engine, web_search true (+ force for ChatGPT)
  - parse sections text + citations
  - classify via OpenRouter → store aiBrandSentiments row
- DFS Reviews
  - user_prompt: "List up to 20 user reviews about '<brand>'. Provide citations."
  - parse sections text + citations
  - extract JSON via OpenRouter → store aiBrandReviews row


## 9) Error Handling & Retries
- DFS failures (401/405/429):
  - Log; skip engine; continue others; report completes with partial data
- OpenRouter failures or non-JSON outputs:
  - Return empty items (reviews) or neutral sentiment with 0.5 confidence; mark safe default
- Idempotency: re-running report creates a new reportId; deduping not required in MVP


## 10) Rate Limiting & Delays
- Match existing scan pacing:
  - chatgpt: 1000ms, claude: 2000ms, gemini: 500ms, perplexity: 1000ms
- Delay between Opinion → Reviews for the same engine and between engines.


## 11) Performance Targets
- Typical single brand, 4 engines: ~3–10s depending on providers
- Opinion/Reviews text truncated client-side before OR (6k/8k chars) to reduce tokens


## 12) Security & Config
- Env vars:
  - `DATAFORSEO_USERNAME`, `DATAFORSEO_PASSWORD`
  - `OPENROUTER_API_KEY`
- No credentials in client bundle; all calls from Convex actions/mutations


## 13) Costs (Indicative)
- DFS AI Optimization: per call per engine; see DataForSEO pricing
- OpenRouter: per-token billing; we keep prompts small and avoid temperature/max tokens per requirement


## 14) Testing Plan
- Unit-ish: mock OpenRouter to always return valid JSON
- Live smoke: run for test brands; verify tables populate, links open
- Edge: engines failing independently; empty reviews extraction path


## 15) Future Work (Phase 2+)
- Add Google SERP/GBP sources; trend charts; alerts
- CSV/PDF export; richer review drill-down
- Multi-language; model selection; queueing for large batches


## 16) Reference Pseudocode (Orchestrator)
```ts
for (const engine of ["chatgpt","claude","gemini","perplexity"]) {
  const op = dfs(engine, `What do you think about '${brand}'? Provide citations.`)
  if (op.ok) {
    const text = join(op.sections.text)
    const cites = op.annotations
    const s = classify(text) // OR JSON {label, confidence}
    insertSentiment({ reportId, engine, summaryText: text, citations: cites, ...s })
  }
  await sleep(delay[engine])
  const rv = dfs(engine, `List up to 20 user reviews about '${brand}'. Provide citations.`)
  if (rv.ok) {
    const text = join(rv.sections.text)
    const cites = rv.annotations
    const items = extractReviews(text) // OR JSON array
    insertReviews({ reportId, engine, rawText: text, items, citations: cites })
  }
  await sleep(delay[engine])
}
completeReport({ reportId, status: "completed" })
```


## 17) Example Stored Records (Trimmed)
- aiBrandSentiments:
```json
{
  "reportId": "r_123",
  "engine": "chatgpt",
  "summaryText": "OpenAI's Codex CLI is an open-source...",
  "sentimentLabel": "positive",
  "confidence": 0.9,
  "citations": [
    {"title":"TechCrunch","url":"https://techcrunch.com/..."},
    {"title":"codexcli.app","url":"https://codexcli.app"}
  ],
  "cost": 0.0012,
  "createdAt": 1726200000000
}
```
- aiBrandReviews:
```json
{
  "reportId": "r_123",
  "engine": "openai",
  "items": [
    {"review":"Codex CLI enhances productivity...","classification":"positive"},
    {"review":"Sometimes fails to interpret commands...","classification":"negative"}
  ],
  "citations": [{"title":"codexcli","url":"https://codexcli.app"}],
  "createdAt": 1726200010000
}
```


## 18) UX Notes
- Tables prioritize readability: labels as badges, confidence %, first citation link
- History sorted desc by createdAt; clicking row opens report detail
- Uses shadcn/ui components and semantic tokens for styling

---
This plan reflects the implemented backend and routes, with clear contracts to integrate more sources and analytics next.


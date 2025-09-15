import { v } from "convex/values";
import {
  action,
  internalAction,
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server";
import { internal as internalApi } from "./_generated/api";
import { CREDITS_PER_SENTIMENT_ENGINE } from "./const";
import {
  brandSentimentReportsTableFields,
  aiBrandSentimentsTableFields,
  aiBrandReviewsTableFields,
  brandSentimentLogsTableFields,
} from "./schema";

// Create a report and schedule processing
export const createReport: any = mutation({
  args: {
    userId: brandSentimentReportsTableFields.userId,
    brand: brandSentimentReportsTableFields.brand,
    projectId: v.optional(brandSentimentReportsTableFields.projectId!),
  },
  handler: async (ctx, { userId, brand, projectId }) => {
    const user = await ctx.runQuery(internalApi.brandSentiment._getUser, {
      userId,
    });
    const enginesCount = 4; // chatgpt, claude, gemini, perplexity
    const needed = enginesCount * CREDITS_PER_SENTIMENT_ENGINE;
    if (!user || (user.currentCycleCreditsAvailable || 0) < needed) {
      return {
        ok: false,
        error: `Not enough credits. Need ${needed}, available ${user?.currentCycleCreditsAvailable ?? 0}.`,
      } as any;
    }
    const now = Date.now();
    const reportId = await ctx.db.insert("brandSentimentReports", {
      userId,
      projectId,
      brand,
      status: "running",
      createdAt: now,
    });
    await ctx.scheduler.runAfter(0, internalApi.brandSentiment.runReport, {
      reportId,
      userId,
    });
    return { ok: true, reportId } as any;
  },
});

export const listReports: any = query({
  args: { userId: v.id("users"), limit: v.optional(v.number()) },
  handler: async (ctx, { userId, limit }) => {
    const reports = await ctx.db
      .query("brandSentimentReports")
      .withIndex("by_user_created", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
    return typeof limit === "number" ? reports.slice(0, limit) : reports;
  },
});

export const getReport: any = query({
  args: { reportId: v.id("brandSentimentReports"), userId: v.id("users") },
  handler: async (ctx, { reportId, userId }) => {
    const report = await ctx.db.get(reportId);
    if (!report || report.userId !== userId) return null as any;
    const sentiments = await ctx.db
      .query("aiBrandSentiments")
      .withIndex("by_report_engine", (q) => q.eq("reportId", reportId))
      .collect();
    const reviews = await ctx.db
      .query("aiBrandReviews")
      .withIndex("by_report_engine", (q) => q.eq("reportId", reportId))
      .collect();
    return { report, sentiments, reviews } as any;
  },
});

export const getLogs: any = query({
  args: {
    reportId: v.id("brandSentimentReports"),
    userId: v.id("users"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { reportId, userId, limit }) => {
    const report = await ctx.db.get(reportId);
    if (!report || report.userId !== userId) return [] as any;
    const logs = await ctx.db
      .query("brandSentimentLogs")
      .withIndex("by_report_created", (q) => q.eq("reportId", reportId))
      .order("desc")
      .collect();
    return (typeof limit === "number" ? logs.slice(0, limit) : logs) as any;
  },
});

// Orchestrator
export const runReport = internalAction({
  args: { reportId: v.id("brandSentimentReports"), userId: v.id("users") },
  handler: async (ctx, { reportId, userId }) => {
    const report = await ctx.runQuery(internalApi.brandSentiment._getReport, {
      reportId,
    });
    if (!report) return;
    const engines = [
      { key: "chatgpt", path: "chat_gpt", model: "gpt-4o-mini" },
      { key: "claude", path: "claude", model: "claude-3-5-sonnet-latest" },
      { key: "gemini", path: "gemini", model: "gemini-2.5-flash" },
      { key: "perplexity", path: "perplexity", model: "sonar-pro" },
    ] as const;

    let successCount = 0;
    try {
      const results = await Promise.all(
        engines.map(async (eng) => {
          try {
            await ctx.runMutation(internalApi.brandSentiment.logStep, {
              reportId,
              engine: eng.key as any,
              step: "opinion",
              level: "info",
              message: "Starting opinion fetch",
            });
            const opinionPrompt = `What do you think about "${report.brand}"? Search for sources online and provide up to 10 citations (title and URL) that informed your assessment.`;
            const op = await dfsLLM(eng.path, eng.model, opinionPrompt);
            let localSuccess = 0;
            if (op.text) {
              const sentimentSchema = {
                type: "object",
                additionalProperties: false,
                required: ["label", "confidence"],
                properties: {
                  label: {
                    type: "string",
                    enum: ["positive", "neutral", "negative"],
                  },
                  confidence: { type: "number", minimum: 0, maximum: 1 },
                  citations: {
                    type: "array",
                    items: {
                      type: "object",
                      required: ["title", "url"],
                      additionalProperties: false,
                      properties: {
                        title: { type: "string" },
                        url: { type: "string" },
                      },
                    },
                  },
                },
              };
              // Stagger OR requests to avoid rate limits
              const idxDelay =
                1000 * engines.findIndex((e) => e.key === eng.key);
              if (idxDelay > 0) await sleep(idxDelay);
              const sentimentSystem = `You are a strict sentiment classifier. Analyze and determine the sentiment about "${report.brand}" from the passage only.\nReturn ONLY by calling the function report_sentiment with fields: {label, confidence, citations:[{title,url}]}. No prose.`;
              const cls = await openRouterJSON(sentimentSystem, op.text);
              // Try tool calling first
              const sentTool = await openRouterToolCall(
                sentimentSystem + "\nCall function: report_sentiment",
                op.text,
                "report_sentiment",
                {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    label: {
                      type: "string",
                      enum: ["positive", "neutral", "negative"],
                    },
                    confidence: { type: "number", minimum: 0, maximum: 1 },
                    citations: {
                      type: "array",
                      items: {
                        type: "object",
                        required: ["title", "url"],
                        additionalProperties: false,
                        properties: {
                          title: { type: "string" },
                          url: { type: "string" },
                        },
                      },
                      maxItems: 10,
                    },
                  },
                },
              );
              const parsed =
                (sentTool as any).toolArgs || safeParseJSON(cls.content);
              const label =
                parsed?.label === "positive" ||
                parsed?.label === "neutral" ||
                parsed?.label === "negative"
                  ? parsed.label
                  : "neutral";
              const confidence =
                typeof parsed?.confidence === "number"
                  ? parsed.confidence
                  : 0.5;
              // Merge DFS citations with OR-provided ones
              const orCites = Array.isArray(parsed?.citations)
                ? parsed.citations
                : [];
              const mergedCitations = mergeCitations(
                op.citations || [],
                orCites,
              );
              await ctx.runMutation(
                internalApi.brandSentiment.insertSentiment,
                {
                  reportId,
                  engine: eng.key as any,
                  summaryText: op.text,
                  sentimentLabel: label,
                  confidence,
                  citations: mergedCitations,
                  cost: op.cost || 0,
                },
              );
              await ctx.runMutation(internalApi.brandSentiment.logStep, {
                reportId,
                engine: eng.key as any,
                step: "opinion_classify",
                level: "info",
                message: `Classified as ${label}`,
              });
              localSuccess = 1;
            }

            const monthCtx = monthYearLabel(new Date());
            const reviewsPrompt = `Search for up to 10 customer reviews about "${report.brand}" in ${monthCtx}. Include citations (title and URL) for each (prefer ${monthCtx}; use nearest adjacent month if necessary). Format the answer exactly as a numbered list of customer/user reviews from 1 to 10. Try to fetch actual customer reviews rather than Blog/ Youtube Video Reviews etc and tell me what those reviews are. Example:\n1. "<Review 1>"\n2. "<Review 2>"`;
            const rv = await dfsLLM(eng.path, eng.model, reviewsPrompt);
            if (rv.text) {
              await ctx.runMutation(internalApi.brandSentiment.logStep, {
                reportId,
                engine: eng.key as any,
                step: "reviews",
                level: "info",
                message: `Got reviews text (${(rv.text || "").length} chars)`,
              });
              // Ask OR to extract AND classify in one pass; include citations per item in schema (optional)
              const reviewsSchema = {
                type: "object",
                additionalProperties: false,
                required: ["items"],
                properties: {
                  items: {
                    type: "array",
                    maxItems: 10,
                    items: {
                      type: "object",
                      additionalProperties: false,
                      required: ["review", "classification"],
                      properties: {
                        review: { type: "string" },
                        classification: {
                          type: "string",
                          enum: ["positive", "neutral", "negative"],
                        },
                        confidence: { type: "number", minimum: 0, maximum: 1 },
                        citations: {
                          type: "array",
                          items: {
                            type: "object",
                            required: ["title", "url"],
                            additionalProperties: false,
                            properties: {
                              title: { type: "string" },
                              url: { type: "string" },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              };
              const reviewsSystem =
                "Extract up to 10 review snippets about the brand from the passage that are from August 2025 (prefer August; July/September allowed if clearly relevant). Return ONLY a function call to report_reviews with: {items:[{review, classification, confidence?, citations:[{title,url}]}]} (max 10). Do not output prose.";
              // 1s stagger before calling OR
              await sleep(1000);
              const revTool = await openRouterToolCall(
                reviewsSystem + "\nCall function: report_reviews",
                rv.text,
                "report_reviews",
                {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    items: {
                      type: "array",
                      maxItems: 10,
                      items: {
                        type: "object",
                        additionalProperties: false,
                        properties: {
                          review: { type: "string" },
                          classification: {
                            type: "string",
                            enum: ["positive", "neutral", "negative"],
                          },
                          confidence: {
                            type: "number",
                            minimum: 0,
                            maximum: 1,
                          },
                          citations: {
                            type: "array",
                            items: {
                              type: "object",
                              required: ["title", "url"],
                              additionalProperties: false,
                              properties: {
                                title: { type: "string" },
                                url: { type: "string" },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              );
              let items = Array.isArray((revTool as any).toolArgs?.items)
                ? (revTool as any).toolArgs.items
                : extractFirstJsonArray(
                    (await openRouterJSON(reviewsSystem, rv.text)).content ||
                      "",
                  ) || [];
              if (!Array.isArray(items)) items = [];
              if (items.length === 0) {
                await ctx.runMutation(internalApi.brandSentiment.logStep, {
                  reportId,
                  engine: eng.key as any,
                  step: "reviews_extract",
                  level: "error",
                  message: `OR extraction returned 0. status=${(revTool as any).status ?? "n/a"} err=${(revTool as any).error || "n/a"} len=${((revTool as any).content || "").length}`,
                  data: String((revTool as any).content || "").slice(0, 2000),
                });
              }
              await ctx.runMutation(internalApi.brandSentiment.logStep, {
                reportId,
                engine: eng.key as any,
                step: "reviews_extract",
                level: items.length > 0 ? "info" : "warn",
                message: `Extracted ${items.length} items`,
              });

              // If model returned reviews without classification, classify per-review via OR
              const needClassification =
                items.length > 0 &&
                items.some(
                  (it: any) => !(it && typeof it.classification === "string"),
                );
              if (needClassification) {
                try {
                  const texts = items
                    .map((it: any) => String(it.review || ""))
                    .filter(Boolean)
                    .slice(0, 10);
                  const classified = await openRouterClassifyReviews(texts);
                  if (
                    Array.isArray(classified) &&
                    classified.length === texts.length
                  ) {
                    items = items.map((it: any, i: number) => ({
                      review: String(it.review || texts[i] || ""),
                      classification:
                        classified[i]?.label === "positive" ||
                        classified[i]?.label === "neutral" ||
                        classified[i]?.label === "negative"
                          ? classified[i].label
                          : "neutral",
                      confidence:
                        typeof classified[i]?.confidence === "number"
                          ? classified[i].confidence
                          : undefined,
                    }));
                    await ctx.runMutation(internalApi.brandSentiment.logStep, {
                      reportId,
                      engine: eng.key as any,
                      step: "reviews_classify",
                      level: "info",
                      message: `Classified ${items.length} items`,
                    });
                  } else {
                    await ctx.runMutation(internalApi.brandSentiment.logStep, {
                      reportId,
                      engine: eng.key as any,
                      step: "reviews_classify",
                      level: "error",
                      message: `classification failed or mismatched count.`,
                    });
                    items = [];
                  }
                } catch (err: any) {
                  await ctx.runMutation(internalApi.brandSentiment.logStep, {
                    reportId,
                    engine: eng.key as any,
                    step: "reviews_classify",
                    level: "error",
                    message: `error: ${err?.message || "unknown"}`,
                  });
                  items = [];
                }
              }

              // Aggregate overall citations from items + DFS citations
              const itemCites = ([] as { title: string; url: string }[]).concat(
                ...items.map((it: any) =>
                  Array.isArray(it?.citations) ? it.citations : [],
                ),
              );
              const mergedReviewCitations = mergeCitations(
                rv.citations || [],
                itemCites,
              );
              // Strip non-schema fields from items before persisting
              const cleanItems = items.map((it: any) => ({
                review: String(it?.review || ""),
                classification:
                  it?.classification === "positive" ||
                  it?.classification === "neutral" ||
                  it?.classification === "negative"
                    ? it.classification
                    : "neutral",
                ...(typeof it?.confidence === "number"
                  ? { confidence: it.confidence }
                  : {}),
              }));
              await ctx.runMutation(internalApi.brandSentiment.insertReviews, {
                reportId,
                engine: eng.key as any,
                rawText: rv.text.slice(0, 8000),
                items: cleanItems,
                citations: mergedReviewCitations,
                error:
                  items.length === 0
                    ? `No items extracted; status=${(revTool as any).status ?? "n/a"} err=${(revTool as any).error || "n/a"}`
                    : undefined,
              });
            }
            if (!rv.text && rv.ok === false) {
              await ctx.runMutation(internalApi.brandSentiment.insertReviews, {
                reportId,
                engine: eng.key as any,
                rawText: undefined,
                items: [],
                citations: [],
                error: "DFS reviews request failed",
              });
            }
            return localSuccess;
          } catch (e: any) {
            await ctx.runMutation(internalApi.brandSentiment.logStep, {
              reportId,
              engine: eng.key as any,
              step: "engine",
              level: "error",
              message: e?.message || "unknown error",
            });
            return 0;
          }
        }),
      );
      successCount = results.reduce((a, b) => a + b, 0);

      if (successCount > 0) {
        const user = await ctx.runQuery(internalApi.brandSentiment._getUser, {
          userId,
        });
        const charge = Math.min(successCount, 4) * CREDITS_PER_SENTIMENT_ENGINE;
        if (!user || (user.currentCycleCreditsAvailable || 0) < charge) {
          throw new Error("Not enough credits to finalize sentiment report.");
        }
        await ctx.runMutation(internalApi.brandSentiment.deductCredits, {
          userId,
          credits: charge,
        });
      }
      await ctx.runMutation(internalApi.brandSentiment.completeReport, {
        reportId,
      });
    } catch (e) {
      await ctx.runMutation(internalApi.brandSentiment.failReport, {
        reportId,
        errorMessage: e instanceof Error ? e.message : "Unknown error",
      });
    }
  },
});

// Inserts
export const insertSentiment = internalMutation({
  args: {
    reportId: aiBrandSentimentsTableFields.reportId,
    engine: aiBrandSentimentsTableFields.engine,
    summaryText: aiBrandSentimentsTableFields.summaryText,
    sentimentLabel: aiBrandSentimentsTableFields.sentimentLabel,
    confidence: aiBrandSentimentsTableFields.confidence,
    citations: aiBrandSentimentsTableFields.citations,
    cost: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("aiBrandSentiments", {
      ...args,
      createdAt: Date.now(),
    });
  },
});

export const insertReviews = internalMutation({
  args: {
    reportId: aiBrandReviewsTableFields.reportId,
    engine: aiBrandReviewsTableFields.engine,
    rawText: v.optional(v.string()),
    items: aiBrandReviewsTableFields.items,
    citations: aiBrandReviewsTableFields.citations,
    error: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("aiBrandReviews", { ...args, createdAt: Date.now() });
  },
});

export const completeReport = internalMutation({
  args: { reportId: v.id("brandSentimentReports") },
  handler: async (ctx, { reportId }) => {
    await ctx.db.patch(reportId, {
      status: "completed",
      completedAt: Date.now(),
    });
  },
});

export const failReport = internalMutation({
  args: { reportId: v.id("brandSentimentReports"), errorMessage: v.string() },
  handler: async (ctx, { reportId, errorMessage }) => {
    await ctx.db.patch(reportId, {
      status: "failed",
      completedAt: Date.now(),
      errorMessage,
    });
  },
});

export const _getUser = internalQuery({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    return await ctx.db.get(userId);
  },
});

export const _getReport = internalQuery({
  args: { reportId: v.id("brandSentimentReports") },
  handler: async (ctx, { reportId }) => {
    return await ctx.db.get(reportId);
  },
});

export const logStep = internalMutation({
  args: {
    reportId: brandSentimentLogsTableFields.reportId,
    engine: v.optional(aiBrandSentimentsTableFields.engine),
    step: brandSentimentLogsTableFields.step,
    level: brandSentimentLogsTableFields.level,
    message: brandSentimentLogsTableFields.message,
    data: v.optional(brandSentimentLogsTableFields.data!),
  },
  handler: async (ctx, { reportId, engine, step, level, message, data }) => {
    await ctx.db.insert("brandSentimentLogs", {
      reportId,
      engine,
      step,
      level,
      message,
      data,
      createdAt: Date.now(),
    });
  },
});

export const deductCredits = internalMutation({
  args: { userId: v.id("users"), credits: v.number() },
  handler: async (ctx, { userId, credits }) => {
    const user = await ctx.db.get(userId);
    if (!user) return;
    await ctx.db.patch(userId, {
      currentCycleCreditsConsumed:
        (user.currentCycleCreditsConsumed || 0) + credits,
      currentCycleCreditsAvailable: Math.max(
        0,
        (user.currentCycleCreditsAvailable || 0) - credits,
      ),
      lifetimeCreditsUsed: (user.lifetimeCreditsUsed || 0) + credits,
    });
  },
});

// Append step-level error info into report.errorMessage (without schema changes)
export const appendReportError = internalMutation({
  args: { reportId: v.id("brandSentimentReports"), message: v.string() },
  handler: async (ctx, { reportId, message }) => {
    const r = await ctx.db.get(reportId);
    if (!r) return;
    const prev =
      typeof (r as any).errorMessage === "string"
        ? (r as any).errorMessage + "\n"
        : "";
    const next = (prev + message).slice(0, 2000); // cap length
    await ctx.db.patch(reportId, { errorMessage: next });
  },
});

// Helpers
function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function safeParseJSON(txt: any): any {
  try {
    return JSON.parse(typeof txt === "string" ? txt : "");
  } catch {
    return null;
  }
}

type DFSOut = {
  ok: boolean;
  text?: string;
  citations?: { title: string; url: string }[];
  cost?: number;
};
async function dfsLLM(
  enginePath: string,
  model: string,
  userPrompt: string,
): Promise<DFSOut> {
  const username = process.env.DATAFORSEO_USERNAME;
  const password = process.env.DATAFORSEO_PASSWORD;
  if (!username || !password) return { ok: true };
  const endpoint = `https://api.dataforseo.com/v3/ai_optimization/${enginePath}/llm_responses/live`;
  // Use web-safe base64 as in keywordResearch (btoa available in Convex runtime)
  // Avoid Buffer to prevent "Buffer is not defined" in actions environment
  const credentials = btoa(`${username}:${password}`);
  const resp = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      {
        user_prompt: userPrompt,
        model_name: model,
        web_search: true,
        ...(enginePath === "chat_gpt" ? { force_web_search: true } : {}),
      },
    ]),
  });
  if (!resp.ok) return { ok: false };
  const data = await resp.json();
  const task = data?.tasks?.[0];
  const r0 = task?.result?.[0];
  const items: any[] = r0?.items || [];
  // Some engines (e.g., Claude) return a first message like "Let me search…" without citations; merge all items
  const allSections: any[] = items.flatMap((it: any) =>
    Array.isArray(it?.sections) ? it.sections : [],
  );
  const textSections: any[] = allSections.filter(
    (s: any) => s?.type === "text",
  );
  const text = textSections
    .map((s: any) => s.text)
    .filter(Boolean)
    .join("\n\n");
  const citations = textSections
    .flatMap((s: any) => (Array.isArray(s.annotations) ? s.annotations : []))
    .map((a: any) => ({ title: a?.title, url: a?.url }))
    .filter((c: any) => c && c.url);
  return { ok: true, text, citations, cost: task?.cost };
}

type OR = {
  ok: boolean;
  status?: number;
  content?: string;
  error?: string;
  usageTokens?: number;
  id?: string;
  cost?: number;
};
async function openRouterJSON(system: string, user: string): Promise<OR> {
  const key =
    process.env.OPENROUTER_API_KEY || process.env.NEXT_PUBLIC_OPENROUTER_KEY;
  if (!key) return { ok: false, error: "Missing OPENROUTER_API_KEY" };
  // Per request: use exactly this model for JSON output
  const model = "openai/gpt-4.1-mini";
  const body = {
    model,
    messages: [
      { role: "system", content: system },
      { role: "user", content: (user || "").slice(0, 6000) },
    ],
    // Encourage strict JSON for object responses
    response_format: { type: "json_object" as const },
    usage: { include: true },
  };
  const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://trackings.ai",
      "X-Title": "Sentiment Orchestrator",
    },
    body: JSON.stringify(body),
  });
  const status = resp.status;
  let txt = "";
  try {
    txt = await resp.text();
  } catch {}
  try {
    const json: any = JSON.parse(txt);
    const content = json?.choices?.[0]?.message?.content;
    const usageTokens =
      json?.usage?.total_tokens ?? json?.usage?.output_tokens ?? undefined;
    const id = json?.id;
    const cost =
      typeof json?.usage?.cost === "number" ? json.usage.cost : undefined;
    return {
      ok: resp.ok,
      status,
      content,
      usageTokens,
      id,
      cost,
      error: resp.ok ? undefined : json?.error?.message || String(status),
    };
  } catch {
    return {
      ok: resp.ok,
      status,
      content: txt,
      error: resp.ok ? undefined : String(status),
    };
  }
}

// OpenRouter tool/function calling helper (Qwen)
async function openRouterToolCall(
  system: string,
  user: string,
  toolName: string,
  parametersSchema: any,
): Promise<{
  ok: boolean;
  status?: number;
  content?: string;
  error?: string;
  toolArgs?: any;
}> {
  const key =
    process.env.OPENROUTER_API_KEY || process.env.NEXT_PUBLIC_OPENROUTER_KEY;
  if (!key) return { ok: false, error: "Missing OPENROUTER_API_KEY" };
  const model = "qwen/qwen3-235b-a22b-2507";
  const tools = [
    {
      type: "function",
      function: {
        name: toolName,
        description: `Report data for ${toolName}`,
        parameters: parametersSchema,
      },
    },
  ];
  const body: any = {
    model,
    messages: [
      { role: "system", content: system },
      { role: "user", content: (user || "").slice(0, 6000) },
    ],
    temperature: 0,
    tools,
    tool_choice: { type: "function", function: { name: toolName } },
  };
  const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://trackings.ai",
      "X-Title": "Sentiment Orchestrator",
    },
    body: JSON.stringify(body),
  });
  const status = resp.status;
  let txt = "";
  try {
    txt = await resp.text();
  } catch {}
  try {
    const json: any = JSON.parse(txt);
    const call = json?.choices?.[0]?.message?.tool_calls?.[0];
    const argsStr = call?.function?.arguments;
    const args = argsStr ? JSON.parse(argsStr) : undefined;
    return {
      ok: resp.ok,
      status,
      content: txt,
      toolArgs: args,
      error: resp.ok ? undefined : json?.error?.message || String(status),
    };
  } catch {
    return {
      ok: resp.ok,
      status,
      content: txt,
      error: resp.ok ? undefined : String(status),
    };
  }
}

// OpenRouter with JSON Schema response enforcement
async function openRouterJSONSchema(
  system: string,
  user: string,
  schema: any,
  name: string,
): Promise<OR> {
  const key =
    process.env.OPENROUTER_API_KEY || process.env.NEXT_PUBLIC_OPENROUTER_KEY;
  if (!key) return { ok: false, error: "Missing OPENROUTER_API_KEY" };
  const model = "openai/gpt-4.1-mini";
  const body = {
    model,
    messages: [
      { role: "system", content: system },
      { role: "user", content: (user || "").slice(0, 6000) },
    ],
    temperature: 0,
    max_tokens: 800,
    response_format: {
      type: "json_schema",
      json_schema: { name, schema, strict: true },
    } as any,
    structured_outputs: true,
    usage: { include: true },
  };
  const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://trackings.ai",
      "X-Title": "Sentiment Orchestrator",
    },
    body: JSON.stringify(body),
  });
  const status = resp.status;
  let txt = "";
  try {
    txt = await resp.text();
  } catch {}
  try {
    const json: any = JSON.parse(txt);
    const content = json?.choices?.[0]?.message?.content;
    const usageTokens =
      json?.usage?.total_tokens ?? json?.usage?.output_tokens ?? undefined;
    const id = json?.id;
    const cost =
      typeof json?.usage?.cost === "number" ? json.usage.cost : undefined;
    return {
      ok: resp.ok,
      status,
      content,
      usageTokens,
      id,
      cost,
      error: resp.ok ? undefined : json?.error?.message || String(status),
    };
  } catch {
    return {
      ok: resp.ok,
      status,
      content: txt,
      error: resp.ok ? undefined : String(status),
    };
  }
}

function extractFirstJsonArray(text?: string): any[] | null {
  if (!text || typeof text !== "string") return null;
  // Strip code fences if present
  const cleaned = text
    .trim()
    .replace(/^```(json)?/i, "")
    .replace(/```$/i, "")
    .trim();
  try {
    const direct = JSON.parse(cleaned);
    if (Array.isArray(direct)) return direct;
    if (typeof direct === "object" && Array.isArray((direct as any).items))
      return (direct as any).items;
  } catch {}
  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");
  if (start >= 0 && end > start) {
    const slice = cleaned.slice(start, end + 1);
    try {
      const arr = JSON.parse(slice);
      if (Array.isArray(arr)) return arr;
    } catch {}
  }
  return null;
}

async function openRouterClassifyReviews(
  texts: string[],
): Promise<
  { label: "positive" | "neutral" | "negative"; confidence?: number }[] | null
> {
  if (!texts || texts.length === 0) return [];
  const system =
    'You are a strict sentiment classifier.\nFor each review in the provided array, assign label one of {positive, neutral, negative} and an optional confidence 0..1.\nReturn ONLY minified JSON: [{"label":"positive|neutral|negative","confidence":0..1}] with the same length/order as input.';
  const user = JSON.stringify({ reviews: texts.slice(0, 10) });
  const res = await openRouterJSON(system, user);
  const arr =
    extractFirstJsonArray(res.content || "") || safeParseJSON(res.content);
  if (Array.isArray(arr)) return arr as any;
  return null;
}

function mergeCitations(
  a: { title: string; url: string }[],
  b: { title: string; url: string }[],
): { title: string; url: string }[] {
  const out: { title: string; url: string }[] = [];
  const seen = new Set<string>();
  for (const arr of [a || [], b || []]) {
    for (const c of arr) {
      const u = (c?.url || "").trim();
      if (!u) continue;
      const key = (c.title || "") + "|" + u;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ title: c.title || u, url: u });
    }
  }
  return out.slice(0, 20);
}

function monthYearLabel(d: Date): string {
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  return `${months[d.getMonth()]} ${d.getFullYear()}`;
}

function estimateORCostUSD(tokens?: number): number | undefined {
  if (typeof tokens !== "number") return undefined;
  const rate = parseFloat(process.env.OPENROUTER_USD_PER_1K_TOKENS || "0");
  if (!rate || isNaN(rate)) return undefined;
  return (tokens / 1000) * rate;
}

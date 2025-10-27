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
import { BRAND_SENTIMENT_FLAT_CREDITS } from "./const";
import {
  brandSentimentReportsTableFields,
  aiBrandSentimentsTableFields,
  aiBrandReviewsTableFields,
  brandSentimentLogsTableFields,
} from "./schema";
import { dfsLLM } from "./utils/dfs";
// dfsLLM kept local to avoid duplicate identifiers during incremental refactor
import {
  openRouterJSON,
  openRouterToolCall,
  openRouterClassifyReviews,
  extractFirstJsonArray,
  safeParseJSON,
} from "./utils/openrouter";
import { sleep, mergeCitations, monthYearLabel, normalizeCitations } from "./utils/misc";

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
    // Flat pricing for brand sentiment deep research
    const needed = BRAND_SENTIMENT_FLAT_CREDITS;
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
    // Deduct flat credits upfront for the deep research session
    await ctx.runMutation(internalApi.brandSentiment.logStep, {
      reportId,
      step: "billing",
      level: "info",
      message: `Charging flat ${BRAND_SENTIMENT_FLAT_CREDITS} credits for sentiment deep research`,
    } as any);
    await ctx.runMutation(internalApi.brandSentiment.deductCredits, {
      userId,
      credits: BRAND_SENTIMENT_FLAT_CREDITS,
      reportId,
    });
    const engines = [
      { key: "chatgpt", path: "chat_gpt", model: "gpt-4o-mini" },
      { key: "claude", path: "claude", model: "claude-sonnet-4-0" },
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
            const opinionPrompt = `What do you think about "${report.brand}" in terms of its standing in the industry, competition, quality, drawbacks, price? You may search the web, You will be giving your opinion instead of just information, but try to account for bias and avoid official sources as they will be more keen to praise their own product. Keep objective and don't mince your words and search for latest information and then give me your opinion.`;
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
              const sentimentSystem = `You are a strict sentiment classifier. Analyze and determine the sentiment about "${report.brand}" from the passage only.\nYou have to respond ONLY by calling the function report_sentiment with fields: {label, confidence, citations:[{title,url}]}. No prose. Make sure that you're not too lenient and not too strict as well. Try to be objective and if sentiment is bad surface that properly.`;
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
              const mergedCitations = await normalizeCitations(mergeCitations(
                op.citations || [],
                orCites,
              ));
              const orCostSent = ((sentTool as any)?.cost || 0) + (cls?.cost || 0);
              await ctx.runMutation(
                internalApi.brandSentiment.insertSentiment,
                {
                  reportId,
                  engine: eng.key as any,
                  summaryText: op.text,
                  sentimentLabel: label,
                  confidence,
                  citations: mergedCitations,
                  cost: (op.cost || 0) + orCostSent,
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
            const reviewsPrompt = `Search the web for up to 10 customer reviews about "${report.brand}". Include citations (title and URL), try to fetch the latest ones, you can do this by searching the web. Format the answer exactly as a numbered list of customer/user reviews from 1 to 10. Try to fetch actual customer reviews rather than Blog/ Youtube Video Reviews etc and tell me what those reviews are. Example:\n1. "<Review 1>"\n2. "<Review 2>"`;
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
              const reviewsSystem = `You are an information extractor. The user message contains a numbered list of customer reviews about "${report.brand}".
Requirements:
- Identify every numbered item in the form "1." ... "10." in the passage.
- For each numbered review you find, return one entry in items[], preserving the review text verbatim (trim whitespace).
- Do NOT skip items. If there are N numbered items, return exactly N items (max 10). Do not merge or summarize.
- Classify each item as positive/neutral/negative and include optional confidence 0..1.
- Include citations near each item when available.
- Prefer reviews from ${monthCtx}; allow adjacent months only when clearly tied to the same content.
Return ONLY a function call to report_reviews with: {items:[{review, classification, confidence?, citations:[{title,url}]}]}. No prose.`;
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
                : extractFirstJsonArray((await openRouterJSON(reviewsSystem, rv.text)).content || "") || [];
              const revToolCost = (revTool as any)?.cost || 0;
              let jsonFallbackCost = 0;
              if (!Array.isArray((revTool as any).toolArgs?.items)) {
                const costProbe = await openRouterJSON(reviewsSystem, rv.text);
                jsonFallbackCost = costProbe?.cost || 0;
              }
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
                  const classifyCost = classified?.cost || 0;
                  if (
                    classified && Array.isArray(classified.results) &&
                    classified.results.length === texts.length
                  ) {
                    const resArray = classified.results || [];
                    items = items.map((it: any, i: number) => ({
                      review: String(it.review || texts[i] || ""),
                      classification:
                        resArray[i]?.label === "positive" ||
                        resArray[i]?.label === "neutral" ||
                        resArray[i]?.label === "negative"
                          ? resArray[i].label
                          : "neutral",
                      confidence:
                        typeof resArray[i]?.confidence === "number"
                          ? resArray[i].confidence
                          : undefined,
                    }));
                    await ctx.runMutation(internalApi.brandSentiment.logStep, {
                      reportId,
                      engine: eng.key as any,
                      step: "reviews_classify",
                      level: "info",
                      message: `Classified ${items.length} items`,
                    });
                    // Attach total reviews cost when saving below via closure vars
                    (globalThis as any).__reviewsClassifyCost = classifyCost;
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
              const mergedReviewCitations = await normalizeCitations(mergeCitations(
                rv.citations || [],
                itemCites,
              ));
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
              const totalReviewsCost = (rv.cost || 0) + revToolCost + jsonFallbackCost + ((globalThis as any).__reviewsClassifyCost || 0);
              delete (globalThis as any).__reviewsClassifyCost;
              await ctx.runMutation(internalApi.brandSentiment.insertReviews, {
                reportId,
                engine: eng.key as any,
                rawText: rv.text.slice(0, 8000),
                items: cleanItems,
                citations: mergedReviewCitations,
                cost: totalReviewsCost || 0,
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
                cost: rv.cost || 0,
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

      // No per-engine charge; billing done upfront as a flat fee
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
    cost: v.optional(v.number()),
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
  args: {
    userId: v.id("users"),
    credits: v.number(),
    reportId: v.optional(v.id("brandSentimentReports")),
  },
  handler: async (ctx, { userId, credits, reportId }) => {
    const user = await ctx.db.get(userId);
    if (!user) return;

    const balanceAfter = Math.max(
      0,
      (user.currentCycleCreditsAvailable || 0) - credits,
    );

    await ctx.db.patch(userId, {
      currentCycleCreditsConsumed:
        (user.currentCycleCreditsConsumed || 0) + credits,
      currentCycleCreditsAvailable: balanceAfter,
      lifetimeCreditsUsed: (user.lifetimeCreditsUsed || 0) + credits,
    });

    // Record transaction in credit ledger
    const { generateCreditDescription } = await import("./creditLedger");
    const description = generateCreditDescription("brand_sentiment", {});

    const metadata = reportId ? JSON.stringify({
      reportId,
    }) : undefined;

    await ctx.runMutation(internalApi.creditLedger.recordCreditTransactionInternal, {
      userId,
      amount: -credits,
      transactionType: "charge",
      operation: "brand_sentiment",
      description,
      resourceId: reportId,
      resourceType: "brandSentimentReport",
      metadata,
      balanceAfter,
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

// Helpers moved to ./utils (sleep, safeParseJSON)

// moved to utils/dfs.ts: DFSOut


// moved to utils/openrouter.ts: openRouterJSON and OR type

// moved to utils/openrouter.ts: openRouterToolCall

// moved to utils/openrouter.ts: openRouterJSONSchema

// moved to utils/openrouter.ts: extractFirstJsonArray

// moved to utils/openrouter.ts: openRouterClassifyReviews

// moved to utils/misc.ts: mergeCitations

// moved to utils/misc.ts: monthYearLabel

// moved: estimateORCostUSD in utils/openrouter (if needed)

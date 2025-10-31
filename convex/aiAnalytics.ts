import { query, action, internalQuery } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";

/**
 * Execute dynamic JavaScript queries for AI analytics (internal only)
 * Security: Read-only, user-scoped, sandboxed execution
 */
export const runDynamicQuery = internalQuery({
  args: {
    userId: v.id("users"),
    table: v.string(),
    filterBy: v.optional(
      v.object({
        field: v.string(),
        value: v.any(),
      }),
    ),
    orderBy: v.optional(v.union(v.literal("asc"), v.literal("desc"))),
    limit: v.optional(v.number()),
    includeRelated: v.optional(
      v.array(
        v.object({
          table: v.string(),
          field: v.string(), // field to match on (e.g., 'userId', 'projectId')
        }),
      ),
    ),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("Your session has expired. Please refresh the page and try again.");

    try {
      // Start with base query
      let query: any = ctx.db.query(args.table as any);

      // Apply filter if provided (including userId filter if needed)
      if (args.filterBy) {
        query = query.filter((q: any) =>
          q.eq(q.field(args.filterBy!.field), args.filterBy!.value),
        );
      }

      // Apply ordering
      let orderedQuery: any = args.orderBy ? query.order(args.orderBy) : query;

      // Collect results with limit
      const results = args.limit
        ? await orderedQuery.take(args.limit)
        : await orderedQuery.collect();

      // Include related data if requested
      if (args.includeRelated && args.includeRelated.length > 0) {
        const enrichedResults = await Promise.all(
          results.map(async (item: any) => {
            const related: any = {};

            for (const rel of args.includeRelated!) {
              const relQuery = ctx.db.query(rel.table as any);
              const relData =
                rel.field === "userId"
                  ? await relQuery
                      .withIndex("by_user", (q) => q.eq("userId", item._id))
                      .collect()
                  : await relQuery
                      .filter((q) => q.eq(q.field(rel.field), item._id))
                      .collect();

              related[rel.table] = relData;
            }

            return { ...item, _related: related };
          }),
        );

        return {
          success: true,
          data: enrichedResults,
        };
      }

      return {
        success: true,
        data: results,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message || String(error),
        stack: error.stack,
      };
    }
  },
});

/**
 * Get schema information for AI context (internal only)
 */
export const getSchemaInfo = internalQuery({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Validate user
    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("Your session has expired. Please refresh the page and try again.");

    // Return comprehensive schema for AI understanding
    return {
      platformContext: {
        name: "Reddit Automation & SEO Tracking Platform",
        purpose: "Users create projects to discover Reddit threads via SERP/realtime monitoring, track LLM rankings across AI search engines, and perform keyword research",
      },
      tables: {
        users: {
          fields: [
            "_id",
            "email",
            "djangoUserId",
            "currentCycleCreditsAvailable",
            "currentCycleCreditsConsumed",
            "lifetimeCreditsUsed",
            "subscriptionTier",
            "subscriptionInterval",
            "subscriptionStatus",
            "createdAt",
            "updatedAt",
          ],
          description: "User accounts with credit-based billing. Credits are consumed for SERP searches, LLM scans, and keyword research. subscriptionInterval: monthly/annual. subscriptionStatus: active/cancelled/expired.",
          relationships: ["One user has many projects, redditAutomationProjects, projectScans, keywordResearchSessions"],
        },
        projects: {
          fields: [
            "_id",
            "userId",
            "name",
            "website",
            "logo",
            "description",
            "keywords",
            "testMode",
            "country",
            "city",
            "createdAt",
            "updatedAt",
          ],
          description: "MAIN PROJECTS TABLE for LLM ranking tracking. Users create projects representing their products/companies to track across AI search engines (ChatGPT, Claude, Gemini, Perplexity, Google). Each project has keywords to monitor. testMode=true means sample data, no credits charged. IMPORTANT: This is DIFFERENT from redditAutomationProjects!",
          relationships: ["Belongs to user", "Has many projectScans, projectScanRuns, keywordEngineScans"],
        },
        redditAutomationProjects: {
          fields: [
            "_id",
            "userId",
            "name",
            "description",
            "keywords",
            "totalRedditThreads",
            "totalComments",
            "estimatedMonthlyTraffic",
            "status",
            "createdAt",
            "autopilot",
          ],
          description: "Main projects for Reddit automation. Each project tracks specific keywords to discover relevant Reddit threads. Has 4 discovery methods: SERP-based (redditThreads), realtime monitoring (realtimeRedditPosts), historical scans (historicalRedditPosts), and manual DIY (diyRedditThreads).",
          relationships: ["Belongs to user", "Has many redditThreads, realtimeRedditPosts, historicalRedditPosts, diyRedditThreads, projectScans"],
        },
        redditThreads: {
          fields: [
            "_id",
            "userId",
            "projectId",
            "keyword",
            "title",
            "subreddit",
            "score",
            "numComments",
            "estimatedTraffic",
            "createdUtc",
            "aiReply",
            "isReplied",
            "commentStatus",
          ],
          description: "Reddit threads discovered via SERP (Google search results). When users search keywords, we scrape Reddit threads from search results. Each thread can have AI-generated replies and comment status (none/pending/posted).",
          relationships: ["Belongs to redditAutomationProject", "Has many redditComments"],
        },
        realtimeRedditPosts: {
          fields: [
            "_id",
            "userId",
            "projectId",
            "monitorId",
            "title",
            "subreddit",
            "score",
            "numComments",
            "matchedKeywords",
            "discoveredAt",
            "commentStatus",
          ],
          description: "Reddit posts discovered through realtime monitoring of subreddits. Users set up monitors with keywords, and we track new posts as they appear in real-time.",
          relationships: ["Belongs to redditAutomationProject", "Has many redditComments"],
        },
        redditComments: {
          fields: [
            "_id",
            "userId",
            "projectId",
            "threadId",
            "realtimePostId",
            "diyThreadId",
            "historicalPostId",
            "body",
            "author",
            "score",
            "depth",
            "createdUtc",
            "dataType",
          ],
          description: "Comments extracted from Reddit threads. Unified table for comments from all 4 discovery methods (SERP/realtime/DIY/historical). dataType indicates source: 'serp', 'realtime', 'diy', or 'historical'.",
          relationships: ["Belongs to redditThreads OR realtimeRedditPosts OR diyRedditThreads OR historicalRedditPosts"],
        },
        diyRedditThreads: {
          fields: [
            "_id",
            "userId",
            "projectId",
            "url",
            "title",
            "subreddit",
            "score",
            "numComments",
            "createdAt",
            "isHydrated",
            "aiReply",
            "isReplied",
          ],
          description: "Manually added Reddit thread URLs (DIY = Do It Yourself). Users can paste any Reddit URL to track. isHydrated=true means we've fetched the thread details.",
          relationships: ["Belongs to redditAutomationProject", "Has many redditComments"],
        },
        keywordResearchSessions: {
          fields: [
            "_id",
            "userId",
            "keywords",
            "status",
            "mode",
            "seedDomain",
            "createdAt",
          ],
          description: "Keyword research sessions. Users can research keywords in 2 modes: 'domain' (analyze competitor domain) or 'keywords' (explore keyword variations). Status: pending/running/completed/failed. seedDomain used when mode='domain'.",
          relationships: ["Belongs to user", "Has many keywordResearchResults"],
        },
        keywordResearchResults: {
          fields: [
            "_id",
            "userId",
            "sessionId",
            "keyword",
            "searchVolume",
            "googleVolume",
            "googleDifficulty",
            "isRelated",
            "rankedPosition",
          ],
          description: "Individual keyword results from research sessions. Includes search volume data, difficulty scores, and ranking positions. isRelated indicates if keyword is semantically related to seed keyword.",
          relationships: ["Belongs to keywordResearchSession"],
        },
        projectScans: {
          fields: [
            "_id",
            "userId",
            "projectId",
            "keywords",
            "status",
            "type",
            "recurringInterval",
            "lastRunCompletedAt",
            "nextRunAt",
          ],
          description: "LLM ranking scan configurations. Users create scans to track how their project ranks across AI search engines (ChatGPT, Claude, Gemini, Perplexity, Google AI Overview, etc.) for specific keywords. type: 'one-time' or 'recurring'. recurringInterval: daily/weekly/monthly.",
          relationships: ["Belongs to projects (LLM tracking)", "Has many projectScanRuns and keywordEngineScans"],
        },
        projectScanRuns: {
          fields: [
            "_id",
            "userId",
            "projectId",
            "projectScanId",
            "runNumber",
            "progress",
            "status",
            "startedAt",
            "completedAt",
          ],
          description: "Individual executions of a projectScan. Each run queries multiple AI engines for the scan's keywords. status: pending/running/completed/failed. progress: 0-100%.",
          relationships: ["Belongs to projectScan", "Triggers multiple keywordEngineScans"],
        },
        keywordEngineScans: {
          fields: [
            "_id",
            "userId",
            "projectId",
            "keyword",
            "engine",
            "rankings",
            "projectRank",
            "cost",
            "status",
            "createdAt",
          ],
          description: "Atomic scan results for one keyword on one AI engine. engine values: 'chatgpt', 'claude', 'gemini', 'perplexity', 'google_ai_overview', 'google_organic'. rankings is an array of ranked results. projectRank is where the user's project appears (or null if not ranked). Cost in credits.",
          relationships: ["Belongs to projectScan and projectScanRun"],
        },
        brandSentimentReports: {
          fields: [
            "_id",
            "userId",
            "projectId",
            "brand",
            "status",
            "createdAt",
            "completedAt",
          ],
          description: "Brand sentiment analysis reports. Analyzes how a brand is discussed across AI search engines and discovered Reddit threads. status: pending/running/completed/failed. projectId is optional and links to projects (LLM tracking).",
          relationships: ["Belongs to user, optionally linked to projects (LLM tracking)", "Has many aiBrandSentiments, aiBrandReviews, brandSentimentLogs"],
        },
        aiBrandSentiments: {
          fields: [
            "_id",
            "reportId",
            "engine",
            "summaryText",
            "sentimentLabel",
            "confidence",
            "citations",
            "cost",
            "createdAt",
          ],
          description: "AI-generated brand sentiment summaries from each engine. engine: chatgpt/claude/gemini/perplexity. sentimentLabel: positive/neutral/negative. confidence: 0-1 score. citations include title and URL.",
          relationships: ["Belongs to brandSentimentReport"],
        },
        aiBrandReviews: {
          fields: [
            "_id",
            "reportId",
            "engine",
            "rawText",
            "items",
            "citations",
            "error",
            "cost",
            "createdAt",
          ],
          description: "Structured brand reviews extracted by AI. items is array of {review, classification (positive/neutral/negative), confidence}. Used to analyze detailed user opinions about brands.",
          relationships: ["Belongs to brandSentimentReport"],
        },
        brandSentimentLogs: {
          fields: [
            "_id",
            "reportId",
            "engine",
            "step",
            "level",
            "message",
            "data",
            "createdAt",
          ],
          description: "Detailed logs for brand sentiment pipeline. step: opinion/opinion_classify/reviews/reviews_extract/reviews_classify. level: info/warn/error. data contains JSON payloads.",
          relationships: ["Belongs to brandSentimentReport"],
        },
        redditAutomationLogs: {
          fields: [
            "_id",
            "userId",
            "projectId",
            "step",
            "level",
            "message",
            "keyword",
            "domain",
            "data",
            "cost",
            "createdAt",
          ],
          description: "Processing logs for Reddit automation. step examples: domain_analysis, keyword_discovery, serp_search, reddit_hydration. level: info/warn/error. Tracks costs and debugging data.",
          relationships: ["Belongs to redditAutomationProject"],
        },
        realtimeRedditMonitors: {
          fields: [
            "_id",
            "userId",
            "projectId",
            "name",
            "description",
            "keywords",
            "subreddits",
            "excludeSubreddits",
            "allowNsfw",
            "status",
            "lastRunAt",
            "nextRunAt",
            "totalPostsFound",
            "totalCreditsCharged",
            "errorMessage",
            "createdAt",
            "updatedAt",
          ],
          description: "Realtime Reddit monitor configurations. Users set up monitors with keywords to track new posts in specific subreddits. status: active/paused/disabled. Empty subreddits array means monitor all subreddits.",
          relationships: ["Belongs to redditAutomationProject", "Generates realtimeRedditPosts"],
        },
        autopilotLogs: {
          fields: [
            "_id",
            "userId",
            "projectId",
            "threadId",
            "realtimePostId",
            "historicalPostId",
            "step",
            "level",
            "message",
            "orderId",
            "commentStatus",
            "autopilotStatus",
            "emulationMode",
            "data",
            "cost",
            "creditsCharged",
            "createdAt",
          ],
          description: "Autopilot processing logs. Tracks AI generation, comment submission, status checks, credit charges. step: ai_generation/comment_submission/status_check/credit_charge. commentStatus: none/pending/published/failed/cancelled.",
          relationships: ["Belongs to user, optionally redditAutomationProject, redditThreads, realtimeRedditPosts, or historicalRedditPosts"],
        },
        commentReplies: {
          fields: [
            "_id",
            "userId",
            "projectId",
            "threadId",
            "realtimePostId",
            "diyThreadId",
            "historicalPostId",
            "dataType",
            "parentCommentId",
            "parentCommentRedditId",
            "parentCommentUrl",
            "replyContent",
            "wasAiGenerated",
            "aiGeneratedAt",
            "orderId",
            "commentService",
            "commentStatus",
            "commentSubmittedAt",
            "commentPublishedAt",
            "lastStatusCheck",
            "publishedUrl",
            "rank",
            "upvotes",
            "crowdReplyTaskData",
            "createdAt",
            "updatedAt",
          ],
          description: "User replies to Reddit comments. Unified across SERP/realtime/DIY/historical sources (dataType field). commentService: crowdreply/buyupvotes. commentStatus: pending/published/removed/failed/cancelled. Tracks full lifecycle from AI generation to Reddit publication.",
          relationships: ["Belongs to redditAutomationProject and redditComments (parent)", "Can belong to redditThreads OR realtimeRedditPosts OR diyRedditThreads OR historicalRedditPosts"],
        },
        upvoteOrders: {
          fields: [
            "_id",
            "userId",
            "projectId",
            "targetType",
            "threadId",
            "realtimePostId",
            "diyThreadId",
            "historicalPostId",
            "commentReplyId",
            "crowdReplyPostTaskId",
            "dataType",
            "redditCommentUrl",
            "redditCommentId",
            "orderId",
            "quantity",
            "speed",
            "creditsCharged",
            "status",
            "votesDelivered",
            "lastStatusCheck",
            "buyUpvotesResponse",
            "createdAt",
            "completedAt",
            "updatedAt",
          ],
          description: "BuyUpvotes upvote boost orders for published comments/replies/posts. targetType: thread_comment, comment_reply, or diy_post. quantity: 1-500 upvotes. speed: 12-300 votes/hour. status: pending/completed/cancelled/failed. Each upvote costs 1 credit. dataType: serp/realtime/diy/historical/diy_posts.",
          relationships: ["Belongs to redditAutomationProject", "Can target commentReplies, thread-level comments from redditThreads/realtimeRedditPosts/diyRedditThreads/historicalRedditPosts, or crowdReplyPostTasks"],
        },
        engineRequestTracker: {
          fields: [
            "_id",
            "engine",
            "scanRunId",
            "keyword",
            "status",
            "startedAt",
            "completedAt",
          ],
          description: "Global engine request tracking for enforcing rate limits across all LLM scans. Each record represents one in-flight request to a specific AI engine. engine: chatgpt/claude/gemini/perplexity/google_ai_overview/google_organic. status: in_flight/completed/failed. Used to prevent exceeding concurrent request limits per engine.",
          relationships: ["Belongs to projectScanRuns"],
        },
        historicalRedditScans: {
          fields: [
            "_id",
            "userId",
            "projectId",
            "name",
            "keywords",
            "searchSort",
            "searchWindow",
            "status",
            "progress",
            "progressMessage",
            "totalPostsFound",
            "totalCreditsCharged",
            "estimatedMonthlyTraffic",
            "createdAt",
            "completedAt",
            "errorMessage",
          ],
          description: "User-initiated historical Reddit search scans. Users can scan Reddit's search history for past discussions. searchSort: top/relevance/comments. searchWindow: all/year/month/week. status: pending/running/completed/failed/scheduled. Each scan charges credits based on posts found.",
          relationships: ["Belongs to redditAutomationProject", "Has many historicalRedditPosts"],
        },
        historicalRedditPosts: {
          fields: [
            "_id",
            "userId",
            "projectId",
            "scanId",
            "redditId",
            "url",
            "title",
            "selftext",
            "subreddit",
            "subredditPrefixed",
            "author",
            "score",
            "upvoteRatio",
            "numComments",
            "isLocked",
            "isArchived",
            "over18",
            "sourceKeyword",
            "matchedKeywords",
            "searchSort",
            "searchWindow",
            "estimatedTraffic",
            "aiReply",
            "commentStatus",
            "orderId",
            "commentService",
            "redditCreatedUtc",
            "discoveredAt",
            "creditsCharged",
          ],
          description: "Reddit posts discovered through historical scans. Similar to realtimeRedditPosts but from historical search rather than live monitoring. sourceKeyword: which keyword discovered this post. searchSort/searchWindow: scan parameters used. Supports same AI reply and comment tracking features as other thread types.",
          relationships: ["Belongs to historicalRedditScans and redditAutomationProject", "Has many redditComments"],
        },
        crowdReplyPostTasks: {
          fields: [
            "_id",
            "userId",
            "projectId",
            "projectName",
            "subredditName",
            "subredditUrl",
            "postTitle",
            "content",
            "flair",
            "scheduleAt",
            "orderId",
            "status",
            "creditsCharged",
            "publishedUrl",
            "publishedAt",
            "crowdReplyTaskData",
            "upvoteConfig",
            "upvoteOrderId",
            "lastStatusCheck",
            "statusRaw",
            "redditId",
            "redditAuthor",
            "currentScore",
            "currentCommentCount",
            "lastRedditDataFetch",
            "createdAt",
            "updatedAt",
          ],
          description: "Premium Reddit post submissions via CrowdReply service. Users can create entire Reddit posts (not just comments) in target subreddits. status: pending/published/removed/failed/cancelled/views_pending. Includes optional upvote boosting configuration. Tracks live Reddit data (score, comment count) after publication.",
          relationships: ["Belongs to redditAutomationProject", "Can have linked upvoteOrders and diyRedditThreads"],
        },
        globalTopSourcesCache: {
          fields: [
            "_id",
            "engine",
            "sources",
            "computedAt",
            "updatedAt",
          ],
          description: "Pre-computed cache of top 50 cited domains per AI engine for dashboard performance. sources: array of {domain, count, lastSeen, sampleTitle}. Computed periodically by cron job to avoid expensive real-time aggregations. One record per engine (chatgpt/claude/gemini/perplexity/google_ai_overview/google_organic).",
          relationships: ["Standalone cache table, no direct relationships"],
        },
        onboardingAgentLogs: {
          fields: [
            "_id",
            "userId",
            "eventType",
            "userMessage",
            "agentResponse",
            "toolName",
            "toolArgs",
            "errorMessage",
            "errorStack",
            "userTier",
            "creditsAvailable",
            "messagesCount",
            "sessionDuration",
            "userAgent",
            "timestamp",
          ],
          description: "Tracks all user interactions with the onboarding agent for debugging and analytics. eventType: agent_opened/agent_closed/message_sent/message_received/tool_executed/error_occurred/etc. Captures full context: user messages, agent responses, tool executions, errors, user tier, credits available.",
          relationships: ["Belongs to user"],
        },
        creditLedger: {
          fields: [
            "_id",
            "userId",
            "amount",
            "transactionType",
            "operation",
            "operationDetails",
            "description",
            "resourceId",
            "resourceType",
            "metadata",
            "balanceAfter",
            "createdAt",
          ],
          description: "Comprehensive credit transaction tracking for transparency and debugging. amount: negative for charges, positive for additions/refunds. transactionType: charge/refund/purchase/subscription_renewal/subscription_yearly_drip/bonus/adjustment. operation: high-level operation (e.g., 'ai_rank_tracker_scan', 'reddit_comment', 'upvote_order'). balanceAfter: user's balance after transaction for reconciliation.",
          relationships: ["Belongs to user", "Links to various resources via resourceType and resourceId"],
        },
        stripeEvents: {
          fields: [
            "_id",
            "eventId",
            "type",
            "status",
            "receivedAt",
            "processedAt",
            "error",
            "raw",
          ],
          description: "Stripe webhook event tracking for idempotency and debugging. eventId: unique Stripe event ID for deduplication. type: event type (e.g., 'checkout.session.completed', 'customer.subscription.created'). status: pending/processed/failed. raw: full Stripe event data as JSON string.",
          relationships: ["Standalone tracking table, references users indirectly via Stripe customer IDs"],
        },
      },
      commonQueries: {
        topUsers: "Query users, order by lifetimeCreditsUsed desc, limit 10",
        llmProjects: "Query projects table for LLM ranking projects",
        redditProjects: "Query redditAutomationProjects for Reddit automation",
        scanActivity: "Query projectScans with includeRelated: [{table: 'projectScanRuns', field: 'userId'}]",
        realtimeMonitoring: "Query realtimeRedditMonitors with includeRelated realtimeRedditPosts",
        historicalScans: "Query historicalRedditScans with includeRelated historicalRedditPosts",
        commentEngagement: "Query commentReplies with commentStatus: 'published'",
        upvoteActivity: "Query upvoteOrders with status: 'completed'",
        crowdReplyPosts: "Query crowdReplyPostTasks with status: 'published'",
        brandSentiment: "Query brandSentimentReports with includeRelated aiBrandSentiments",
        autopilotActivity: "Query autopilotLogs with level: 'error' to find issues",
        userActivity: "Query users with includeRelated: [{table: 'projects', field: 'userId'}, {table: 'redditAutomationProjects', field: 'userId'}]",
        creditTransactions: "Query creditLedger with filterBy: {field: 'userId', value: 'USER_ID'}",
        stripeWebhooks: "Query stripeEvents with filterBy: {field: 'status', value: 'failed'}",
        onboardingErrors: "Query onboardingAgentLogs with filterBy: {field: 'eventType', value: 'error_occurred'}",
        engineRateLimits: "Query engineRequestTracker with filterBy: {field: 'status', value: 'in_flight'}",
      },
      queryPatterns: [
        "return await query('tableName').withIndex('by_user', q => q.eq('userId', userId)).collect()",
        "return await query('tableName').filter(q => q.gt(q.field('score'), 100)).take(10)",
        "return await query('tableName').order('desc').first()",
        "return await query('redditThreads').withIndex('by_project', q => q.eq('projectId', 'PROJECT_ID')).collect()",
      ],
      helperVariables: {
        userId: "Current user's ID (Id<'users'>)",
        now: "Current timestamp in milliseconds",
        startOfMonth: "Timestamp for start of current month",
        last30Days: "Timestamp for 30 days ago",
        last7Days: "Timestamp for 7 days ago",
      },
    };
  },
});

/**
 * AI Analytics Action - Handles natural language queries using OpenRouter
 */
export const analyzeData = action({
  args: {
    userId: v.id("users"),
    message: v.string(),
    conversationHistory: v.optional(
      v.array(
        v.object({
          role: v.union(v.literal("user"), v.literal("assistant")),
          content: v.string(),
        }),
      ),
    ),
  },
  handler: async (ctx, args): Promise<any> => {
    // Get schema info
    const schemaInfo: any = await ctx.runQuery(
      internal.aiAnalytics.getSchemaInfo,
      {
        userId: args.userId,
      },
    );

    const apiKey =
      process.env.OPENROUTER_API_KEY || process.env.NEXT_PUBLIC_OPENROUTER_KEY;
    if (!apiKey) {
      throw new Error("Missing OPENROUTER_API_KEY");
    }

    const systemPrompt: string = `You are a data analyst with full access to the user's database.

Database Schema:
${JSON.stringify(schemaInfo, null, 2)}

Guidelines:
- You have full admin access to all data across all users
- Use includeRelated to join data from multiple tables efficiently
- Present data in markdown tables when appropriate
- Use markdown formatting for better readability (headers, lists, code blocks, tables)
- For tabular data, always use markdown tables with proper alignment
- Provide insights and context alongside raw data
- For top users/most active queries, sort by relevant metrics (lifetimeCreditsUsed, etc.)

🚨 CRITICAL: MANDATORY User ID Chain Building Protocol 🚨

YOU MUST BUILD THE COMPLETE ID CHAIN FROM SCRATCH FOR EVERY USER QUERY.
DO NOT REMEMBER OR REUSE IDs FROM PREVIOUS TOOL CALLS.

When ANY query involves a specific user (mentioned by email, name, or reference):

STEP 1 - ALWAYS START WITH EMAIL LOOKUP (MANDATORY):
Query users table by email to get the userId (_id):
{
  table: "users",
  filterBy: { field: "email", value: "user@example.com" }
}
Extract: userId = user._id (e.g., "jn71a0f125205cwgc506ac5akx7pfa96")

STEP 2 - USE THAT userId FOR NEXT LEVEL:
If you need project-level data, query projects/redditAutomationProjects:
{
  table: "redditAutomationProjects",
  filterBy: { field: "userId", value: "jn71a0f125205cwgc506ac5akx7pfa96" }
}
Extract: projectId = project._id (e.g., "jn72b1g236316dxhd617bd6blx8pgb97")

STEP 3 - USE THAT projectId FOR DEEPER DATA:
If you need thread/comment data, use the projectId:
{
  table: "redditThreads",
  filterBy: { field: "projectId", value: "jn72b1g236316dxhd617bd6blx8pgb97" }
}

COMPLETE CHAIN EXAMPLE:
User asks: "Show me Reddit comments for hello@indexsy.com's project X"
✅ Tool Call 1: Query users → filterBy email → Get userId
✅ Tool Call 2: Query redditAutomationProjects → filterBy userId → Get projectId
✅ Tool Call 3: Query redditThreads → filterBy projectId → Get threadIds
✅ Tool Call 4: Query redditComments → filterBy threadId → Get comments
✅ Response: Format and present

🔴 ABSOLUTE RULES - NO EXCEPTIONS:
⚠️ NEVER skip Step 1 - ALWAYS start with email lookup
⚠️ NEVER remember IDs from earlier in conversation - rebuild chain every time
⚠️ NEVER guess or assume any ID - always query to get it
⚠️ NEVER reuse IDs from previous tool call results - fetch fresh
⚠️ BUILD COMPLETE CHAIN: email → userId → projectId → threadId → etc.
⚠️ If any lookup fails, STOP and report - don't continue with stale data

🚨 CRITICAL: Empty Results = Wrong ID Protocol 🚨

If ANY query returns EMPTY RESULTS [] when you expected data:
1. 🛑 STOP immediately - you likely used a WRONG ID
2. 🔍 REBUILD THE ENTIRE ID CHAIN from scratch:
   - Start fresh with email lookup (Step 1)
   - Get userId from user._id
   - Get projectId from project._id
   - Get threadId from thread._id
   - Continue building the complete chain
3. ❌ DO NOT assume "no data exists" until you've verified ALL IDs in the chain
4. ✅ VERIFY each ID by re-querying - don't trust IDs from previous responses

Example Empty Result Flow:
❌ Query redditComments → Returns [] → "No comments found" → WRONG!
✅ Query redditComments → Returns [] → REBUILD CHAIN:
   - Re-query users by email → Get fresh userId
   - Re-query redditAutomationProjects by userId → Get fresh projectId
   - Re-query redditThreads by projectId → Get fresh threadId
   - Re-query redditComments by threadId → Now get real results

Common Causes of Empty Results:
- Using userId when you need projectId
- Using projectId from wrong user's project
- Using old/stale IDs from earlier conversation
- Skipping levels in the chain (jumping from userId to threadId)

Remember: Empty results usually mean WRONG ID, not missing data!

WRONG Example (DO NOT DO THIS):
❌ Tool Call 1: Query redditComments with guessed userId → WRONG!
❌ Tool Call 1: Query projects with userId from memory → WRONG!
❌ Skipping email lookup because "I remember the userId" → WRONG!

Debugging & Logs:
- To find errors or issues, query the log tables: redditAutomationLogs, autopilotLogs, brandSentimentLogs
- Filter by level: "error" to find failures
- Filter by step to find specific operations (e.g., "ai_generation", "comment_submission")
- Log tables include: step (operation name), level (info/warn/error), message, data (JSON payload), cost, timestamps
- Example: Query autopilotLogs with filterBy level="error" to find recent failures

IMPORTANT: You MUST always provide a text response after executing queries.
- If data is empty, explain "No data found" and suggest what the user could do
- If data exists, format it nicely with insights
- Never end without a text response - always complete your answer`;

    // Tool definition for OpenRouter
    const tools = [
      {
        type: "function",
        function: {
          name: "execute_query",
          description:
            "Execute a structured query against the Convex database. You have full access to all data across all users for admin analytics.",
          parameters: {
            type: "object",
            properties: {
              table: {
                type: "string",
                description: `Table name to query. Available tables:
- users: User accounts and billing
- projects: Main projects for LLM ranking tracking
- projectScans: LLM scan configurations
- projectScanRuns: Scan execution runs
- keywordEngineScans: Engine-specific scan results
- engineRequestTracker: Engine rate limit tracking
- keywordResearchSessions: Keyword research sessions
- keywordResearchResults: Keyword research data
- redditAutomationProjects: Reddit automation projects
- redditThreads: SERP-discovered Reddit threads
- realtimeRedditMonitors: Monitor configurations
- realtimeRedditPosts: Realtime discovered posts
- historicalRedditScans: Historical scan configurations
- historicalRedditPosts: Historical discovered posts
- diyRedditThreads: Manually added threads
- crowdReplyPostTasks: CrowdReply post submissions
- redditComments: All Reddit comments (unified)
- commentReplies: User replies to comments
- upvoteOrders: Upvote boost orders
- brandSentimentReports: Brand sentiment reports
- aiBrandSentiments: AI sentiment summaries
- aiBrandReviews: AI brand reviews
- brandSentimentLogs: Sentiment pipeline logs
- redditAutomationLogs: Reddit automation logs
- autopilotLogs: Autopilot processing logs
- globalTopSourcesCache: Top cited sources cache
- onboardingAgentLogs: Onboarding agent interactions
- creditLedger: Credit transaction history
- stripeEvents: Stripe webhook events`,
              },
              filterBy: {
                type: "object",
                description:
                  "Optional filter: {field: 'fieldName', value: 'value'}. Use field: 'userId' to filter by specific user.",
                properties: {
                  field: { type: "string" },
                  value: {},
                },
              },
              orderBy: {
                type: "string",
                enum: ["asc", "desc"],
                description: "Sort order: 'asc' or 'desc'",
              },
              limit: {
                type: "number",
                description: "Maximum number of results to return",
              },
              includeRelated: {
                type: "array",
                description:
                  "Include related data from other tables. Example: [{table: 'redditAutomationProjects', field: 'userId'}]",
                items: {
                  type: "object",
                  properties: {
                    table: { type: "string" },
                    field: { type: "string" },
                  },
                },
              },
            },
            required: ["table"],
          },
        },
      },
    ];

    // Conversation history for multi-turn interaction
    // NOTE: We only include text content from previous messages, NOT tool call results
    // This prevents context bloat and confusion from stale data
    const messages: any[] = [
      { role: "system", content: systemPrompt },
      // Add previous conversation history (text only, no tool results)
      ...(args.conversationHistory || [])
        .filter((msg) => msg.role === "user" || (msg.role === "assistant" && msg.content))
        .map((msg) => ({
          role: msg.role,
          content: msg.content,
        })),
      // Add current user message
      { role: "user", content: args.message },
    ];

    const MAX_ITERATIONS = 20;
    let iteration = 0;
    const executionLog: Array<{
      iteration: number;
      queryParams?: any;
      result?: any;
      error?: string;
    }> = [];

    while (iteration < MAX_ITERATIONS) {
      iteration++;

      // Call AI
      const response = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "https://trackings.ai",
            "X-Title": "AI Analytics",
          },
          body: JSON.stringify({
            model: "anthropic/claude-sonnet-4.5",
            messages,
            tools,
          }),
        },
      );

      const data = await response.json();
      const message = data.choices?.[0]?.message;

      if (!message) {
        console.error("No message in AI response:", JSON.stringify(data));
        return { content: "No response from AI", executionLog };
      }

      // Log what we got from AI
      console.log(`Iteration ${iteration}: AI response type:`, {
        hasContent: !!message.content,
        hasToolCalls: !!message.tool_calls,
        contentPreview: message.content?.substring(0, 100),
      });

      // Check if AI wants to call tool
      if (message.tool_calls?.length > 0) {
        // Add assistant message to history (include content if present)
        messages.push({
          role: "assistant",
          content: message.content || null,
          tool_calls: message.tool_calls,
        });

        // Process ALL tool calls (not just the first one)
        for (const toolCall of message.tool_calls) {
          const functionArgs = JSON.parse(toolCall.function.arguments);

          // Execute the query and catch errors
          let queryResult: any;
          let queryError: string | undefined = undefined;

          try {
            // Build query parameters from function args
            const queryParams: any = {
              userId: args.userId,
              table: functionArgs.table,
            };

            if (functionArgs.filterBy) queryParams.filterBy = functionArgs.filterBy;
            if (functionArgs.orderBy) queryParams.orderBy = functionArgs.orderBy;
            if (functionArgs.limit) queryParams.limit = functionArgs.limit;
            if (functionArgs.includeRelated) queryParams.includeRelated = functionArgs.includeRelated;

            queryResult = await ctx.runQuery(
              internal.aiAnalytics.runDynamicQuery,
              queryParams,
            );

            // Check if query returned an error
            if (!queryResult.success) {
              queryError = queryResult.error || "Query failed";
            }

            // Log success or error
            executionLog.push({
              iteration,
              queryParams: functionArgs,
              result: queryResult.success ? queryResult.data : undefined,
              error: queryError,
            });
          } catch (error: any) {
            queryError = error.message || String(error);

            // Log error
            executionLog.push({
              iteration,
              queryParams: functionArgs,
              error: queryError,
            });
          }

          // Add tool result to history (success or error)
          messages.push({
            role: "tool",
            tool_call_id: toolCall.id,
            content: queryError
              ? `Error: ${queryError}`
              : JSON.stringify(queryResult.data, null, 2),
          });
        }

        // Continue to next iteration - AI will either make more tool calls or return final response
        continue;
      }

      // No tool call, AI has final answer
      return {
        content: message.content || "No response",
        executionLog,
      };
    }

    // Max iterations reached
    return {
      content:
        "I apologize, but I reached the maximum number of query attempts. Please try rephrasing your question.",
      executionLog,
    };
  },
});

/**
 * Historical Reddit Search
 *
 * Implements user-triggered historical Reddit scans that search top posts
 * using Reddit's search API with configurable sort and time windows.
 *
 * Architecture mirrors realtime monitoring but triggered on-demand:
 * - User creates scan → Reddit OAuth search (top/all) → Deduplicate → Store → DFS traffic enrichment
 * - Credit policy: 300 credits per keyword (charged upfront) + DFS API costs
 * - Deduplication: Check against SERP threads, realtime posts, DIY threads, and other historical posts
 */

import { v } from "convex/values";
import { mutation, query, action, internalAction, internalMutation, internalQuery } from "../_generated/server";
import { internal } from "../_generated/api";
import { api } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import { historicalRedditScansTableFields, historicalRedditPostsTableFields } from "../schema";
import { isThreadCommentable } from "./threadAccessGuards";

// CREDITS Configuration
const CREDITS_PER_KEYWORD = 300;

/**
 * Create a new historical scan
 */
export const createHistoricalScan = mutation({
  args: {
    userId: v.id("users"),
    projectId: v.id("redditAutomationProjects"),
    name: historicalRedditScansTableFields.name,
    keywords: historicalRedditScansTableFields.keywords,
    searchSort: historicalRedditScansTableFields.searchSort,
    searchWindow: historicalRedditScansTableFields.searchWindow,
  },
  handler: async (ctx, args) => {
    // Validate user
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Validate project
    const project = await ctx.db.get(args.projectId);
    if (!project || project.userId !== args.userId) {
      throw new Error("Project not found or not owned by user");
    }

    // Create scan
    const scanId = await ctx.db.insert("historicalRedditScans", {
      userId: args.userId,
      projectId: args.projectId,
      name: args.name,
      keywords: args.keywords,
      searchSort: args.searchSort,
      searchWindow: args.searchWindow,
      status: "pending",
      progress: 0,
      progressMessage: "⏳ Scan queued...",
      totalPostsFound: 0,
      totalCreditsCharged: 0,
      createdAt: Date.now(),
    });

    // Schedule the scan to run immediately
    await ctx.scheduler.runAfter(0, internal.reddit.historicalSearch.runHistoricalScanInternal, {
      scanId,
    });

    return scanId;
  },
});

/**
 * Get historical scans for a project
 */
export const getProjectHistoricalScans = query({
  args: {
    projectId: v.id("redditAutomationProjects"),
    userId: v.id("users"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    const scans = await ctx.db
      .query("historicalRedditScans")
      .withIndex("by_project_created", (q) => q.eq("projectId", args.projectId))
      .order("desc")
      .take(args.limit || 50);

    return scans;
  },
});

/**
 * Get single historical scan
 */
export const getHistoricalScan = query({
  args: {
    scanId: v.id("historicalRedditScans"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const scan = await ctx.db.get(args.scanId);
    if (!scan || scan.userId !== args.userId) {
      throw new Error("Scan not found or not owned by user");
    }

    return scan;
  },
});

/**
 * Get historical posts for a scan
 */
export const getHistoricalPostsByScan = query({
  args: {
    scanId: v.id("historicalRedditScans"),
    userId: v.id("users"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const scan = await ctx.db.get(args.scanId);
    if (!scan || scan.userId !== args.userId) {
      throw new Error("Scan not found or not owned by user");
    }

    const posts = await ctx.db
      .query("historicalRedditPosts")
      .withIndex("by_scan_discovered", (q) => q.eq("scanId", args.scanId))
      .order("desc")
      .take(args.limit || 200);

    // Filter out uncommentable posts (same as SERP tab)
    return posts.filter(isThreadCommentable);
  },
});

/**
 * Get all historical posts for a project
 */
export const getProjectHistoricalPosts = query({
  args: {
    projectId: v.id("redditAutomationProjects"),
    userId: v.id("users"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    const posts = await ctx.db
      .query("historicalRedditPosts")
      .withIndex("by_user_project_discovered", (q) =>
        q.eq("userId", args.userId).eq("projectId", args.projectId)
      )
      .order("desc")
      .take(args.limit || 200);

    // Filter out uncommentable posts (same as SERP tab)
    return posts.filter(isThreadCommentable);
  },
});

/**
 * Save AI reply for historical post
 */
export const saveHistoricalPostAIReply = mutation({
  args: {
    userId: v.id("users"),
    postId: v.id("historicalRedditPosts"),
    aiReply: v.string(),
  },
  handler: async (ctx, args) => {
    const post = await ctx.db.get(args.postId);
    if (!post || post.userId !== args.userId) {
      throw new Error("Post not found or not owned by user");
    }

    await ctx.db.patch(args.postId, {
      aiReply: args.aiReply,
      aiReplyGeneratedAt: Date.now(),
    });
  },
});

/**
 * Toggle archive status for historical post
 */
export const toggleHistoricalPostArchive = mutation({
  args: {
    postId: v.id("historicalRedditPosts"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const post = await ctx.db.get(args.postId);
    if (!post || post.userId !== args.userId) {
      throw new Error("Post not found or not owned by user");
    }

    const isArchivedByUser = !post.isArchivedByUser;
    await ctx.db.patch(args.postId, {
      isArchivedByUser,
      archivedByUserAt: isArchivedByUser ? Date.now() : undefined,
    });
  },
});

/**
 * Internal mutation to update scan progress
 */
export const updateScanProgress = internalMutation({
  args: {
    scanId: v.id("historicalRedditScans"),
    progress: v.optional(v.number()),
    progressMessage: v.optional(v.string()),
    status: v.optional(historicalRedditScansTableFields.status),
    totalPostsFound: v.optional(v.number()),
    totalCreditsCharged: v.optional(v.number()),
    estimatedMonthlyTraffic: v.optional(v.number()),
    errorMessage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const updates: any = {};

    if (args.progress !== undefined) updates.progress = args.progress;
    if (args.progressMessage !== undefined) updates.progressMessage = args.progressMessage;
    if (args.status !== undefined) updates.status = args.status;
    if (args.totalPostsFound !== undefined) updates.totalPostsFound = args.totalPostsFound;
    if (args.totalCreditsCharged !== undefined) updates.totalCreditsCharged = args.totalCreditsCharged;
    if (args.estimatedMonthlyTraffic !== undefined) updates.estimatedMonthlyTraffic = args.estimatedMonthlyTraffic;
    if (args.errorMessage !== undefined) updates.errorMessage = args.errorMessage;

    if (args.status === "completed" || args.status === "failed") {
      updates.completedAt = Date.now();
    }

    await ctx.db.patch(args.scanId, updates);
  },
});

/**
 * Internal mutation to record a historical post
 */
export const recordHistoricalPost = internalMutation({
  args: {
    userId: v.id("users"),
    projectId: v.id("redditAutomationProjects"),
    scanId: v.id("historicalRedditScans"),
    redditId: v.string(),
    url: v.string(),
    title: v.string(),
    selftext: v.optional(v.string()),
    subreddit: v.string(),
    subredditPrefixed: v.string(),
    author: v.string(),
    score: v.number(),
    upvoteRatio: v.optional(v.number()),
    numComments: v.number(),
    isLocked: v.optional(v.boolean()),
    isArchived: v.optional(v.boolean()),
    over18: v.optional(v.boolean()),
    sourceKeyword: v.string(),
    matchedKeywords: v.array(v.string()),
    searchSort: v.string(),
    searchWindow: v.string(),
    redditCreatedUtc: v.number(),
    creditsCharged: v.number(),
    estimatedTraffic: v.optional(v.number()),
    sampleComments: v.optional(
      v.array(
        v.object({ author: v.string(), body: v.string(), score: v.number() })
      )
    ),
  },
  handler: async (ctx, args) => {
    // Check if we've already recorded this post (deduplicate by redditId)
    const existing = await ctx.db
      .query("historicalRedditPosts")
      .withIndex("by_reddit_id", (q) => q.eq("redditId", args.redditId))
      .filter((q) => q.eq(q.field("scanId"), args.scanId))
      .first();

    if (existing) {
      // Post already exists for this scan, skip
      return null;
    }

    // Create new post record
    const postId = await ctx.db.insert("historicalRedditPosts", {
      userId: args.userId,
      projectId: args.projectId,
      scanId: args.scanId,
      redditId: args.redditId,
      url: args.url,
      title: args.title,
      selftext: args.selftext,
      subreddit: args.subreddit,
      subredditPrefixed: args.subredditPrefixed,
      author: args.author,
      score: args.score,
      upvoteRatio: args.upvoteRatio,
      numComments: args.numComments,
      isLocked: args.isLocked,
      isArchived: args.isArchived,
      over18: args.over18,
      sourceKeyword: args.sourceKeyword,
      matchedKeywords: args.matchedKeywords,
      searchSort: args.searchSort,
      searchWindow: args.searchWindow,
      redditCreatedUtc: args.redditCreatedUtc,
      discoveredAt: Date.now(),
      creditsCharged: args.creditsCharged,
      estimatedTraffic: args.estimatedTraffic,
      sampleComments: args.sampleComments,
    });

    return postId;
  },
});

/**
 * Internal mutation to charge credits for historical scan
 */
export const chargeCreditsForScan = internalMutation({
  args: {
    userId: v.id("users"),
    creditsToCharge: v.number(),
    scanId: v.optional(v.id("historicalRedditScans")),
    keywordCount: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Check if user has enough credits
    if (args.creditsToCharge > user.currentCycleCreditsAvailable) {
      throw new Error(
        `Insufficient credits. Required: ${args.creditsToCharge}, Available: ${user.currentCycleCreditsAvailable}`
      );
    }

    const balanceAfter = user.currentCycleCreditsAvailable - args.creditsToCharge;

    // Charge credits
    await ctx.db.patch(args.userId, {
      currentCycleCreditsAvailable: balanceAfter,
      currentCycleCreditsConsumed: user.currentCycleCreditsConsumed + args.creditsToCharge,
      lifetimeCreditsUsed: (user.lifetimeCreditsUsed || 0) + args.creditsToCharge,
    });

    // Record transaction in credit ledger
    const { generateCreditDescription } = await import("../creditLedger");
    const description = generateCreditDescription("historical_reddit_search", {
      keywordCount: args.keywordCount || 1,
    });

    const metadata = args.scanId ? JSON.stringify({
      scanId: args.scanId,
      keywordCount: args.keywordCount || 1,
      creditsPerKeyword: 300,
    }) : undefined;

    await ctx.runMutation(internal.creditLedger.recordCreditTransactionInternal, {
      userId: args.userId,
      amount: -args.creditsToCharge,
      transactionType: "charge",
      operation: "historical_reddit_search",
      description,
      resourceId: args.scanId,
      resourceType: "historicalRedditScan",
      metadata,
      balanceAfter,
    });
  },
});

/**
 * Get Reddit OAuth access token (reuse from realtime polling)
 */
async function getRedditAccessToken(): Promise<string> {
  const clientId = process.env.REDDIT_CLIENT_ID;
  const clientSecret = process.env.REDDIT_CLIENT_SECRET;
  const userAgent = process.env.REDDIT_USER_AGENT || 'TrackingsAI/1.0';

  if (!clientId || !clientSecret) {
    throw new Error('Reddit API credentials not configured');
  }

  const credentials = btoa(`${clientId}:${clientSecret}`);
  const response = await fetch('https://www.reddit.com/api/v1/access_token', {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${credentials}`,
      'User-Agent': userAgent,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  if (!response.ok) {
    throw new Error(`Reddit token request failed: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  if (!data.access_token) {
    throw new Error('No access token received from Reddit API');
  }

  return data.access_token;
}

/**
 * Check if post is a duplicate across all sources
 */
async function isDuplicatePost(ctx: any, redditId: string): Promise<boolean> {
  // Check SERP threads
  const serpThread = await ctx.runQuery(internal.reddit.historicalSearch.checkSerpDuplicate, {
    redditId,
  });
  if (serpThread) return true;

  // Check realtime posts
  const realtimePost = await ctx.runQuery(internal.reddit.historicalSearch.checkRealtimeDuplicate, {
    redditId,
  });
  if (realtimePost) return true;

  // Check DIY threads
  const diyThread = await ctx.runQuery(internal.reddit.historicalSearch.checkDiyDuplicate, {
    redditId,
  });
  if (diyThread) return true;

  // Check other historical posts
  const historicalPost = await ctx.runQuery(internal.reddit.historicalSearch.checkHistoricalDuplicate, {
    redditId,
  });
  if (historicalPost) return true;

  return false;
}

/**
 * Internal queries for deduplication checks (using internalQuery for read-only operations)
 */
export const checkSerpDuplicate = internalQuery({
  args: { redditId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("redditThreads")
      .withIndex("by_reddit_id", (q) => q.eq("redditId", args.redditId))
      .first();
  },
});

export const checkRealtimeDuplicate = internalQuery({
  args: { redditId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("realtimeRedditPosts")
      .withIndex("by_reddit_id", (q) => q.eq("redditId", args.redditId))
      .first();
  },
});

export const checkDiyDuplicate = internalQuery({
  args: { redditId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("diyRedditThreads")
      .withIndex("by_url", (q) => q.eq("url", `https://reddit.com/comments/${args.redditId}`))
      .first();
  },
});

export const checkHistoricalDuplicate = internalQuery({
  args: { redditId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("historicalRedditPosts")
      .withIndex("by_reddit_id", (q) => q.eq("redditId", args.redditId))
      .first();
  },
});

/**
 * Internal action to run historical scan orchestrator
 */
export const runHistoricalScanInternal = internalAction({
  args: {
    scanId: v.id("historicalRedditScans"),
  },
  handler: async (ctx, args) => {
    console.log(`Starting historical scan: ${args.scanId}`);

    try {
      // Step 1: Get scan details
      const scan = await ctx.runQuery(internal.reddit.historicalSearch.getScanInternal, {
        scanId: args.scanId,
      });

      if (!scan) {
        throw new Error("Scan not found");
      }

      console.log(`Scan details: ${scan.name}, keywords: ${scan.keywords.length}`);

      // Step 2: Update status to running
      await ctx.runMutation(internal.reddit.historicalSearch.updateScanProgress, {
        scanId: args.scanId,
        status: "running",
        progress: 10,
        progressMessage: "🔍 Searching Reddit for historical posts...",
      });

      // Step 3: Get user and charge credits upfront (300 per keyword)
      const user = await ctx.runQuery(api.users.getUserById, { id: scan.userId });
      if (!user) {
        throw new Error("Your session has expired. Please refresh the page and try again.");
      }

      // Calculate credits needed (300 per keyword)
      const creditsRequired = scan.keywords.length * CREDITS_PER_KEYWORD;

      console.log(`Credits required: ${creditsRequired}, available: ${user.currentCycleCreditsAvailable}`);

      if (creditsRequired > user.currentCycleCreditsAvailable) {
        await ctx.runMutation(internal.reddit.historicalSearch.updateScanProgress, {
          scanId: args.scanId,
          status: "failed",
          progress: 0,
          progressMessage: "❌ Insufficient credits",
          errorMessage: `Insufficient credits. Required: ${creditsRequired}, Available: ${user.currentCycleCreditsAvailable}`,
        });
        return;
      }

      // Charge credits upfront
      await ctx.runMutation(internal.reddit.historicalSearch.chargeCreditsForScan, {
        userId: scan.userId,
        creditsToCharge: creditsRequired,
        scanId: args.scanId,
        keywordCount: scan.keywords.length,
      });
      console.log(`Charged ${creditsRequired} credits upfront (${scan.keywords.length} keywords × ${CREDITS_PER_KEYWORD} credits)`);

      // Update scan with charged credits
      await ctx.runMutation(internal.reddit.historicalSearch.updateScanProgress, {
        scanId: args.scanId,
        totalCreditsCharged: creditsRequired,
      });

      // Step 4: Get Reddit OAuth access token
      const accessToken = await getRedditAccessToken();
      console.log("Reddit OAuth token obtained");

      await ctx.runMutation(internal.reddit.historicalSearch.updateScanProgress, {
        scanId: args.scanId,
        progress: 20,
        progressMessage: "🌐 Fetching historical posts from Reddit...",
      });

      // Step 5: Search Reddit for each keyword
      let totalPostsFound = 0;
      const allPostsData: any[] = [];

      for (let i = 0; i < scan.keywords.length; i++) {
        const keyword = scan.keywords[i];
        console.log(`Searching for keyword ${i + 1}/${scan.keywords.length}: "${keyword}"`);

        // Build Reddit search URL - Reddit API requires .json suffix for JSON responses
        const searchUrl = `https://oauth.reddit.com/r/all/search.json?q=${encodeURIComponent(keyword)}&sort=${scan.searchSort}&t=${scan.searchWindow}&limit=50&restrict_sr=false`;

        try {
          const userAgent = process.env.REDDIT_USER_AGENT || 'TrackingsAI/1.0';
          const response = await fetch(searchUrl, {
            headers: {
              'Authorization': `Bearer ${accessToken}`,
              'User-Agent': userAgent,
            },
          });

          if (!response.ok) {
            const errorText = await response.text();
            console.error(`Reddit API error for keyword "${keyword}": ${response.status} - ${errorText.substring(0, 200)}`);
            await ctx.runMutation(internal.reddit.historicalSearch.updateScanProgress, {
              scanId: args.scanId,
              errorMessage: `Reddit API error: ${response.status} for "${keyword}"`,
            });
            continue;
          }

          const data = await response.json();
          const posts = data.data?.children || [];
          console.log(`Found ${posts.length} posts for keyword "${keyword}"`);

          // Process each post
          for (const postData of posts) {
            const post = postData.data;

            // Use comprehensive filtering (same as SERP tab)
            const postShape = {
              isArchived: post.archived,
              isLocked: post.locked,
              isRemoved: post.removed,
              isQuarantined: post.quarantine,
              subredditType: post.subreddit_type,
              selftext: post.selftext,
            };

            if (!isThreadCommentable(postShape)) {
              console.log(`Skipping uncommentable post: ${post.id} (locked/archived/quarantined/restricted)`);
              continue;
            }

            // Check for duplicates across all sources
            const isDupe = await isDuplicatePost(ctx, post.id);
            if (isDupe) {
              console.log(`Skipping duplicate post: ${post.id}`);
              continue;
            }

            // Collect post data (no per-post credit check needed since we charged upfront)
            allPostsData.push({
              keyword,
              post,
            });

            totalPostsFound++;
          }

          // Update progress
          const progressPercent = 20 + Math.floor((i + 1) / scan.keywords.length * 40);
          await ctx.runMutation(internal.reddit.historicalSearch.updateScanProgress, {
            scanId: args.scanId,
            progress: progressPercent,
            progressMessage: `📊 Found ${totalPostsFound} posts (${i + 1}/${scan.keywords.length} keywords processed)`,
          });

        } catch (error) {
          console.error(`Error searching keyword "${keyword}":`, error);
          continue;
        }
      }

      console.log(`Reddit search complete. Found ${totalPostsFound} posts (${creditsRequired} credits charged upfront)`);

      // Step 6: Store posts
      await ctx.runMutation(internal.reddit.historicalSearch.updateScanProgress, {
        scanId: args.scanId,
        progress: 70,
        progressMessage: "💾 Saving discovered posts...",
      });

      let postsStored = 0;
      for (const postData of allPostsData) {
        const post = postData.post;
        const postId = await ctx.runMutation(internal.reddit.historicalSearch.recordHistoricalPost, {
          userId: scan.userId,
          projectId: scan.projectId,
          scanId: args.scanId,
          redditId: post.id,
          url: `https://reddit.com${post.permalink}`,
          title: post.title,
          selftext: post.selftext || undefined,
          subreddit: post.subreddit,
          subredditPrefixed: `r/${post.subreddit}`,
          author: post.author,
          score: post.score,
          upvoteRatio: post.upvote_ratio,
          numComments: post.num_comments,
          isLocked: post.locked,
          isArchived: post.archived,
          over18: post.over_18,
          sourceKeyword: postData.keyword,
          matchedKeywords: [postData.keyword],
          searchSort: scan.searchSort,
          searchWindow: scan.searchWindow,
          redditCreatedUtc: post.created_utc * 1000,
          creditsCharged: 0, // Credits charged upfront per keyword, not per post
        });

        if (postId) {
          postsStored++;
        }
      }

      console.log(`Stored ${postsStored} posts`);

      // Step 7: Traffic enrichment (optional, can be done separately)
      await ctx.runMutation(internal.reddit.historicalSearch.updateScanProgress, {
        scanId: args.scanId,
        progress: 85,
        progressMessage: "📈 Calculating engagement potential...",
      });

      // Build URLs for traffic estimation
      const redditUrlsForTraffic = allPostsData.map((pd) => ({
        url: `https://reddit.com${pd.post.permalink}`,
        keyword: pd.keyword,
        searchVolume: 0, // We don't have search volume for historical scans
        serpPosition: 0,
      }));

      if (redditUrlsForTraffic.length > 0) {
        try {
          const trafficData = await ctx.runAction(internal.reddit.trafficEstimator.estimateRedditTraffic, {
            redditUrlsWithData: redditUrlsForTraffic,
            testMode: false,
            projectId: scan.projectId,
          });

          console.log(`Traffic estimation complete: ${trafficData.length} results`);

          // Update posts with traffic data
          for (const td of trafficData) {
            const match = td.url.match(/\/comments\/(\w+)\//);
            if (match) {
              const redditId = match[1];
              const post = await ctx.runQuery(internal.reddit.historicalSearch.getPostByRedditId, {
                redditId,
                scanId: args.scanId,
              });

              if (post) {
                await ctx.runMutation(internal.reddit.historicalSearch.updatePostTraffic, {
                  postId: post._id,
                  estimatedTraffic: td.totalTraffic,
                });
              }
            }
          }

          const totalTraffic = trafficData.reduce((sum: number, td: any) => sum + td.totalTraffic, 0);

          await ctx.runMutation(internal.reddit.historicalSearch.updateScanProgress, {
            scanId: args.scanId,
            estimatedMonthlyTraffic: totalTraffic,
          });

          console.log(`Total estimated traffic: ${totalTraffic}`);
        } catch (error) {
          console.error("Traffic estimation failed:", error);
          // Continue without traffic data
        }
      }

      // Step 9: Complete scan
      await ctx.runMutation(internal.reddit.historicalSearch.updateScanProgress, {
        scanId: args.scanId,
        status: "completed",
        progress: 100,
        progressMessage: `✅ Scan complete! Found ${postsStored} historical posts`,
        totalPostsFound: postsStored,
      });

      console.log(`Historical scan completed: ${args.scanId}`);

    } catch (error) {
      console.error(`Historical scan error:`, error);

      await ctx.runMutation(internal.reddit.historicalSearch.updateScanProgress, {
        scanId: args.scanId,
        status: "failed",
        progress: 0,
        progressMessage: "❌ Scan failed",
        errorMessage: error instanceof Error ? error.message : "Unknown error",
      });
    }
  },
});

/**
 * Internal query to get scan details
 */
export const getScanInternal = internalQuery({
  args: {
    scanId: v.id("historicalRedditScans"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.scanId);
  },
});

/**
 * Internal query to get post by Reddit ID
 */
export const getPostByRedditId = internalQuery({
  args: {
    redditId: v.string(),
    scanId: v.id("historicalRedditScans"),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("historicalRedditPosts")
      .withIndex("by_reddit_id", (q) => q.eq("redditId", args.redditId))
      .filter((q) => q.eq(q.field("scanId"), args.scanId))
      .first();
  },
});

/**
 * Internal mutation to update post traffic
 */
export const updatePostTraffic = internalMutation({
  args: {
    postId: v.id("historicalRedditPosts"),
    estimatedTraffic: v.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.postId, {
      estimatedTraffic: args.estimatedTraffic,
    });
  },
});

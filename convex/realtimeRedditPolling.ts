import { action, internalAction } from "./_generated/server";
import { internal, api } from "./_generated/api";
import { v } from "convex/values";

// Reddit API polling action (based on reddit-reference system)
export const pollRedditForMonitor = internalAction({
  args: {
    monitorId: v.id("realtimeRedditMonitors"),
  },
  handler: async (ctx, args) => {
    // Get monitor details
    const monitor = await ctx.runQuery(internal.realtimeRedditMonitors.getMonitorForPolling, {
      monitorId: args.monitorId,
    });

    if (!monitor || monitor.status !== "active") {
      console.log(`Monitor ${args.monitorId} is not active, skipping`);
      return;
    }

    console.log(`Polling Reddit for monitor: ${monitor.name} (${args.monitorId})`);

    try {
      // Check user credits before polling
      const user = await ctx.runQuery(api.users.getUserById, { id: monitor.userId });
      if (!user) {
        throw new Error("User not found");
      }

      // Build Reddit API URL
      const subredditTarget = monitor.subreddits.length > 0
        ? monitor.subreddits.join("+")
        : "all";

      // Search for posts containing any of the keywords
      const keywordQuery = monitor.keywords.join(" OR ");
      const searchUrl = `https://www.reddit.com/r/${subredditTarget}/search.json?q=${encodeURIComponent(keywordQuery)}&restrict_sr=true&sort=new&limit=25&t=hour`;

      console.log(`Searching Reddit URL: ${searchUrl}`);

      // Fetch from Reddit API
      const response = await fetch(searchUrl, {
        headers: {
          'User-Agent': 'trackings.ai/1.0 (by /u/trackingsai)', // Comply with Reddit API rules
        },
      });

      if (!response.ok) {
        throw new Error(`Reddit API returned ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      const posts = data.data?.children || [];

      console.log(`Found ${posts.length} posts from Reddit`);

      let newPostsCount = 0;
      let totalCreditsToCharge = 0;

      // Process each post
      for (const postData of posts) {
        const post = postData.data;

        // Skip if post is too old (older than 4 hours)
        const postAge = Date.now() - (post.created_utc * 1000);
        const fourHours = 4 * 60 * 60 * 1000;
        if (postAge > fourHours) {
          continue;
        }

        // Check if post matches keywords (case-insensitive)
        const postText = `${post.title} ${post.selftext || ""}`.toLowerCase();
        const matchedKeywords = monitor.keywords.filter((keyword: string) =>
          postText.includes(keyword.toLowerCase())
        );

        if (matchedKeywords.length === 0) {
          continue;
        }

        // Filter by NSFW setting
        if (post.over_18 && !monitor.allowNsfw) {
          continue;
        }

        // Filter by excluded subreddits
        if (monitor.excludeSubreddits && monitor.excludeSubreddits.some((excluded: string) =>
          post.subreddit.toLowerCase() === excluded.toLowerCase()
        )) {
          continue;
        }

        // Determine credits to charge (10 credits per post)
        const creditsForThisPost = 10;

        // Check if user has enough credits for this post
        if (totalCreditsToCharge + creditsForThisPost > user.currentCycleCreditsAvailable) {
          console.log(`User ${monitor.userId} has insufficient credits, stopping at ${newPostsCount} posts`);
          break;
        }

        // Record the Reddit post
        const postId = await ctx.runMutation(internal.realtimeRedditMonitors.recordRedditPost, {
          userId: monitor.userId,
          projectId: monitor.projectId,
          monitorId: args.monitorId,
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
          matchedKeywords,
          redditCreatedUtc: post.created_utc * 1000, // Convert to milliseconds
          creditsCharged: creditsForThisPost,
        });

        if (postId) {
          newPostsCount++;
          totalCreditsToCharge += creditsForThisPost;
          console.log(`Recorded new Reddit post: ${post.title} (${creditsForThisPost} credits)`);
        }
      }

      // Charge credits for all new posts found
      if (totalCreditsToCharge > 0) {
        await ctx.runMutation(internal.realtimeRedditMonitors.chargeCreditsForPosts, {
          userId: monitor.userId,
          creditsToCharge: totalCreditsToCharge,
        });
        console.log(`Charged ${totalCreditsToCharge} credits for ${newPostsCount} new posts`);
      }

      // Update monitor's next run time (30 minutes from now)
      const nextRunAt = Date.now() + (30 * 60 * 1000);
      await ctx.runMutation(internal.realtimeRedditMonitors.updateMonitorNextRun, {
        monitorId: args.monitorId,
        nextRunAt,
        lastRunAt: Date.now(),
      });

      console.log(`Monitor ${monitor.name} completed: ${newPostsCount} new posts, ${totalCreditsToCharge} credits charged`);

    } catch (error) {
      console.error(`Error polling Reddit for monitor ${args.monitorId}:`, error);

      // Update monitor with error and schedule next run
      const nextRunAt = Date.now() + (30 * 60 * 1000);
      await ctx.runMutation(internal.realtimeRedditMonitors.updateMonitorNextRun, {
        monitorId: args.monitorId,
        nextRunAt,
        lastRunAt: Date.now(),
      });
    }
  },
});

// Action to manually trigger polling for a specific monitor (for testing)
export const manualPollMonitor = action({
  args: {
    monitorId: v.id("realtimeRedditMonitors"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Verify user owns the monitor
    const monitor = await ctx.runQuery(internal.realtimeRedditMonitors.getMonitorForPolling, {
      monitorId: args.monitorId,
    });

    if (!monitor || monitor.userId !== args.userId) {
      throw new Error("Monitor not found or not owned by user");
    }

    // Trigger polling
    await ctx.runAction(internal.realtimeRedditPolling.pollRedditForMonitor, {
      monitorId: args.monitorId,
    });

    return { success: true };
  },
});

// Main cron job that runs every 30 minutes
export const cronRunRealtimeMonitoring = internalAction({
  args: {},
  handler: async (ctx) => {
    console.log("Starting realtime Reddit monitoring cron job");

    try {
      // Get all active monitors that are due to run
      const currentTime = Date.now();
      const monitorsToRun = await ctx.runQuery(internal.realtimeRedditMonitors.getActiveMonitorsDueForRun, {
        currentTime,
      });

      console.log(`Found ${monitorsToRun.length} monitors ready to run`);

      // Process each monitor
      for (const monitor of monitorsToRun) {
        try {
          await ctx.runAction(internal.realtimeRedditPolling.pollRedditForMonitor, {
            monitorId: monitor._id,
          });
        } catch (error) {
          console.error(`Failed to poll monitor ${monitor._id}:`, error);
        }
      }

      console.log("Realtime Reddit monitoring cron job completed");

    } catch (error) {
      console.error("Error in realtime Reddit monitoring cron job:", error);
    }
  },
});
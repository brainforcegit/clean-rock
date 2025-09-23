import { action, internalAction } from "./_generated/server";
import { internal, api } from "./_generated/api";
import { v } from "convex/values";

/**
 * Get Reddit API access token using client credentials (same as redditHydrator.ts)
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

      // Get Reddit OAuth access token
      const accessToken = await getRedditAccessToken();

      // Build Reddit API URL for OAuth endpoint
      const subredditTarget = monitor.subreddits.length > 0
        ? monitor.subreddits.join("+")
        : "all";

      // Search for posts containing any of the keywords
      // Reddit search syntax: use parentheses for OR operations
      let keywordQuery;
      if (monitor.keywords.length === 1) {
        keywordQuery = monitor.keywords[0];
      } else {
        // Use Reddit's proper OR syntax with parentheses
        keywordQuery = `(${monitor.keywords.join(" OR ")})`;
      }

      const searchUrl = `https://oauth.reddit.com/r/${subredditTarget}/search?q=${encodeURIComponent(keywordQuery)}&restrict_sr=true&sort=new&limit=25&t=hour`;

      console.log(`Searching Reddit OAuth URL: ${searchUrl}`);

      // Fetch from Reddit API using OAuth authentication
      const userAgent = process.env.REDDIT_USER_AGENT || 'TrackingsAI/1.0';
      const response = await fetch(searchUrl, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'User-Agent': userAgent,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Reddit API returned ${response.status}: ${response.statusText} - ${errorText}`);
      }

      const data = await response.json();
      console.log(`Reddit API response structure:`, JSON.stringify(data, null, 2).substring(0, 500));

      const posts = data.data?.children || [];

      console.log(`Found ${posts.length} posts from Reddit`);

      // If we got very few results and have multiple keywords, try searching with individual keywords for better coverage
      let allPosts = posts;
      if (posts.length < 5 && monitor.keywords.length > 1) {
        console.log(`Low results (${posts.length}), trying individual keyword searches for better coverage`);

        for (const keyword of monitor.keywords) {
          const individualSearchUrl = `https://oauth.reddit.com/r/${subredditTarget}/search?q=${encodeURIComponent(keyword)}&restrict_sr=true&sort=new&limit=10&t=hour`;

          try {
            const individualResponse = await fetch(individualSearchUrl, {
              headers: {
                'Authorization': `Bearer ${accessToken}`,
                'User-Agent': userAgent,
              },
            });

            if (individualResponse.ok) {
              const individualData = await individualResponse.json();
              const individualPosts = individualData.data?.children || [];
              console.log(`Individual search for "${keyword}" found ${individualPosts.length} posts`);

              // Merge posts, avoiding duplicates by Reddit ID
              const existingIds = new Set(allPosts.map((p: any) => p.data.id));
              const newPosts = individualPosts.filter((p: any) => !existingIds.has(p.data.id));
              allPosts = [...allPosts, ...newPosts];
            }
          } catch (error) {
            console.log(`Individual search for "${keyword}" failed:`, error);
          }
        }

        console.log(`Total posts after individual searches: ${allPosts.length}`);
      }

      let newPostsCount = 0;
      let totalCreditsToCharge = 0;

      // Process each post
      for (const postData of allPosts) {
        const post = postData.data;

        // Skip if post is too old (older than 4 hours)
        const postAge = Date.now() - (post.created_utc * 1000);
        const fourHours = 4 * 60 * 60 * 1000;
        if (postAge > fourHours) {
          continue;
        }

        // Check if post matches keywords (case-insensitive with word boundaries)
        const postText = `${post.title} ${post.selftext || ""}`.toLowerCase();
        const matchedKeywords = monitor.keywords.filter((keyword: string) => {
          const keywordLower = keyword.toLowerCase().trim();

          // Try exact substring match first
          if (postText.includes(keywordLower)) {
            return true;
          }

          // Try word boundary match for more precise matching
          const wordBoundaryRegex = new RegExp(`\\b${keywordLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
          if (wordBoundaryRegex.test(postText)) {
            return true;
          }

          // Try matching with common variations (plurals, etc.)
          const variations = [
            keywordLower + 's',    // plural
            keywordLower + 'ing',  // gerund
            keywordLower + 'ed',   // past tense
          ];

          return variations.some(variation =>
            postText.includes(variation) ||
            new RegExp(`\\b${variation.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(postText)
          );
        });

        if (matchedKeywords.length === 0) {
          console.log(`Post "${post.title}" did not match any keywords. Post text: "${postText.substring(0, 100)}..."`);
          console.log(`Looking for keywords: ${monitor.keywords.join(", ")}`);
          continue;
        }

        console.log(`Post "${post.title}" matched keywords: ${matchedKeywords.join(", ")}`);

        // Check if post is a duplicate based on Reddit ID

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

          // Set error message if no posts were processed due to insufficient credits
          if (newPostsCount === 0) {
            await ctx.runMutation(internal.realtimeRedditMonitors.updateMonitorError, {
              monitorId: args.monitorId,
              errorMessage: `Insufficient credits. Required: ${creditsForThisPost}, Available: ${user.currentCycleCreditsAvailable}`,
            });
          }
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
          // Hydrate a small set of comments for AI context (no extra storage tables)
          try {
            if (!post.archived && !post.locked) {
              const hydrated = await ctx.runAction(internal.reddit.redditHydrator.hydrateRedditThreads, {
                threadIds: [post.id],
                testMode: false,
              });
              const first = hydrated?.[0];
              const sampleComments = (first?.comments || []).slice(0, 10).map((c: any) => ({
                author: c.author || "",
                body: c.body || "",
                score: c.score || 0,
              }));
              if (sampleComments.length > 0) {
                await ctx.runMutation(internal.realtimeRedditMonitors.updatePostSampleComments, {
                  postId,
                  sampleComments,
                });
              }
            }
          } catch (e) {
            console.log("Hydrating comments for realtime post failed", e);
          }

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

      // Update monitor's next run time (15 minutes from now)
      const nextRunAt = Date.now() + (15 * 60 * 1000);
      await ctx.runMutation(internal.realtimeRedditMonitors.updateMonitorNextRun, {
        monitorId: args.monitorId,
        nextRunAt,
        lastRunAt: Date.now(),
      });

      console.log(`Monitor ${monitor.name} completed: ${newPostsCount} new posts, ${totalCreditsToCharge} credits charged`);

    } catch (error) {
      console.error(`Error polling Reddit for monitor ${args.monitorId}:`, error);

      // Update monitor with error and schedule next run
      const nextRunAt = Date.now() + (15 * 60 * 1000);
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

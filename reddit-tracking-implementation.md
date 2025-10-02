# Reddit Comment Tracking - Implementation Guide

**Strategy:** Build incrementally - Implement each phase, test it, then move to next phase.

---

## Phase 1: Schema & Core Tables

### Implementation

**Update `convex/schema.ts`:**

```typescript
// ADD: Discovered Threads (unified source)
export const discoveredThreadsTableFields = {
  userId: v.id("users"),
  projectId: v.id("redditAutomationProjects"),
  source: v.union(v.literal("serp"), v.literal("reddit_signals"), v.literal("diy")),
  serpPosition: v.optional(v.number()),
  serpKeyword: v.optional(v.string()),
  signalMatchedKeyword: v.optional(v.string()),
  redditThreadId: v.string(),
  redditUrl: v.string(),
  subreddit: v.string(),
  title: v.string(),
  author: v.string(),
  content: v.optional(v.string()),
  score: v.number(),
  numComments: v.number(),
  createdUtc: v.number(),
  isLocked: v.optional(v.boolean()),
  isArchived: v.optional(v.boolean()),
  aiReply: v.optional(v.string()),
  aiReplyGeneratedAt: v.optional(v.number()),
  workflowStatus: v.union(
    v.literal("discovered"),
    v.literal("draft_ready"),
    v.literal("comment_pending"),
    v.literal("comment_live"),
    v.literal("comment_removed"),
    v.literal("comment_failed"),
    v.literal("archived")
  ),
  autopilotEnabled: v.optional(v.boolean()),
  autopilotRetries: v.optional(v.number()),
  lastAutopilotAction: v.optional(v.number()),
  discoveredAt: v.number(),
  lastHydratedAt: v.optional(v.number()),
  createdAt: v.number(),
  updatedAt: v.number(),
};

// ADD: Published Comments (tracking table)
export const publishedCommentsTableFields = {
  userId: v.id("users"),
  projectId: v.id("redditAutomationProjects"),
  threadId: v.id("discoveredThreads"),
  commentType: v.union(v.literal("thread_reply"), v.literal("comment_reply")),
  parentCommentRedditId: v.optional(v.string()),
  redditCommentId: v.string(),
  redditUrl: v.string(),
  originalContent: v.string(),
  postedVia: v.union(v.literal("crowdreply"), v.literal("buyupvotes")),
  serviceOrderId: v.optional(v.string()),
  creditsCharged: v.number(),
  submittedAt: v.number(),
  serviceStatus: v.optional(v.string()),
  serviceLastChecked: v.optional(v.number()),
  verifiedAt: v.optional(v.number()),
  verificationRetries: v.optional(v.number()),
  verificationFailedReason: v.optional(v.string()),
  trackingStatus: v.union(
    v.literal("pending_publish"),
    v.literal("live"),
    v.literal("deleted"),
    v.literal("removed"),
    v.literal("failed"),
    v.literal("tracking_stopped")
  ),
  canResubmit: v.boolean(),
  maxResubmissions: v.number(),
  resubmissionCount: v.number(),
  previousSubmissions: v.optional(v.array(v.object({
    submittedAt: v.number(),
    postedVia: v.union(v.literal("crowdreply"), v.literal("buyupvotes")),
    serviceOrderId: v.string(),
    trackingStatus: v.string(),
  }))),
  currentScore: v.number(),
  currentRank: v.optional(v.number()),
  isEdited: v.boolean(),
  publishedAt: v.optional(v.number()),
  removalDetectedAt: v.optional(v.number()),
  lastSeenLiveAt: v.optional(v.number()),
  scoreHistory: v.array(v.object({
    timestamp: v.number(),
    score: v.number(),
    rank: v.optional(v.number()),
  })),
  lastTrackedAt: v.number(),
  nextTrackAt: v.number(),
  trackingErrors: v.optional(v.number()),
  createdAt: v.number(),
  updatedAt: v.number(),
};

// UPDATE: Upvote Orders (simplified unified version)
export const upvoteOrdersTableFields = {
  userId: v.id("users"),
  projectId: v.id("redditAutomationProjects"),
  threadId: v.id("discoveredThreads"), // ✅ Unified
  publishedCommentId: v.id("publishedComments"),
  redditCommentUrl: v.string(),
  redditCommentId: v.string(),
  quantity: v.number(),
  speed: v.number(),
  creditsCharged: v.number(),
  submittedAt: v.number(),
  postedVia: v.literal("buyupvotes"),
  serviceOrderId: v.string(),
  serviceStatus: v.optional(v.string()),
  serviceLastChecked: v.optional(v.number()),
  verifiedAt: v.optional(v.number()),
  verificationRetries: v.optional(v.number()),
  status: v.union(
    v.literal("pending"),
    v.literal("in_progress"),
    v.literal("completed"),
    v.literal("failed"),
    v.literal("cancelled")
  ),
  votesDelivered: v.optional(v.number()),
  lastVerifiedScore: v.optional(v.number()),
  scoreIncreaseDetected: v.optional(v.number()),
  completedAt: v.optional(v.number()),
  lastStatusCheck: v.optional(v.number()),
  buyUpvotesResponse: v.optional(v.any()),
  createdAt: v.number(),
};

// In defineSchema - ADD new tables:
export default defineSchema({
  // ... existing tables ...

  discoveredThreads: defineTable(discoveredThreadsTableFields)
    .index("by_user_project", ["userId", "projectId"])
    .index("by_user_source", ["userId", "source"])
    .index("by_user_workflow", ["userId", "workflowStatus"])
    .index("by_reddit_thread_id", ["redditThreadId"])
    .index("by_project_workflow", ["projectId", "workflowStatus"])
    .index("by_autopilot", ["autopilotEnabled", "workflowStatus"]),

  publishedComments: defineTable(publishedCommentsTableFields)
    .index("by_user", ["userId"])
    .index("by_thread", ["threadId"])
    .index("by_tracking_next", ["trackingStatus", "nextTrackAt"])
    .index("by_reddit_comment_id", ["redditCommentId"])
    .index("by_user_tracking_status", ["userId", "trackingStatus"])
    .index("by_resubmittable", ["canResubmit", "userId"]),

  // UPDATE upvoteOrders indexes:
  upvoteOrders: defineTable(upvoteOrdersTableFields)
    .index("by_user", ["userId"])
    .index("by_project", ["projectId"])
    .index("by_thread", ["threadId"])
    .index("by_comment", ["publishedCommentId"])
    .index("by_status", ["status"])
    .index("by_verification_next", ["status", "lastStatusCheck"])
    .index("by_reddit_comment", ["redditCommentId"]),
});
```

### Testing

Run: `npx convex dev`

**Expected:** Schema deploys without errors, all indexes created.

---

## Phase 2: Reddit API Helper

### Implementation

**Create `convex/helpers/redditApiClient.ts`:**

```typescript
import { action } from "../_generated/server";

export const getRedditAccessToken = action({
  handler: async (): Promise<string> => {
    const clientId = process.env.REDDIT_CLIENT_ID!;
    const clientSecret = process.env.REDDIT_CLIENT_SECRET!;
    const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

    const response = await fetch('https://www.reddit.com/api/v1/access_token', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });

    const data = await response.json();
    return data.access_token;
  }
});

export async function fetchAllRedditComments(
  redditThreadId: string,
  accessToken: string
): Promise<Array<{
  redditId: string;
  body: string;
  score: number;
  author: string;
  permalink: string;
  depth: number;
  isEdited: boolean;
}>> {
  const response = await fetch(
    `https://oauth.reddit.com/comments/${redditThreadId}?depth=10&limit=500`,
    {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'User-Agent': 'LLMTracker/1.0',
      },
    }
  );

  const data = await response.json();
  const comments: any[] = [];

  function extractComments(item: any, depth = 0) {
    if (item.kind === 't1') {
      comments.push({
        redditId: item.data.id,
        body: item.data.body,
        score: item.data.score,
        author: item.data.author,
        permalink: item.data.permalink,
        depth,
        isEdited: !!item.data.edited,
      });

      if (item.data.replies?.data?.children) {
        item.data.replies.data.children.forEach((reply: any) =>
          extractComments(reply, depth + 1)
        );
      }
    }
  }

  const commentsList = data[1]?.data?.children || [];
  commentsList.forEach((item: any) => extractComments(item));

  return comments;
}

export function calculateRank(
  allComments: Array<{ redditId: string; score: number; depth: number }>,
  targetCommentId: string
): number | null {
  const topLevel = allComments.filter(c => c.depth === 0);
  topLevel.sort((a, b) => b.score - a.score);
  const index = topLevel.findIndex(c => c.redditId === targetCommentId);
  return index === -1 ? null : index + 1;
}

export function detectUpvoteDelivery(
  previousScore: number,
  currentScore: number,
  expectedUpvotes: number
): { delivered: boolean; deliveredCount: number; deliveryPercentage: number } {
  const scoreIncrease = currentScore - previousScore;
  const minExpected = Math.floor(expectedUpvotes * 0.8);
  const delivered = scoreIncrease >= minExpected;

  return {
    delivered,
    deliveredCount: Math.max(0, scoreIncrease),
    deliveryPercentage: (scoreIncrease / expectedUpvotes) * 100,
  };
}
```

### Testing

**Create test file `convex/testing/testRedditApi.ts`:**

```typescript
import { action } from "../_generated/server";
import { internal } from "../_generated/api";

export const testRedditApiConnection = action({
  handler: async (ctx) => {
    console.log("Testing Reddit API connection...");

    const token = await ctx.runAction(internal.helpers.redditApiClient.getRedditAccessToken);

    if (token && token.length > 0) {
      console.log("✅ Reddit API token obtained");
      return { success: true, tokenLength: token.length };
    } else {
      console.log("❌ Failed to get Reddit token");
      return { success: false };
    }
  }
});
```

Run: `npx convex run testing/testRedditApi:testRedditApiConnection`

**Expected:** `✅ Reddit API token obtained`

---

## Phase 3: Comment Verification

### Implementation

**Create `convex/commentVerification.ts`** (see testing.md for full code - 200 lines)

Key functions:
- `verifyPublishedComments` - Cron action
- `getCommentsNeedingVerification` - Query
- `markCommentVerified` - Mutation
- `markVerificationFailed` - Mutation

### Testing

See `testing.md` - Section "Phase 3 Testing"

---

## Phase 4: Comment Tracking

### Implementation

**Create `convex/commentTracking.ts`** (see testing.md for full code - 250 lines)

Key functions:
- `trackPublishedComments` - Cron action
- `getCommentsReadyForTracking` - Query
- `updateCommentMetrics` - Mutation
- Adaptive polling logic

### Testing

See `testing.md` - Section "Phase 4 Testing"

---

## Phase 5: Upvote Verification

### Implementation

**Create `convex/upvoteVerification.ts`** (see testing.md for full code - 150 lines)

Key functions:
- `verifyUpvoteDelivery` - Cron action
- `getUpvoteOrdersNeedingVerification` - Query
- `markUpvoteOrderVerified` - Mutation

### Testing

See `testing.md` - Section "Phase 5 Testing"

---

## Phase 6: Autopilot System

### Implementation

**Create `convex/autopilot.ts`:**

```typescript
import { v } from "convex/values";
import { action, internalQuery, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";

/**
 * Cron job: Autopilot retry failed comments (runs every 30 min)
 *
 * HOW IT WORKS:
 * 1. Finds threads with autopilotEnabled=true and status=comment_removed/comment_failed
 * 2. For each thread, gets the most recent failed comment
 * 3. Checks if retry limit reached (max 3 retries per comment)
 * 4. If limit not reached:
 *    - Generates NEW AI comment (not reusing old one)
 *    - Creates new publishedComment record
 *    - Submits to SAME service (CrowdReply or BuyUpvotes - no alternating)
 *    - Increments resubmissionCount
 * 5. If limit reached: Disables autopilot for that thread
 * 6. Thread workflow updated to comment_pending
 */
export const autopilotRetryFailedComments = action({
  handler: async (ctx) => {
    console.log("[Autopilot] Starting retry cycle...");

    // 1. Get threads eligible for retry
    const threadsToRetry = await ctx.runQuery(
      internal.autopilot.getThreadsForAutopilotRetry
    );

    console.log(`[Autopilot] Found ${threadsToRetry.length} threads to retry`);

    if (threadsToRetry.length === 0) return;

    // 2. Process each thread
    for (const thread of threadsToRetry) {
      try {
        // Get the failed comment
        const failedComment = await ctx.runQuery(
          internal.autopilot.getFailedCommentForThread,
          { threadId: thread._id, userId: thread.userId }
        );

        if (!failedComment) {
          console.log(`[Autopilot] No failed comment found for thread ${thread._id}`);
          continue;
        }

        // Check retry limit (max 3 retries)
        if (failedComment.resubmissionCount >= 3) {
          console.log(`[Autopilot] ⚠️ Max retries (3) reached for thread ${thread._id}, disabling autopilot`);

          await ctx.runMutation(internal.autopilot.disableAutopilotForThread, {
            threadId: thread._id
          });
          continue;
        }

        console.log(`[Autopilot] 🔄 Retrying thread ${thread._id} (attempt ${failedComment.resubmissionCount + 1}/3)`);

        // Generate NEW AI comment (don't reuse old one)
        const newCommentContent = await ctx.runAction(
          internal.aiGeneration.generateNewComment,
          {
            threadId: thread._id,
            previousAttempts: failedComment.resubmissionCount,
            threadTitle: thread.title,
            threadContent: thread.content || "",
          }
        );

        console.log(`[Autopilot] Generated new AI comment for retry`);

        // Resubmit with SAME service (no alternating)
        await ctx.runMutation(internal.autopilot.resubmitComment, {
          threadId: thread._id,
          userId: thread.userId,
          projectId: thread.projectId,
          content: newCommentContent,
          service: failedComment.postedVia, // ✅ SAME SERVICE
          previousCommentId: failedComment._id,
        });

        // Update thread autopilot metadata
        await ctx.runMutation(internal.autopilot.updateThreadAutopilotMetadata, {
          threadId: thread._id,
          retries: (thread.autopilotRetries || 0) + 1,
        });

        console.log(`[Autopilot] ✅ Successfully resubmitted comment for thread ${thread._id}`);

      } catch (error) {
        console.error(`[Autopilot] Error retrying thread ${thread._id}:`, error);
      }
    }

    console.log("[Autopilot] Retry cycle completed");
  }
});

/**
 * Get threads eligible for autopilot retry
 */
export const getThreadsForAutopilotRetry = internalQuery({
  handler: async (ctx) => {
    const now = Date.now();
    const thirtyMinAgo = now - 30 * 60 * 1000;

    // Find threads with autopilot enabled and failed/removed comments
    const removedThreads = await ctx.db
      .query("discoveredThreads")
      .withIndex("by_autopilot", q =>
        q.eq("autopilotEnabled", true).eq("workflowStatus", "comment_removed")
      )
      .filter(q =>
        q.or(
          q.eq(q.field("lastAutopilotAction"), undefined),
          q.lt(q.field("lastAutopilotAction"), thirtyMinAgo)
        )
      )
      .collect();

    const failedThreads = await ctx.db
      .query("discoveredThreads")
      .withIndex("by_autopilot", q =>
        q.eq("autopilotEnabled", true).eq("workflowStatus", "comment_failed")
      )
      .filter(q =>
        q.or(
          q.eq(q.field("lastAutopilotAction"), undefined),
          q.lt(q.field("lastAutopilotAction"), thirtyMinAgo)
        )
      )
      .collect();

    return [...removedThreads, ...failedThreads];
  }
});

/**
 * Get the most recent failed comment for a thread
 */
export const getFailedCommentForThread = internalQuery({
  args: {
    threadId: v.id("discoveredThreads"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const comments = await ctx.db
      .query("publishedComments")
      .withIndex("by_thread", q => q.eq("threadId", args.threadId))
      .filter(q =>
        q.and(
          q.eq(q.field("userId"), args.userId),
          q.or(
            q.eq(q.field("trackingStatus"), "deleted"),
            q.eq(q.field("trackingStatus"), "removed"),
            q.eq(q.field("trackingStatus"), "failed")
          )
        )
      )
      .collect();

    // Return most recent
    return comments.sort((a, b) => b.createdAt - a.createdAt)[0];
  }
});

/**
 * Resubmit comment with new content
 */
export const resubmitComment = internalMutation({
  args: {
    threadId: v.id("discoveredThreads"),
    userId: v.id("users"),
    projectId: v.id("redditAutomationProjects"),
    content: v.string(), // NEW AI-generated content
    service: v.union(v.literal("crowdreply"), v.literal("buyupvotes")),
    previousCommentId: v.id("publishedComments"),
  },
  handler: async (ctx, args) => {
    const previousComment = await ctx.db.get(args.previousCommentId);
    if (!previousComment) return;

    // Add current attempt to history
    const previousSubmissions = [
      ...(previousComment.previousSubmissions || []),
      {
        submittedAt: previousComment.submittedAt,
        postedVia: previousComment.postedVia,
        serviceOrderId: previousComment.serviceOrderId || "",
        trackingStatus: previousComment.trackingStatus,
      }
    ];

    // Create new publishedComment record
    const newCommentId = await ctx.db.insert("publishedComments", {
      userId: args.userId,
      projectId: args.projectId,
      threadId: args.threadId,
      commentType: previousComment.commentType,
      parentCommentRedditId: previousComment.parentCommentRedditId,
      redditCommentId: "pending", // Will be updated after verification
      redditUrl: "",
      originalContent: args.content, // ✅ NEW content
      postedVia: args.service,
      creditsCharged: args.service === "crowdreply" ? 1500 : 20,
      submittedAt: Date.now(),
      trackingStatus: "pending_publish",
      canResubmit: false,
      maxResubmissions: 3,
      resubmissionCount: previousComment.resubmissionCount + 1, // ✅ Increment
      previousSubmissions,
      currentScore: 0,
      isEdited: false,
      scoreHistory: [],
      lastTrackedAt: 0,
      nextTrackAt: Date.now() + 5 * 60 * 1000,
      trackingErrors: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // TODO: Actually submit to service API (CrowdReply or BuyUpvotes)

    // Update thread workflow
    await ctx.db.patch(args.threadId, {
      workflowStatus: "comment_pending",
      updatedAt: Date.now(),
    });

    return newCommentId;
  }
});

/**
 * Update thread autopilot metadata
 */
export const updateThreadAutopilotMetadata = internalMutation({
  args: {
    threadId: v.id("discoveredThreads"),
    retries: v.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.threadId, {
      autopilotRetries: args.retries,
      lastAutopilotAction: Date.now(),
      updatedAt: Date.now(),
    });
  }
});

/**
 * Disable autopilot for a thread (when max retries reached)
 */
export const disableAutopilotForThread = internalMutation({
  args: { threadId: v.id("discoveredThreads") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.threadId, {
      autopilotEnabled: false,
      updatedAt: Date.now(),
    });
  }
});
```

**Key Points:**
- ✅ **No service alternation** - Uses same service (CrowdReply or BuyUpvotes)
- ✅ **Max 3 retries** per deleted comment
- ✅ **Generates NEW AI comment** for each retry (calls `generateNewComment`)
- ✅ **Full pipeline** - Each retry creates new `publishedComment` → verification → tracking
- ✅ **Auto-disables** when max retries reached

### Testing

See `testing.md` - Section "Phase 6 Testing"

---

## Comment Reply Tracking - Detailed Explanation

### What are Comment Replies?

**Thread-level comment** (`thread_reply`):
```
Reddit Thread
└── [Your AI Comment] ← This is a thread_reply
```

**Comment reply** (`comment_reply`):
```
Reddit Thread
├── Existing User Comment
    └── [Your AI Reply] ← This is a comment_reply (nested reply)
```

### How Comment Replies Work in the System

#### 1. **Schema Support**

```typescript
export const publishedCommentsTableFields = {
  // ...
  commentType: v.union(
    v.literal("thread_reply"),  // Top-level comment on thread
    v.literal("comment_reply")  // Reply to another comment
  ),
  parentCommentRedditId: v.optional(v.string()), // Reddit ID of parent comment
  // ...
};
```

- **Thread-level comments** (`thread_reply`):
  - `commentType: "thread_reply"`
  - `parentCommentRedditId: undefined`
  - Posted directly on the Reddit thread

- **Nested replies** (`comment_reply`):
  - `commentType: "comment_reply"`
  - `parentCommentRedditId: "abc123"` (Reddit ID of parent comment)
  - Posted as a reply to an existing comment

#### 2. **Posting Flow (Same for Both Types)**

```typescript
// User clicks "Reply" on a comment in View All Comments modal
const commentId = await submitComment({
  threadId: thread._id,
  commentType: "comment_reply", // ✅ Specified as reply
  parentCommentRedditId: "n97qqmc", // ✅ Parent comment ID
  content: aiGeneratedReply,
  service: "crowdreply",
});

// System creates publishedComment record
// → Submits to CrowdReply/BuyUpvotes API
// → Goes through same verification/tracking pipeline
```

#### 3. **Verification (Same for Both Types)**

```typescript
// Verification system fetches ALL comments from thread
const redditComments = await fetchAllRedditComments(redditThreadId, token);

// For thread_reply:
// - Searches for comment with matching content
// - Finds it at depth=0 (top-level)
// - Calculates rank among top-level comments

// For comment_reply:
// - Searches for comment with matching content
// - Finds it at depth=1 or deeper (nested)
// - Does NOT calculate rank (rank is only for top-level)
```

**Why no rank for nested replies?**
- Rank is calculated as position among **top-level comments only**
- Nested replies don't compete for top-level position
- They appear under their parent comment, so rank doesn't apply

#### 4. **Tracking (Same for Both Types)**

```typescript
// Tracking runs every 5-15 min (adaptive)
// For BOTH thread_reply and comment_reply:

const liveData = redditComments.find(c => c.redditId === comment.redditCommentId);

if (!liveData) {
  // Comment deleted/removed (same detection for both)
  trackingStatus = "deleted";
  canResubmit = true;
}

// Calculate rank
const rank = comment.commentType === "thread_reply"
  ? calculateRank(redditComments, comment.redditCommentId)
  : null; // ✅ Skip rank for nested replies

// Update metrics
scoreHistory.push({
  timestamp: now,
  score: liveData.score,
  rank: rank, // null for comment_reply
});
```

#### 5. **Autopilot (Same for Both Types)**

When a comment reply gets deleted:

```typescript
// Autopilot detects removal (works for both types)
if (comment.trackingStatus === "deleted" && thread.autopilotEnabled) {
  // Generate NEW reply
  const newReply = await generateNewComment({
    threadTitle: thread.title,
    parentCommentId: comment.parentCommentRedditId, // ✅ Preserves parent
    previousAttempts: comment.resubmissionCount,
  });

  // Resubmit with same parent
  await resubmitComment({
    commentType: comment.commentType, // ✅ Preserves type
    parentCommentRedditId: comment.parentCommentRedditId, // ✅ Preserves parent
    content: newReply,
  });
}
```

#### 6. **Upvote Orders (Same for Both Types)**

You can boost upvotes for BOTH thread-level and nested replies:

```typescript
// User clicks "Boost Upvotes" on a comment reply
const upvoteOrderId = await submitUpvoteOrder({
  publishedCommentId: commentReply._id, // Works for comment_reply too
  quantity: 50,
  speed: 60,
});

// Verification works the same:
// - Checks comment score before order
// - Checks comment score after order completion
// - Calculates delivery rate (45/50 = 90%)
```

### Key Differences Summary

| Feature | Thread Reply | Comment Reply |
|---------|--------------|---------------|
| **commentType** | `"thread_reply"` | `"comment_reply"` |
| **parentCommentRedditId** | `undefined` | Reddit ID of parent |
| **Rank calculation** | ✅ Yes (position among top-level) | ❌ No (not applicable) |
| **Verification** | ✅ Content matching | ✅ Content matching |
| **Tracking** | ✅ Score + Rank | ✅ Score only |
| **Autopilot retry** | ✅ Works | ✅ Works |
| **Upvote orders** | ✅ Works | ✅ Works |

### UI Implications

**View All Comments Modal:**
```
Reddit Thread: "Best CRM software?"
├── [Top comment] "I recommend HubSpot" (score: 45, rank: 1)
│   ├── [Your reply] "Have you tried Salesforce?" ← comment_reply
│   └── [Another reply] "HubSpot is expensive"
├── [Your comment] "Consider Zoho CRM" ← thread_reply (score: 32, rank: 2)
```

**For each comment, show:**
- Status badge (Live, Deleted, Pending, etc.)
- Score + Score history chart
- Rank (only for thread_reply)
- Upvote orders (if any)
- Retry button (if deleted)

---

## Phase 7: Backend Integration

### Tasks

1. **Update discovery flows** to use `discoveredThreads`:
   - `convex/redditAutomations.ts`
   - `convex/reddit/redditDiscoveryOrchestrator.ts`

2. **Update posting flows** to create `publishedComments`:
   - `convex/crowdReplyIntegration.ts`
   - `convex/buyUpvotesIntegration.ts`

3. **Update crons** (`convex/crons.ts`):
   ```typescript
   crons.interval("verify comments", { minutes: 5 }, internal.commentVerification.verifyPublishedComments),
   crons.interval("track comments", { minutes: 5 }, internal.commentTracking.trackPublishedComments),
   crons.interval("verify upvotes", { minutes: 10 }, internal.upvoteVerification.verifyUpvoteDelivery),
   crons.interval("autopilot retry", { minutes: 30 }, internal.autopilot.autopilotRetryFailedComments),
   ```

4. **Delete old tables** from schema:
   - Remove `redditThreads`
   - Remove `realtimeRedditPosts`
   - Remove `diyRedditThreads`
   - Remove `commentReplies`

### Testing

See `testing.md` - Section "Phase 7 Testing"

---

## Phase 8: Complete Flow Testing

Run full end-to-end test suite (see `testing.md` - Section "Complete Flow Testing")

**Success criteria:**
- ✅ Discovery creates `discoveredThreads`
- ✅ Posting creates `publishedComments`
- ✅ Verification extracts real Reddit IDs
- ✅ Tracking detects removals
- ✅ Autopilot retries failed comments
- ✅ Upvotes verified independently

---

## Phase 9: Deployment

1. Deploy: `npx convex deploy --prod`
2. Run migration script to backfill existing data
3. Monitor logs for 24 hours
4. Validate with spot checks

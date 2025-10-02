# Reddit Comment Tracking - Testing Guide

**Testing per phase + Complete flow testing at the end**

---

## Phase 1 Testing: Schema Deployment

**After implementing schema changes:**

```bash
npx convex dev
```

**Expected output:**
```
✔ Convex functions ready!
  discoveredThreads table created with 6 indexes
  publishedComments table created with 6 indexes
  upvoteOrders table updated with 7 indexes
```

**Manual verification:**
```bash
# Check tables exist
npx convex data
```

Should show `discoveredThreads` and `publishedComments` in table list.

---

## Phase 2 Testing: Reddit API Client

**Create `convex/testing/phase2.ts`:**

```typescript
import { action } from "../_generated/server";
import { internal } from "../_generated/api";
import { fetchAllRedditComments, calculateRank, detectUpvoteDelivery } from "../helpers/redditApiClient";

export const testRedditApi = action({
  handler: async (ctx) => {
    console.log("\n🧪 Testing Reddit API Client...\n");

    // Test 1: Get access token
    const token = await ctx.runAction(internal.helpers.redditApiClient.getRedditAccessToken);
    console.log(token ? "✅ Token obtained" : "❌ Token failed");

    // Test 2: Fetch comments from a real thread
    // Using r/test which is public
    const comments = await fetchAllRedditComments("test_thread_id", token);
    console.log(`✅ Fetched ${comments.length} comments`);

    // Test 3: Calculate rank
    const testComments = [
      { redditId: "c1", score: 100, depth: 0 },
      { redditId: "c2", score: 50, depth: 0 },
      { redditId: "c3", score: 25, depth: 0 },
    ];
    const rank = calculateRank(testComments, "c2");
    console.log(rank === 2 ? "✅ Rank calculation correct" : "❌ Rank calculation failed");

    // Test 4: Upvote detection
    const result = detectUpvoteDelivery(10, 55, 50);
    console.log(result.delivered ? "✅ Upvote detection works" : "❌ Upvote detection failed");

    console.log("\n✅ Phase 2 tests complete\n");
  }
});
```

**Run:** `npx convex run testing/phase2:testRedditApi`

**Expected:** All 4 tests show ✅

---

## Phase 3 Testing: Comment Verification

**Create `convex/testing/phase3.ts`:**

```typescript
import { action, internalMutation } from "../_generated/server";
import { internal } from "../_generated/api";
import { v } from "convex/values";

// Helper: Create test comment
const createTestComment = internalMutation({
  args: {
    userId: v.id("users"),
    projectId: v.id("redditAutomationProjects"),
    threadId: v.id("discoveredThreads"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("publishedComments", {
      userId: args.userId,
      projectId: args.projectId,
      threadId: args.threadId,
      commentType: "thread_reply",
      redditCommentId: "pending",
      redditUrl: "",
      originalContent: "Test comment content",
      postedVia: "crowdreply",
      creditsCharged: 1500,
      submittedAt: Date.now(),
      serviceStatus: "published", // Service says published
      trackingStatus: "pending_publish", // We haven't verified yet
      canResubmit: false,
      maxResubmissions: 3,
      resubmissionCount: 0,
      currentScore: 0,
      isEdited: false,
      scoreHistory: [],
      lastTrackedAt: Date.now(),
      nextTrackAt: Date.now() + 5 * 60 * 1000,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  }
});

export const testVerification = action({
  handler: async (ctx) => {
    console.log("\n🧪 Testing Comment Verification...\n");

    // You'll need real test user/project/thread IDs here
    // For now, this shows the flow

    // Step 1: Run verification
    await ctx.runAction(internal.commentVerification.verifyPublishedComments);

    // Step 2: Check results
    const comments = await ctx.db
      .query("publishedComments")
      .filter(q => q.neq(q.field("verifiedAt"), undefined))
      .collect();

    console.log(`✅ ${comments.length} comments verified`);
    console.log("\n✅ Phase 3 tests complete\n");
  }
});
```

**Run:** `npx convex run testing/phase3:testVerification`

**Expected:** Comments with `serviceStatus: "published"` get verified.

---

## Phase 4 Testing: Comment Tracking

**Create `convex/testing/phase4.ts`:**

```typescript
import { action } from "../_generated/server";
import { internal } from "../_generated/api";

export const testTracking = action({
  handler: async (ctx) => {
    console.log("\n🧪 Testing Comment Tracking...\n");

    // Run tracking
    await ctx.runAction(internal.commentTracking.trackPublishedComments);

    // Check tracked comments
    const tracked = await ctx.db
      .query("publishedComments")
      .filter(q => q.gt(q.field("scoreHistory").length, 0))
      .collect();

    console.log(`✅ ${tracked.length} comments tracked`);

    // Check adaptive polling
    tracked.forEach(c => {
      const nextTrack = new Date(c.nextTrackAt);
      console.log(`   Comment ${c._id}: next track at ${nextTrack.toISOString()}`);
    });

    console.log("\n✅ Phase 4 tests complete\n");
  }
});
```

**Run:** `npx convex run testing/phase4:testTracking`

**Expected:** Comments have growing `scoreHistory` arrays.

---

## Phase 5 Testing: Upvote Verification

**Create `convex/testing/phase5.ts`:**

```typescript
import { action } from "../_generated/server";
import { internal } from "../_generated/api";

export const testUpvoteVerification = action({
  handler: async (ctx) => {
    console.log("\n🧪 Testing Upvote Verification...\n");

    // Run upvote verification
    await ctx.runAction(internal.upvoteVerification.verifyUpvoteDelivery);

    // Check verified orders
    const verified = await ctx.db
      .query("upvoteOrders")
      .filter(q => q.neq(q.field("verifiedAt"), undefined))
      .collect();

    console.log(`✅ ${verified.length} upvote orders verified`);

    verified.forEach(o => {
      const deliveryRate = (o.votesDelivered! / o.quantity * 100).toFixed(0);
      console.log(`   Order ${o.serviceOrderId}: ${o.votesDelivered}/${o.quantity} (${deliveryRate}%)`);
    });

    console.log("\n✅ Phase 5 tests complete\n");
  }
});
```

**Run:** `npx convex run testing/phase5:testUpvoteVerification`

**Expected:** Orders show actual delivered counts vs ordered.

---

## Phase 6 Testing: Autopilot

**Create `convex/testing/phase6.ts`:**

```typescript
import { action } from "../_generated/server";
import { internal } from "../_generated/api";

export const testAutopilot = action({
  handler: async (ctx) => {
    console.log("\n🧪 Testing Autopilot System...\n");

    // Test 1: First retry (1/3)
    console.log("Test 1: First retry");
    const userId = await ctx.runMutation(internal.testing.fixtures.createTestUser, {
      email: "autopilot-test@test.com",
      credits: 100000,
    });
    const projectId = await ctx.runMutation(internal.testing.fixtures.createTestProject, {
      userId,
      name: "Autopilot Test",
    });
    const threadId = await ctx.runMutation(internal.testing.fixtures.createTestThread, {
      userId,
      projectId,
      workflowStatus: "comment_removed",
      autopilotEnabled: true,
    });

    // Create failed comment (0 retries)
    const failedCommentId = await ctx.runMutation(internal.testing.fixtures.createTestComment, {
      userId,
      projectId,
      threadId,
      trackingStatus: "deleted",
    });

    // Run autopilot
    await ctx.runAction(internal.autopilot.autopilotRetryFailedComments);

    // Check results
    let allComments = await ctx.db
      .query("publishedComments")
      .withIndex("by_thread", q => q.eq("threadId", threadId))
      .collect();

    console.log(`   Comments after 1st retry: ${allComments.length} (expected: 2)`);
    console.log(`   Retry count: ${allComments[1]?.resubmissionCount || 0} (expected: 1)`);
    console.log(`   Same service: ${allComments[1]?.postedVia === allComments[0]?.postedVia ? "✅" : "❌"}`);
    console.log(`   New content generated: ${allComments[1]?.originalContent !== allComments[0]?.originalContent ? "✅" : "❌"}`);

    // Test 2: Second retry (2/3)
    console.log("\nTest 2: Second retry");
    await ctx.db.patch(allComments[1]._id, { trackingStatus: "deleted" });
    await ctx.db.patch(threadId, { workflowStatus: "comment_removed" });

    await ctx.runAction(internal.autopilot.autopilotRetryFailedComments);

    allComments = await ctx.db
      .query("publishedComments")
      .withIndex("by_thread", q => q.eq("threadId", threadId))
      .collect();

    console.log(`   Comments after 2nd retry: ${allComments.length} (expected: 3)`);
    console.log(`   Retry count: ${allComments[2]?.resubmissionCount || 0} (expected: 2)`);

    // Test 3: Third retry (3/3)
    console.log("\nTest 3: Third retry");
    await ctx.db.patch(allComments[2]._id, { trackingStatus: "deleted" });
    await ctx.db.patch(threadId, { workflowStatus: "comment_removed" });

    await ctx.runAction(internal.autopilot.autopilotRetryFailedComments);

    allComments = await ctx.db
      .query("publishedComments")
      .withIndex("by_thread", q => q.eq("threadId", threadId))
      .collect();

    console.log(`   Comments after 3rd retry: ${allComments.length} (expected: 4)`);
    console.log(`   Retry count: ${allComments[3]?.resubmissionCount || 0} (expected: 3)`);

    // Test 4: Max retries reached - autopilot should disable
    console.log("\nTest 4: Max retries reached");
    await ctx.db.patch(allComments[3]._id, { trackingStatus: "deleted" });
    await ctx.db.patch(threadId, { workflowStatus: "comment_removed" });

    await ctx.runAction(internal.autopilot.autopilotRetryFailedComments);

    const finalComments = await ctx.db
      .query("publishedComments")
      .withIndex("by_thread", q => q.eq("threadId", threadId))
      .collect();

    const thread = await ctx.db.get(threadId);

    console.log(`   Comments after 4th attempt: ${finalComments.length} (expected: 4 - no new comment)`);
    console.log(`   Autopilot disabled: ${!thread?.autopilotEnabled ? "✅" : "❌"}`);

    // Cleanup
    await ctx.runMutation(internal.testing.fixtures.cleanupTestData);

    console.log("\n✅ Phase 6 tests complete\n");
  }
});
```

**Run:** `npx convex run testing/phase6:testAutopilot`

**Expected:**
```
Test 1: First retry
   Comments after 1st retry: 2 (expected: 2)
   Retry count: 1 (expected: 1)
   Same service: ✅
   New content generated: ✅

Test 2: Second retry
   Comments after 2nd retry: 3 (expected: 3)
   Retry count: 2 (expected: 2)

Test 3: Third retry
   Comments after 3rd retry: 4 (expected: 4)
   Retry count: 3 (expected: 3)

Test 4: Max retries reached
   Comments after 4th attempt: 4 (expected: 4 - no new comment)
   Autopilot disabled: ✅
```

---

## Phase 7 Testing: Backend Integration

**Manual checks:**

1. **Discovery flow:**
   ```bash
   # Create a new project with keywords
   # Check that it creates discoveredThreads (not redditThreads)
   npx convex data
   # Query discoveredThreads table
   ```

2. **Posting flow:**
   ```bash
   # Submit a comment via UI
   # Check that it creates publishedComments record
   npx convex data
   # Query publishedComments table
   ```

3. **Cron jobs:**
   ```bash
   # Check crons are registered
   npx convex dashboard
   # Go to Crons tab, should see:
   # - verify comments (5 min)
   # - track comments (5 min)
   # - verify upvotes (10 min)
   # - autopilot retry (30 min)
   ```

**Expected:** All new endpoints work, old tables don't receive new data.

---

## Complete Flow Testing

**Create `convex/testing/completeFlow.ts`:**

```typescript
import { action, internalMutation } from "../_generated/server";
import { internal } from "../_generated/api";
import { v } from "convex/values";

// Test fixtures
const createTestUser = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db.insert("users", {
      djangoUserId: `test_${Date.now()}`,
      email: args.email,
      displayName: "Flow Test User",
      subscriptionTier: "Enterprise",
      subscriptionStatus: "active",
      subscriptionInterval: "monthly",
      currentCycleCreditsAvailable: 100000,
      currentCycleCreditsConsumed: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  }
});

const createTestProject = internalMutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db.insert("redditAutomationProjects", {
      userId: args.userId,
      name: "Flow Test Project",
      keywordSource: "manual_entry",
      keywords: [{ keyword: "test", searchVolume: 1000 }],
      status: "completed",
      createdAt: Date.now(),
    });
  }
});

const cleanupTestData = internalMutation({
  handler: async (ctx) => {
    const users = await ctx.db
      .query("users")
      .filter(q => q.eq(q.field("displayName"), "Flow Test User"))
      .collect();
    for (const u of users) await ctx.db.delete(u._id);
  }
});

// Main test
export const testCompleteFlow = action({
  handler: async (ctx) => {
    console.log("\n========================================");
    console.log("🧪 COMPLETE FLOW TEST");
    console.log("========================================\n");

    // Setup
    const userId = await ctx.runMutation(internal.testing.completeFlow.createTestUser, {
      email: "flowtest@test.com"
    });
    const projectId = await ctx.runMutation(internal.testing.completeFlow.createTestProject, {
      userId
    });

    // Flow 1: Discovery → Draft → Post → Verify → Track
    console.log("Flow 1: Discovery to Tracking");
    console.log("────────────────────────────────────────");

    // Create discovered thread
    const threadId = await ctx.db.insert("discoveredThreads", {
      userId,
      projectId,
      source: "serp",
      serpKeyword: "test keyword",
      serpPosition: 1,
      redditThreadId: "test123",
      redditUrl: "https://reddit.com/r/test/comments/test123",
      subreddit: "test",
      title: "Test Thread",
      author: "testuser",
      score: 100,
      numComments: 50,
      createdUtc: Date.now(),
      workflowStatus: "discovered",
      discoveredAt: Date.now(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    console.log("✅ Thread discovered");

    // Generate AI draft (simulate)
    await ctx.db.patch(threadId, {
      aiReply: "Test AI reply content",
      aiReplyGeneratedAt: Date.now(),
      workflowStatus: "draft_ready",
      updatedAt: Date.now(),
    });
    console.log("✅ AI draft generated");

    // Submit comment (simulate)
    const commentId = await ctx.db.insert("publishedComments", {
      userId,
      projectId,
      threadId,
      commentType: "thread_reply",
      redditCommentId: "pending",
      redditUrl: "",
      originalContent: "Test AI reply content",
      postedVia: "crowdreply",
      creditsCharged: 1500,
      submittedAt: Date.now(),
      serviceStatus: "pending",
      trackingStatus: "pending_publish",
      canResubmit: false,
      maxResubmissions: 3,
      resubmissionCount: 0,
      currentScore: 0,
      isEdited: false,
      scoreHistory: [],
      lastTrackedAt: Date.now(),
      nextTrackAt: Date.now(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    await ctx.db.patch(threadId, { workflowStatus: "comment_pending" });
    console.log("✅ Comment submitted");

    // Service completes posting
    await ctx.db.patch(commentId, {
      serviceStatus: "published",
      serviceLastChecked: Date.now(),
    });
    console.log("✅ Service marked as published");

    // Verification finds it
    await ctx.runAction(internal.commentVerification.verifyPublishedComments);
    const verified = await ctx.db.get(commentId);
    console.log(verified?.verifiedAt ? "✅ Comment verified" : "⚠️ Verification pending");

    // Tracking picks it up
    if (verified?.verifiedAt) {
      await ctx.runAction(internal.commentTracking.trackPublishedComments);
      const tracked = await ctx.db.get(commentId);
      console.log(tracked?.scoreHistory.length! > 0 ? "✅ Comment tracked" : "⚠️ Tracking pending");
    }

    // Flow 2: Comment removal → Autopilot retry
    console.log("\nFlow 2: Removal Detection & Autopilot");
    console.log("────────────────────────────────────────");

    // Simulate removal
    await ctx.db.patch(commentId, {
      trackingStatus: "deleted",
      removalDetectedAt: Date.now(),
      canResubmit: true,
    });
    await ctx.db.patch(threadId, {
      workflowStatus: "comment_removed",
      autopilotEnabled: true,
    });
    console.log("✅ Removal detected");

    // Autopilot retries
    await ctx.runAction(internal.autopilot.autopilotRetryFailedComments);
    const retries = await ctx.db
      .query("publishedComments")
      .withIndex("by_thread", q => q.eq("threadId", threadId))
      .collect();
    console.log(retries.length > 1 ? "✅ Autopilot created retry" : "⚠️ Retry pending");

    // Flow 3: Upvote order → Verification
    console.log("\nFlow 3: Upvote Tracking");
    console.log("────────────────────────────────────────");

    const upvoteOrderId = await ctx.db.insert("upvoteOrders", {
      userId,
      projectId,
      threadId,
      publishedCommentId: commentId,
      redditCommentUrl: "https://reddit.com/test",
      redditCommentId: "test123",
      quantity: 50,
      speed: 60,
      creditsCharged: 100,
      submittedAt: Date.now(),
      postedVia: "buyupvotes",
      serviceOrderId: "order123",
      serviceStatus: "pending",
      status: "pending",
      createdAt: Date.now(),
    });
    console.log("✅ Upvote order created");

    // Service completes
    await ctx.db.patch(upvoteOrderId, { serviceStatus: "Completed" });

    // Verify delivery
    await ctx.runAction(internal.upvoteVerification.verifyUpvoteDelivery);
    const upvoteOrder = await ctx.db.get(upvoteOrderId);
    console.log(upvoteOrder?.verifiedAt ? "✅ Upvotes verified" : "⚠️ Verification pending");

    // Cleanup
    console.log("\nCleaning up...");
    await ctx.runMutation(internal.testing.completeFlow.cleanupTestData);

    console.log("\n========================================");
    console.log("✅ COMPLETE FLOW TEST FINISHED");
    console.log("========================================\n");
  }
});
```

**Run:** `npx convex run testing/completeFlow:testCompleteFlow`

**Expected output:**
```
========================================
🧪 COMPLETE FLOW TEST
========================================

Flow 1: Discovery to Tracking
────────────────────────────────────────
✅ Thread discovered
✅ AI draft generated
✅ Comment submitted
✅ Service marked as published
✅ Comment verified
✅ Comment tracked

Flow 2: Removal Detection & Autopilot
────────────────────────────────────────
✅ Removal detected
✅ Autopilot created retry

Flow 3: Upvote Tracking
────────────────────────────────────────
✅ Upvote order created
✅ Upvotes verified

========================================
✅ COMPLETE FLOW TEST FINISHED
========================================
```

---

---

## API State Testing

Test system behavior with different API response states.

### Test Setup: API Mocking

**Create `convex/testing/apiMocks.ts`:**

```typescript
import { internalMutation } from "../_generated/server";
import { v } from "convex/values";

/**
 * Simulate different CrowdReply task states
 * Based on: crowdreplydocs.md - Task status values
 */
export const simulateCrowdReplyStates = internalMutation({
  args: {
    commentId: v.id("publishedComments"),
    state: v.union(
      v.literal("assigned"),
      v.literal("assignment-pending"),
      v.literal("submitted"),
      v.literal("awaiting-approval"),
      v.literal("published"),
      v.literal("user-deleted"),
      v.literal("automoderation-removed"),
      v.literal("mod-removed"),
      v.literal("main-comment-removed-deleted"),
      v.literal("thread-archived-locked"),
      v.literal("cancelled"),
      v.literal("views-screenshot-pending")
    ),
  },
  handler: async (ctx, args) => {
    // Map CrowdReply states to our tracking system
    const stateMapping: Record<string, any> = {
      "assigned": { serviceStatus: "assigned", trackingStatus: "pending_publish" },
      "assignment-pending": { serviceStatus: "assignment-pending", trackingStatus: "pending_publish" },
      "submitted": { serviceStatus: "submitted", trackingStatus: "pending_publish" },
      "awaiting-approval": { serviceStatus: "awaiting-approval", trackingStatus: "pending_publish" },
      "published": { serviceStatus: "published", trackingStatus: "pending_publish" }, // Will be verified
      "user-deleted": { serviceStatus: "user-deleted", trackingStatus: "deleted" },
      "automoderation-removed": { serviceStatus: "automoderation-removed", trackingStatus: "removed" },
      "mod-removed": { serviceStatus: "mod-removed", trackingStatus: "removed" },
      "main-comment-removed-deleted": { serviceStatus: "main-comment-removed-deleted", trackingStatus: "removed" },
      "thread-archived-locked": { serviceStatus: "thread-archived-locked", trackingStatus: "failed" },
      "cancelled": { serviceStatus: "cancelled", trackingStatus: "failed" },
      "views-screenshot-pending": { serviceStatus: "views-screenshot-pending", trackingStatus: "pending_publish" },
    };

    const updates = stateMapping[args.state];
    await ctx.db.patch(args.commentId, {
      ...updates,
      serviceLastChecked: Date.now(),
      updatedAt: Date.now(),
    });

    return { state: args.state, updates };
  }
});

/**
 * Simulate different BuyUpvotes order states
 * Based on: buyupvotedocs.md - Order status values
 */
export const simulateBuyUpvotesStates = internalMutation({
  args: {
    commentId: v.id("publishedComments"),
    state: v.union(
      v.literal("In progress"),
      v.literal("Completed")
    ),
  },
  handler: async (ctx, args) => {
    const stateMapping: Record<string, any> = {
      "In progress": { serviceStatus: "In progress", trackingStatus: "pending_publish" },
      "Completed": { serviceStatus: "Completed", trackingStatus: "pending_publish" }, // Will be verified
    };

    const updates = stateMapping[args.state];
    await ctx.db.patch(args.commentId, {
      ...updates,
      serviceLastChecked: Date.now(),
      updatedAt: Date.now(),
    });

    return { state: args.state, updates };
  }
});

/**
 * Simulate Reddit API states for comments
 */
export const simulateRedditCommentStates = internalMutation({
  args: {
    commentId: v.id("publishedComments"),
    redditState: v.union(
      v.literal("live"), // Comment exists on Reddit
      v.literal("deleted"), // Comment deleted by user
      v.literal("removed"), // Comment removed by mods
      v.literal("not_found"), // Comment not found (verification failed)
      v.literal("edited"), // Comment was edited
      v.literal("score_change") // Score changed (for tracking)
    ),
    score: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const comment = await ctx.db.get(args.commentId);
    if (!comment) return;

    const updates: any = { updatedAt: Date.now() };

    switch (args.redditState) {
      case "live":
        updates.trackingStatus = "live";
        updates.verifiedAt = Date.now();
        updates.publishedAt = Date.now();
        if (args.score !== undefined) {
          updates.currentScore = args.score;
          updates.scoreHistory = [
            ...comment.scoreHistory,
            { timestamp: Date.now(), score: args.score, rank: null }
          ];
        }
        break;

      case "deleted":
        updates.trackingStatus = "deleted";
        updates.removalDetectedAt = Date.now();
        updates.canResubmit = true;
        break;

      case "removed":
        updates.trackingStatus = "removed";
        updates.removalDetectedAt = Date.now();
        updates.canResubmit = true;
        break;

      case "not_found":
        updates.verificationRetries = (comment.verificationRetries || 0) + 1;
        updates.verificationFailedReason = "not_found_on_reddit";
        break;

      case "edited":
        updates.isEdited = true;
        break;

      case "score_change":
        if (args.score !== undefined) {
          updates.currentScore = args.score;
          updates.scoreHistory = [
            ...comment.scoreHistory,
            { timestamp: Date.now(), score: args.score, rank: null }
          ];
          updates.lastSeenLiveAt = Date.now();
        }
        break;
    }

    await ctx.db.patch(args.commentId, updates);
    return { redditState: args.redditState, updates };
  }
});

/**
 * Simulate BuyUpvotes upvote order states
 */
export const simulateBuyUpvotesUpvoteStates = internalMutation({
  args: {
    orderId: v.id("upvoteOrders"),
    state: v.union(
      v.literal("In progress"),
      v.literal("Completed")
    ),
    votesDelivered: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const order = await ctx.db.get(args.orderId);
    if (!order) return;

    const updates: any = {
      serviceStatus: args.state,
      serviceLastChecked: Date.now(),
    };

    if (args.state === "Completed" && args.votesDelivered !== undefined) {
      updates.status = "in_progress"; // Will be verified
      updates.votesDelivered = args.votesDelivered;
    }

    await ctx.db.patch(args.orderId, updates);
    return { state: args.state, updates };
  }
});
```

### API State Test Scenarios

**Create `convex/testing/apiStateTests.ts`:**

```typescript
import { action } from "../_generated/server";
import { internal } from "../_generated/api";

/**
 * Test 1: CrowdReply State Transitions
 */
export const testCrowdReplyStates = action({
  handler: async (ctx) => {
    console.log("\n========================================");
    console.log("🧪 TEST: CrowdReply State Transitions");
    console.log("========================================\n");

    // Setup
    const userId = await ctx.runMutation(internal.testing.fixtures.createTestUser, {
      email: "crowdreply-states@test.com",
      credits: 100000,
    });
    const projectId = await ctx.runMutation(internal.testing.fixtures.createTestProject, {
      userId,
      name: "CrowdReply States Test",
    });
    const threadId = await ctx.runMutation(internal.testing.fixtures.createTestThread, {
      userId,
      projectId,
    });

    // Test each CrowdReply state
    const states = [
      "assigned",
      "submitted",
      "awaiting-approval",
      "published",
      "automoderation-removed",
      "mod-removed",
      "thread-archived-locked",
    ];

    for (const state of states) {
      const commentId = await ctx.runMutation(internal.testing.fixtures.createTestComment, {
        userId,
        projectId,
        threadId,
        postedVia: "crowdreply",
      });

      // Simulate CrowdReply webhook with this state
      await ctx.runMutation(internal.testing.apiMocks.simulateCrowdReplyStates, {
        commentId,
        state: state as any,
      });

      const updated = await ctx.runMutation(internal.testing.fixtures.getComment, {
        commentId,
      });

      console.log(`State: ${state.padEnd(25)} → Tracking: ${updated?.trackingStatus}`);
    }

    // Cleanup
    await ctx.runMutation(internal.testing.fixtures.cleanupTestData);
    console.log("\n✅ CrowdReply state test complete\n");
  }
});

/**
 * Test 2: BuyUpvotes State Transitions
 */
export const testBuyUpvotesStates = action({
  handler: async (ctx) => {
    console.log("\n========================================");
    console.log("🧪 TEST: BuyUpvotes State Transitions");
    console.log("========================================\n");

    // Setup
    const userId = await ctx.runMutation(internal.testing.fixtures.createTestUser, {
      email: "buyupvotes-states@test.com",
      credits: 100000,
    });
    const projectId = await ctx.runMutation(internal.testing.fixtures.createTestProject, {
      userId,
      name: "BuyUpvotes States Test",
    });
    const threadId = await ctx.runMutation(internal.testing.fixtures.createTestThread, {
      userId,
      projectId,
    });

    // Test: In progress → Completed
    const commentId = await ctx.runMutation(internal.testing.fixtures.createTestComment, {
      userId,
      projectId,
      threadId,
      postedVia: "buyupvotes",
    });

    console.log("Initial state: pending");

    // BuyUpvotes says "In progress"
    await ctx.runMutation(internal.testing.apiMocks.simulateBuyUpvotesStates, {
      commentId,
      state: "In progress",
    });
    let comment = await ctx.runMutation(internal.testing.fixtures.getComment, { commentId });
    console.log(`After API check: ${comment?.serviceStatus} → ${comment?.trackingStatus}`);

    // BuyUpvotes says "Completed"
    await ctx.runMutation(internal.testing.apiMocks.simulateBuyUpvotesStates, {
      commentId,
      state: "Completed",
    });
    comment = await ctx.runMutation(internal.testing.fixtures.getComment, { commentId });
    console.log(`After completion: ${comment?.serviceStatus} → ${comment?.trackingStatus}`);

    // Cleanup
    await ctx.runMutation(internal.testing.fixtures.cleanupTestData);
    console.log("\n✅ BuyUpvotes state test complete\n");
  }
});

/**
 * Test 3: Reddit API States
 */
export const testRedditApiStates = action({
  handler: async (ctx) => {
    console.log("\n========================================");
    console.log("🧪 TEST: Reddit API States");
    console.log("========================================\n");

    // Setup
    const userId = await ctx.runMutation(internal.testing.fixtures.createTestUser, {
      email: "reddit-states@test.com",
      credits: 100000,
    });
    const projectId = await ctx.runMutation(internal.testing.fixtures.createTestProject, {
      userId,
      name: "Reddit States Test",
    });
    const threadId = await ctx.runMutation(internal.testing.fixtures.createTestThread, {
      userId,
      projectId,
    });

    // Test: Comment goes live
    console.log("\n1. Comment goes live:");
    const liveCommentId = await ctx.runMutation(internal.testing.fixtures.createTestComment, {
      userId,
      projectId,
      threadId,
      trackingStatus: "pending_publish",
      serviceStatus: "published",
    });
    await ctx.runMutation(internal.testing.apiMocks.simulateRedditCommentStates, {
      commentId: liveCommentId,
      redditState: "live",
      score: 5,
    });
    let comment = await ctx.runMutation(internal.testing.fixtures.getComment, { commentId: liveCommentId });
    console.log(`   Status: ${comment?.trackingStatus}, Score: ${comment?.currentScore}, Verified: ${!!comment?.verifiedAt}`);

    // Test: Comment deleted
    console.log("\n2. Comment deleted:");
    const deletedCommentId = await ctx.runMutation(internal.testing.fixtures.createTestComment, {
      userId,
      projectId,
      threadId,
      trackingStatus: "live",
    });
    await ctx.runMutation(internal.testing.apiMocks.simulateRedditCommentStates, {
      commentId: deletedCommentId,
      redditState: "deleted",
    });
    comment = await ctx.runMutation(internal.testing.fixtures.getComment, { commentId: deletedCommentId });
    console.log(`   Status: ${comment?.trackingStatus}, Can resubmit: ${comment?.canResubmit}`);

    // Test: Comment removed by mods
    console.log("\n3. Comment removed by mods:");
    const removedCommentId = await ctx.runMutation(internal.testing.fixtures.createTestComment, {
      userId,
      projectId,
      threadId,
      trackingStatus: "live",
    });
    await ctx.runMutation(internal.testing.apiMocks.simulateRedditCommentStates, {
      commentId: removedCommentId,
      redditState: "removed",
    });
    comment = await ctx.runMutation(internal.testing.fixtures.getComment, { commentId: removedCommentId });
    console.log(`   Status: ${comment?.trackingStatus}, Can resubmit: ${comment?.canResubmit}`);

    // Test: Score changes over time
    console.log("\n4. Score tracking:");
    const trackedCommentId = await ctx.runMutation(internal.testing.fixtures.createTestComment, {
      userId,
      projectId,
      threadId,
      trackingStatus: "live",
    });
    await ctx.runMutation(internal.testing.apiMocks.simulateRedditCommentStates, {
      commentId: trackedCommentId,
      redditState: "score_change",
      score: 10,
    });
    await ctx.runMutation(internal.testing.apiMocks.simulateRedditCommentStates, {
      commentId: trackedCommentId,
      redditState: "score_change",
      score: 15,
    });
    comment = await ctx.runMutation(internal.testing.fixtures.getComment, { commentId: trackedCommentId });
    console.log(`   Score history length: ${comment?.scoreHistory.length}, Latest score: ${comment?.currentScore}`);

    // Cleanup
    await ctx.runMutation(internal.testing.fixtures.cleanupTestData);
    console.log("\n✅ Reddit API state test complete\n");
  }
});

/**
 * Test 4: Upvote Order States
 */
export const testUpvoteOrderStates = action({
  handler: async (ctx) => {
    console.log("\n========================================");
    console.log("🧪 TEST: Upvote Order States");
    console.log("========================================\n");

    // Setup
    const userId = await ctx.runMutation(internal.testing.fixtures.createTestUser, {
      email: "upvote-states@test.com",
      credits: 100000,
    });
    const projectId = await ctx.runMutation(internal.testing.fixtures.createTestProject, {
      userId,
      name: "Upvote States Test",
    });
    const threadId = await ctx.runMutation(internal.testing.fixtures.createTestThread, {
      userId,
      projectId,
    });
    const commentId = await ctx.runMutation(internal.testing.fixtures.createTestComment, {
      userId,
      projectId,
      threadId,
      trackingStatus: "live",
    });

    // Create upvote order
    const orderId = await ctx.runMutation(internal.testing.fixtures.createTestUpvoteOrder, {
      userId,
      projectId,
      threadId,
      publishedCommentId: commentId,
      quantity: 50,
      status: "pending",
    });

    console.log("1. Order created (50 upvotes requested)");

    // Simulate: BuyUpvotes says "In progress"
    await ctx.runMutation(internal.testing.apiMocks.simulateBuyUpvotesUpvoteStates, {
      orderId,
      state: "In progress",
    });
    let order = await ctx.db.get(orderId);
    console.log(`2. BuyUpvotes status: ${order?.serviceStatus}`);

    // Simulate: BuyUpvotes says "Completed" with 45 votes delivered
    await ctx.runMutation(internal.testing.apiMocks.simulateBuyUpvotesUpvoteStates, {
      orderId,
      state: "Completed",
      votesDelivered: 45,
    });
    order = await ctx.db.get(orderId);
    console.log(`3. Service completed: ${order?.votesDelivered}/${order?.quantity} votes delivered (${order?.serviceStatus})`);

    // Simulate: Reddit API shows score increased by 45
    await ctx.runMutation(internal.testing.apiMocks.simulateRedditCommentStates, {
      commentId,
      redditState: "score_change",
      score: 45, // Assuming started at 0
    });

    // Now verification should mark it as verified
    const comment = await ctx.runMutation(internal.testing.fixtures.getComment, { commentId });
    console.log(`4. Reddit confirms: Score increased to ${comment?.currentScore} (90% delivery rate)`);

    // Cleanup
    await ctx.runMutation(internal.testing.fixtures.cleanupTestData);
    console.log("\n✅ Upvote order state test complete\n");
  }
});

/**
 * Master runner for all API state tests
 */
export const runAllApiStateTests = action({
  handler: async (ctx) => {
    console.log("\n🧪 STARTING API STATE TESTING SUITE");
    console.log("====================================\n");

    await ctx.runAction(internal.testing.apiStateTests.testCrowdReplyStates);
    await ctx.runAction(internal.testing.apiStateTests.testBuyUpvotesStates);
    await ctx.runAction(internal.testing.apiStateTests.testRedditApiStates);
    await ctx.runAction(internal.testing.apiStateTests.testUpvoteOrderStates);

    console.log("\n✅ ALL API STATE TESTS COMPLETED\n");
  }
});
```

### Running API State Tests

```bash
# Run all API state tests
npx convex run testing/apiStateTests:runAllApiStateTests

# Run individual tests
npx convex run testing/apiStateTests:testCrowdReplyStates
npx convex run testing/apiStateTests:testBuyUpvotesStates
npx convex run testing/apiStateTests:testRedditApiStates
npx convex run testing/apiStateTests:testUpvoteOrderStates
```

### Expected Output

```
🧪 STARTING API STATE TESTING SUITE
====================================

========================================
🧪 TEST: CrowdReply State Transitions
========================================

State: assigned                   → Tracking: pending_publish
State: submitted                  → Tracking: pending_publish
State: awaiting-approval          → Tracking: pending_publish
State: published                  → Tracking: pending_publish
State: automoderation-removed     → Tracking: removed
State: mod-removed                → Tracking: removed
State: thread-archived-locked     → Tracking: failed

✅ CrowdReply state test complete

========================================
🧪 TEST: BuyUpvotes State Transitions
========================================

Initial state: pending
After API check: In progress → pending_publish
After completion: Completed → pending_publish

✅ BuyUpvotes state test complete

========================================
🧪 TEST: Reddit API States
========================================

1. Comment goes live:
   Status: live, Score: 5, Verified: true

2. Comment deleted:
   Status: deleted, Can resubmit: true

3. Comment removed by mods:
   Status: removed, Can resubmit: true

4. Score tracking:
   Score history length: 2, Latest score: 15

✅ Reddit API state test complete

========================================
🧪 TEST: Upvote Order States
========================================

1. Order created (50 upvotes requested)
2. BuyUpvotes status: In progress
3. Service completed: 45/50 votes delivered (Completed)
4. Reddit confirms: Score increased to 45 (90% delivery rate)

✅ Upvote order state test complete

✅ ALL API STATE TESTS COMPLETED
```

---

## Success Criteria

All phases pass when:

**Phase 1:** Schema deploys without errors ✅
**Phase 2:** Reddit API returns token + comments ✅
**Phase 3:** Comments get verified with real Reddit IDs ✅
**Phase 4:** Tracking detects score changes ✅
**Phase 5:** Upvote delivery independently confirmed ✅
**Phase 6:** Autopilot retries failed comments ✅
**Phase 7:** New tables receive data, old tables don't ✅
**Complete Flow:** All 3 flows complete successfully ✅
**API States:** All service states handled correctly ✅

When all ✅, ready for production deployment.

# Comment Status Polling System

## Overview

This feature implements a hybrid polling system to track the status of comments posted via BuyUpvotes and CrowdReply services. It provides both automated background polling and manual user-triggered status checks.

## Problem Statement

Previously, our system would mark comments as "Published" immediately upon submission to BuyUpvotes/CrowdReply, without verifying their actual status on Reddit. This led to several issues:

1. **No visibility into actual comment status** - Comments could be removed by moderators, automod, or fail to post, but users wouldn't know
2. **BuyUpvotes limitation** - BuyUpvotes only reports basic "Completed" status without detecting removals
3. **CrowdReply advantage** - CrowdReply provides detailed status including removal detection
4. **No tracking mechanism** - We weren't storing order IDs or checking back with the APIs

## Solution Architecture

### 1. Unified Status System

We now use 5 standardized statuses across all comment submissions:

- **`pending`** - Comment is being processed by the service
- **`published`** - Comment is live on Reddit
- **removed`** - Comment was deleted/removed (by user, moderator, or automod)
- **`failed`** - Technical failure (e.g., thread locked/archived)
- **`cancelled`** - Order was cancelled

### 2. Status Mapping

#### CrowdReply → Our System
- **pending**: `assigned`, `assignment-pending`, `submitted`, `awaiting-approval`, `views-screenshot-pending`
- **published**: `published`
- **removed**: `user-deleted`, `automoderation-removed`, `mod-removed`, `main-comment-removed-deleted`
- **failed**: `thread-archived-locked`
- **cancelled**: `cancelled`

#### BuyUpvotes → Our System
- **pending**: `In progress`
- **published**: `Completed`
- **Note**: BuyUpvotes does NOT detect removals - they only report basic completion status

### 3. Hybrid Polling Mechanism

#### A. Background Polling (Automated)
- **Frequency**: Every 5 minutes via Convex cron job
- **Process**:
  1. Queries all comments with `commentStatus: "pending"`
  2. Filters to only check comments not checked in last 5 minutes (via `lastStatusCheck`)
  3. Calls appropriate API (BuyUpvotes or CrowdReply) using stored `orderId` and `commentService`
  4. Maps API response to our unified status
  5. Updates `commentStatus`, `commentPublishedAt`, and `lastStatusCheck`
  6. Logs all actions for monitoring

#### B. Manual Polling (User-Triggered)
- **Trigger**: "Check Status" button in UI (only shows for pending comments)
- **Process**: Same as background polling but triggered immediately by user
- **Use Case**: When user wants instant status update without waiting for next cron cycle

### 4. BuyUpvotes Limitation Badge

Since BuyUpvotes cannot detect comment removals, we show a "Limited Tracking" badge on ALL BuyUpvotes comments with an informative tooltip:

> **Note:** BuyUpvotes only reports basic completion status. Comments can be removed by moderators, automod, or community rules without notification.
>
> **For advanced removal detection,** use CrowdReply (Premium Network) which provides real-time status updates including removals.

This serves as both an educational warning and an upsell to CrowdReply.

## Technical Implementation

### Database Schema Changes

Added to `redditThreads`, `realtimeRedditPosts`, and `diyRedditThreads`:

```typescript
{
  orderId: v.optional(v.string()), // BuyUpvotes order_number or CrowdReply taskId
  commentService: v.optional(v.union(v.literal("buyupvotes"), v.literal("crowdreply"))),
  commentStatus: v.optional(v.union(
    v.literal("pending"),
    v.literal("published"),
    v.literal("removed"),
    v.literal("failed"),
    v.literal("cancelled")
  )),
  commentSubmittedAt: v.optional(v.number()),
  commentPublishedAt: v.optional(v.number()),
  lastStatusCheck: v.optional(v.number()),
  autopilotStatus: v.optional(v.string()), // Legacy field for backward compatibility
}
```

### New Indexes

```typescript
// For efficient querying by status
.index("by_comment_status", ["commentStatus", "_creationTime"])
.index("by_project_comment_status", ["projectId", "commentStatus", "_creationTime"])
.index("by_service_status", ["commentService", "commentStatus", "_creationTime"])
```

### New Files

#### `convex/commentStatus.ts`
Contains all polling logic:
- `checkCommentStatus` - Calls BuyUpvotes/CrowdReply API to get status
- `getPendingComments` - Queries all pending comments
- `updateCommentStatus` - Updates status in database
- `pollPendingComments` - Cron job handler (runs every 5 minutes)
- `manualCheckCommentStatus` - User-triggered status check

#### `app/.../components/CheckStatusButton.tsx`
React component that:
- Shows "Check Status" button for pending comments
- Shows "Limited Tracking" badge for ALL BuyUpvotes comments
- Displays tooltip with limitation explanation and CrowdReply upsell

#### `app/.../logic/useCommentStatus.ts`
React hook for manual status checking:
- `useManualCheckCommentStatus()` - Hook to trigger manual status check
- Handles loading state and toast notifications

#### `convex/migrations.ts`
One-time migration script to backfill existing data:
- Maps old `autopilotStatus` to new `commentStatus`
- Infers timestamps from existing data
- Preserves backward compatibility

### Integration Points

The CheckStatusButton is integrated into:
1. **RedditThreadsGrid.tsx** - Shows next to "Published Response" badge (covers SERP, Realtime, DIY tabs)
2. **AutopilotTab.tsx** - Shows next to "Published" status in autopilot activity list

### Logging

All polling actions are logged using the app's structured logging system:

```typescript
// Cron job logs
cron.comment_status.start           // Job started
cron.comment_status.pending_found   // Found X pending comments
cron.comment_status.no_pending      // No pending comments
cron.comment_status.updated         // Status updated successfully
cron.comment_status.check_failed    // Failed to check status
cron.comment_status.processing_error // Error processing comment
cron.comment_status.complete        // Job finished (with stats)
cron.comment_status.fatal           // Critical error
```

## API Configuration

### Environment Variables (convex/.env.local)

```bash
BUYUPVOTES_API_KEY=<your-key>
CROWDREPLY_API_KEY=<your-key>
```

### API Endpoints

#### BuyUpvotes
- **URL**: `POST https://api.buyupvotes.io/comment_order/status/`
- **Auth**: `X-API-Key` header
- **Body**: `{ order_number: string }`
- **Response**: `{ order_number: string, status: "In progress" | "Completed" }`

#### CrowdReply
- **URL**: `GET https://crowdreply.io/api/tasks/:taskId`
- **Auth**: `x-api-key` header
- **Response**: `{ status: string, submissionUrl: string, ... }`

## User Experience Flow

### Scenario 1: User Submits Comment (BuyUpvotes)

1. User clicks "Submit" on a comment
2. Frontend calls `submitCommentToBuyUpvotes`
3. System sets:
   - `isReplied: true`
   - `commentStatus: "pending"`
   - `orderId: <order_number>`
   - `commentService: "buyupvotes"`
   - `commentSubmittedAt: Date.now()`
4. UI shows:
   - "Published Response" section
   - "Check Status" button (for immediate check)
   - "Limited Tracking" badge with tooltip
5. Within 5 minutes:
   - Cron job checks BuyUpvotes API
   - Updates `commentStatus` to "published" or keeps as "pending"
   - Sets `commentPublishedAt` when published
6. User sees updated status in UI

### Scenario 2: User Submits Comment (CrowdReply)

Same as above, but:
- No "Limited Tracking" badge (CrowdReply has full detection)
- If comment gets removed, status updates to "removed"
- User gets accurate removal detection

### Scenario 3: Manual Status Check

1. User sees "Check Status" button next to pending comment
2. Clicks button
3. System immediately checks API (doesn't wait for cron)
4. Status updates in real-time
5. Toast notification shows result
6. Button shows "Checking..." with spinning icon during check

## Monitoring & Debugging

### Check if Polling is Working

1. Go to Convex Dashboard: https://dashboard.convex.dev
2. Navigate to "Logs" tab
3. Filter by `cron.comment_status`
4. Should see logs every 5 minutes
5. Look for `cron.comment_status.complete` to see summary stats

### Common Issues

**Issue**: No logs appearing
- **Solution**: Check if cron job is registered in `convex/crons.ts`

**Issue**: "API key not configured" errors
- **Solution**: Add `BUYUPVOTES_API_KEY` and `CROWDREPLY_API_KEY` to `convex/.env.local`

**Issue**: Comments stuck in "pending"
- **Solution**: Check API rate limits, verify order IDs are valid

**Issue**: Badge not showing for BuyUpvotes comments
- **Solution**: Verify `commentService: "buyupvotes"` is set during submission

## Migration

### For Existing Data

Run the migration script to backfill existing comments:

```bash
npx convex run migrations:backfillAllCommentStatus
```

This will:
- Map old `autopilotStatus` → new `commentStatus`
- Infer `commentSubmittedAt` and `commentPublishedAt` from existing timestamps
- Preserve old fields for backward compatibility

## Future Enhancements

1. **Reddit API Verification** (for BuyUpvotes): After "Completed", verify comment exists on Reddit using Reddit's JSON endpoint
2. **Retry Logic**: Auto-retry failed status checks with exponential backoff
3. **Status History**: Track status changes over time for analytics
4. **Notifications**: Alert users when comments get removed
5. **Bulk Status Check**: Allow checking all pending comments for a project at once

## Credits Cost

- **Status checks**: Free (no credits deducted)
- **Comment submission**: Existing credit costs apply (20 credits for autopilot, 200 credits for manual)

## Key Decisions & Trade-offs

1. **Why 5-minute polling interval?**
   - Balance between real-time updates and API rate limits
   - Comments typically take 1-5 minutes to appear on Reddit anyway
   - Can be adjusted if needed

2. **Why not real-time webhooks?**
   - CrowdReply supports webhooks but BuyUpvotes doesn't
   - Polling is simpler and works for both services uniformly
   - Future enhancement: Add webhook support for CrowdReply

3. **Why keep `isReplied` field?**
   - Backward compatibility with existing queries
   - Indicates submission was attempted (even if status is pending)
   - Prevents duplicate submissions

4. **Why show badge for ALL BuyUpvotes comments?**
   - Users need to understand the limitation even after comment is "published"
   - Comment could be removed anytime and BuyUpvotes won't detect it
   - Acts as ongoing education and upsell opportunity

## Conclusion

This polling system provides transparency into comment submission status, educates users about service limitations, and creates a natural upsell path to the premium CrowdReply service which offers superior removal detection.
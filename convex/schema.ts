import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// Reusable field definitions for consistent schema structure
export const commonFields = {
  status: v.union(
    v.literal("pending"),
    v.literal("running"),
    v.literal("completed"),
    v.literal("failed"),
    v.literal("scheduled"),
  ), // Operation state: pending/running/completed/failed/scheduled
};

// User account management - stores user profiles and billing information
export const usersTableFields = {
  djangoUserId: v.string(), // Reference to Django backend user ID for auth
  email: v.string(), // User email cached from Django for quick access
  currentCycleCreditsAvailable: v.number(), // Remaining credits for current billing period
  currentCycleCreditsConsumed: v.number(), // Credits used this billing period
  lifetimeCreditsUsed: v.optional(v.number()), // Total credits used across all time
  subscriptionTier: v.optional(v.string()), // User's plan: any string from Django BE
  subscriptionInterval: v.optional(
    v.union(v.literal("monthly"), v.literal("annual")),
  ), // User's billing interval: monthly/annual
  subscriptionStatus: v.optional(
    v.union(v.literal("active"), v.literal("cancelled"), v.literal("expired")),
  ), // Subscription state
  stripeCustomerId: v.optional(v.string()), // Stripe customer ID for payment processing
  lastCreditDripAt: v.optional(v.number()), // Last time monthly credits were dripped for annual subscriptions
  createdAt: v.number(), // Account creation timestamp
  updatedAt: v.number(), // Last modification timestamp
};

// Project configuration - represents user's products/companies to track
export const projectsTableFields = {
  userId: v.id("users"), // Owner of this project
  name: v.string(), // Project/company name
  website: v.optional(v.string()), // Website URL - used as domain for brand tracking OR exact URL for URL tracking
  logo: v.optional(v.string()), // Logo image URL for UI
  description: v.string(), // Business description for LLM context
  keywords: v.array(v.string()), // Keywords to monitor across LLM platforms
  testMode: v.optional(v.boolean()), // Whether this is a test mode project (uses sample data, no credits)
  country: v.optional(v.string()), // Country name for prompt-based localization (e.g., "United States", "France")
  city: v.optional(v.string()), // City name for prompt-based localization (e.g., "New York", "Paris")
  createdAt: v.number(), // Project creation timestamp
  updatedAt: v.number(), // Last modification timestamp
};

// Scan configuration - defines how and when to monitor a project's keywords
export const projectScanTableFields = {
  userId: v.id("users"), // Scan owner
  projectId: v.id("projects"), // Project being scanned
  status: commonFields.status, // Scan configuration state
  keywords: v.array(v.string()), // Keywords to search across LLM platforms
  runs: v.optional(v.array(v.id("projectScanRuns"))), // Historical scan executions
  type: v.union(v.literal("one-time"), v.literal("recurring")), // One-time or recurring scan
  scanType: v.optional(v.union(
    v.literal("broad_mention"), // Track company/brand mentions (default, current behavior)
    v.literal("exact_url")       // Track specific URLs/pages for sub-URL level tracking
  )), // Scan tracking granularity
  recurringInterval: v.optional(
    v.union(v.literal("daily"), v.literal("weekly"), v.literal("monthly")),
  ), // Frequency for recurring scans
  testMode: v.optional(v.boolean()), // Whether this scan contains test data (no real API calls)
  createdAt: v.number(), // Scan configuration creation timestamp
  lastRunCompletedAt: v.optional(v.number()), // Most recent successful run timestamp
  nextRunAt: v.optional(v.number()), // Next scheduled run timestamp
};

// Individual scan execution - represents one instance of running a project scan
export const projectScanRunsTableFields = {
  userId: v.id("users"), // Run owner
  projectId: v.id("projects"), // Project being scanned
  projectScanId: v.id("projectScans"), // Parent scan configuration
  scanType: v.optional(v.union(
    v.literal("broad_mention"), // Inherited from parent scan
    v.literal("exact_url")
  )), // Scan tracking granularity
  runNumber: v.number(), // Sequential run number (1, 2, 3, etc.)
  progress: v.optional(v.number()), // Completion percentage (0-100)
  status: commonFields.status, // Run execution state
  startedAt: v.number(), // Run start timestamp
  completedAt: v.optional(v.number()), // Run completion timestamp
  keywordEngineResults: v.optional(v.array(v.id("keywordEngineScans"))), // Individual engine results from this run
  errorMessage: v.optional(v.string()), // Error description if run failed
};

// Individual engine scan result - one record per keyword per AI engine (simplified architecture)
export const keywordEngineScansTableFields = {
  userId: v.id("users"), // Scan owner
  projectId: v.id("projects"), // Project this keyword belongs to
  projectScanId: v.id("projectScans"), // Parent scan configuration
  projectScanRunId: v.id("projectScanRuns"), // Run instance that generated this data
  keyword: v.string(), // The searched keyword
  engine: v.union(
    v.literal("chatgpt"),
    v.literal("claude"),
    v.literal("gemini"),
    v.literal("perplexity"),
    v.literal("google_ai_overview"),
    v.literal("google_organic"),
  ), // AI engine used
  rankings: v.union(
    v.array(v.string()), // Broad mention: ["Ahrefs", "Semrush", "Moz"] (legacy/default)
    v.array(v.object({   // Exact URL: [{position, company, url, title}]
      position: v.number(),
      company: v.string(),
      url: v.optional(v.string()),
      title: v.optional(v.string()),
    }))
  ), // Ordered ranking results (format depends on scanType)
  projectRank: v.optional(v.number()), // Project position in results (1-based, null if not found) - for broad_mention checks company name, for exact_url checks specific URL
  sources: v.array(
    v.object({
      title: v.string(), // Source title
      url: v.string(), // Source URL
    }),
  ), // Source URLs for verification
  aiOverviewData: v.optional(
    v.object({
      summaryText: v.string(), // AI-generated summary text
      hasAsyncContent: v.boolean(), // Whether async content was loaded
      referenceCount: v.number(), // Number of references cited
    }),
  ), // Additional data for google_ai_overview engine
  cost: v.number(), // API cost for this specific call
  status: commonFields.status, // Individual engine scan execution state
  error: v.optional(v.string()), // Error message if this engine scan failed
  createdAt: v.number(), // Engine scan start timestamp
  completedAt: v.optional(v.number()), // Engine scan completion timestamp
};

// Global engine request tracking - for enforcing rate limits across ALL scans
// Each record represents one in-flight request to a specific engine
export const engineRequestTrackerTableFields = {
  engine: v.union(
    v.literal("chatgpt"),
    v.literal("claude"),
    v.literal("gemini"),
    v.literal("perplexity"),
    v.literal("google_ai_overview"),
    v.literal("google_organic"),
  ), // Which AI engine this request is for
  scanRunId: v.id("projectScanRuns"), // Which scan run owns this request
  keyword: v.string(), // Which keyword is being processed
  status: v.union(
    v.literal("in_flight"), // Request is currently executing
    v.literal("completed"),  // Request finished successfully
    v.literal("failed"),     // Request failed
  ),
  startedAt: v.number(), // When this request started
  completedAt: v.optional(v.number()), // When this request finished
};

// Keyword Research sessions and results
export const keywordResearchSessionsTableFields = {
  userId: v.id("users"),
  keywords: v.array(v.string()),
  status: commonFields.status,
  createdAt: v.number(),
  completedAt: v.optional(v.number()),
  errorMessage: v.optional(v.string()),
  // New: session mode and seed domain for domain-based discovery
  mode: v.optional(v.union(v.literal("keywords"), v.literal("domain"))),
  seedDomain: v.optional(v.string()),
  // Pagination state for domain-ranked keywords (uses numeric offset)
  rankedOffset: v.optional(v.number()),
  rankedTotalCount: v.optional(v.number()),
};

export const keywordResearchResultsTableFields = {
  userId: v.id("users"),
  sessionId: v.id("keywordResearchSessions"),
  keyword: v.string(),
  searchVolume: v.optional(v.number()),
  // Monthly trend data from DataForSEO: ai_monthly_searches
  aiMonthly: v.optional(
    v.array(
      v.object({ year: v.number(), month: v.number(), volume: v.number() })
    )
  ),
  // Google Ads monthly search volume
  googleVolume: v.optional(v.number()),
  googleMonthly: v.optional(
    v.array(
      v.object({ year: v.number(), month: v.number(), volume: v.number() })
    )
  ),
  // Google Ads competition index (0-100) treated as Keyword Difficulty
  googleDifficulty: v.optional(v.number()),
  // API cost for this session/item (store for later cost analysis)
  cost: v.optional(v.number()),
  // Legacy field retained for backward compatibility (no longer used)
  aiTraffic: v.optional(v.number()),
  // Whether keyword came from related suggestions
  isRelated: v.optional(v.boolean()),
  // New: ranked keyword extras when session originates from a domain
  rankedPosition: v.optional(v.number()),
  rankedUrl: v.optional(v.string()),
  rankedType: v.optional(v.string()),
  createdAt: v.number(),
};

// Sentiment Analysis tables — export field validators for reuse
export const brandSentimentReportsTableFields = {
  userId: v.id("users"),
  projectId: v.optional(v.id("projects")),
  brand: v.string(),
  status: commonFields.status,
  createdAt: v.number(),
  completedAt: v.optional(v.number()),
  errorMessage: v.optional(v.string()),
};

export const aiBrandSentimentsTableFields = {
  reportId: v.id("brandSentimentReports"),
  engine: v.union(
    v.literal("chatgpt"),
    v.literal("claude"),
    v.literal("gemini"),
    v.literal("perplexity"),
  ),
  summaryText: v.string(),
  sentimentLabel: v.union(
    v.literal("positive"),
    v.literal("neutral"),
    v.literal("negative"),
  ),
  confidence: v.number(), // 0..1
  citations: v.array(v.object({ title: v.string(), url: v.string() })),
  cost: v.optional(v.number()),
  createdAt: v.number(),
};

export const aiBrandReviewsTableFields = {
  reportId: v.id("brandSentimentReports"),
  engine: v.union(
    v.literal("chatgpt"),
    v.literal("claude"),
    v.literal("gemini"),
    v.literal("perplexity"),
  ),
  rawText: v.optional(v.string()),
  items: v.array(
    v.object({
      review: v.string(),
      classification: v.union(
        v.literal("positive"),
        v.literal("neutral"),
        v.literal("negative"),
      ),
      confidence: v.optional(v.number()),
    }),
  ),
  citations: v.array(v.object({ title: v.string(), url: v.string() })),
  // Optional per-record error string to capture extraction/classification issues
  error: v.optional(v.string()),
  // Total USD cost estimate for this record (DFS cost + OR cost)
  cost: v.optional(v.number()),
  createdAt: v.number(),
};


// Structured logs for Sentiment pipeline
export const brandSentimentLogsTableFields = {
  reportId: v.id("brandSentimentReports"),
  engine: v.optional(v.union(
    v.literal("chatgpt"),
    v.literal("claude"),
    v.literal("gemini"),
    v.literal("perplexity"),
  )),
  step: v.string(), // e.g., 'opinion', 'opinion_classify', 'reviews', 'reviews_extract', 'reviews_classify'
  level: v.union(v.literal("info"), v.literal("warn"), v.literal("error")),
  message: v.string(),
  data: v.optional(v.string()), // JSON string payload (truncate client-side)
  createdAt: v.number(),
};

// Reddit Automations — Project-based Reddit monitoring and discovery
export const redditAutomationProjectsTableFields = {
  userId: v.id("users"), // Project owner
  name: v.string(), // Project name from user input
  description: v.optional(v.string()), // Optional project description
  // Keyword source tracking
  keywordSource: v.union(v.literal("domain_extraction"), v.literal("manual_entry")), // How keywords were discovered
  // Domain analysis data (if keywordSource is domain_extraction)
  domains: v.optional(v.array(v.string())), // Input domains for analysis
  businessSummary: v.optional(v.string()), // Extracted business context from homepage
  businessMetadata: v.optional(
    v.object({
      title: v.optional(v.string()), // Homepage title
      description: v.optional(v.string()), // Meta description
      image: v.optional(v.string()), // Primary image URL
    }),
  ), // Homepage metadata for context
  // Keywords (either discovered or manually entered)
  keywords: v.array(
    v.object({
      keyword: v.string(), // The keyword phrase
      searchVolume: v.number(), // Monthly search volume from DataForSEO
      source: v.optional(v.union(v.literal("original"), v.literal("openrouter"))), // Keyword origin tracking
    })
  ), // Final curated keyword list with search volumes for Reddit discovery
  totalSearchVolume: v.optional(v.number()), // Combined search volume from original keywords only
  // Processing state
  status: v.union(
    v.literal("pending"),
    v.literal("running"),
    v.literal("completed"),
    v.literal("failed"),
    v.literal("scheduled"),
    v.literal("paused"),
  ), // Project processing state (includes paused for Reddit automations)
  progress: v.optional(v.number()), // Processing completion percentage (0-100)
  progressMessage: v.optional(v.string()), // Current processing step description
  // Results summary
  totalRedditThreads: v.optional(v.number()), // Count of discovered Reddit threads
  totalComments: v.optional(v.number()), // Count of extracted comments
  estimatedMonthlyTraffic: v.optional(v.number()), // Combined estimated monthly traffic from all Reddit threads
  // Test mode support
  testMode: v.optional(v.boolean()), // Whether this is a test mode project
  // Autopilot support
  autopilot: v.optional(v.boolean()), // Whether autopilot is enabled for this project
  // Custom writing instructions for AI replies
  customWritingInstructions: v.optional(v.string()), // User-defined writing style instructions for AI-generated replies
  // Timestamps
  createdAt: v.number(),
  completedAt: v.optional(v.number()),
  lastRunAt: v.optional(v.number()),
  errorMessage: v.optional(v.string()),
};

// Reddit Threads — SERP-discovered Reddit threads linked to projects and keywords
export const redditThreadsTableFields = {
  userId: v.id("users"), // Thread owner
  projectId: v.id("redditAutomationProjects"), // Parent project
  // Discovery context
  keyword: v.string(), // Keyword that discovered this thread
  serpPosition: v.number(), // Position in SERP when discovered (1-20)
  serpSnippet: v.optional(v.string()), // SERP snippet text
  // Reddit thread metadata (from Reddit API)
  redditId: v.string(), // Reddit thread ID (e.g., "1e3psy4")
  url: v.string(), // Full Reddit URL
  title: v.string(), // Thread title
  selftext: v.optional(v.string()), // Thread body text
  selftextHtml: v.optional(v.string()), // Thread body HTML
  subreddit: v.string(), // Subreddit name without r/ prefix
  subredditPrefixed: v.string(), // Subreddit with r/ prefix (e.g., "r/localseo")
  subredditType: v.optional(v.string()), // Subreddit visibility type (public, private, etc.)
  subredditSubscribers: v.optional(v.number()), // Subreddit subscriber count
  author: v.string(), // Thread author username
  authorFullname: v.optional(v.string()), // Reddit author fullname (t2_xxx)
  // Thread metrics
  score: v.number(), // Upvotes minus downvotes
  upvoteRatio: v.optional(v.number()), // Ratio of upvotes (0.0-1.0)
  numComments: v.number(), // Total comment count
  estimatedTraffic: v.optional(v.number()), // Estimated monthly traffic from DataForSEO
  // Thread status
  isLocked: v.optional(v.boolean()), // Whether thread is locked
  isArchived: v.optional(v.boolean()), // Whether thread is archived
  isRemoved: v.optional(v.boolean()), // Whether thread was removed by mods/admins
  isQuarantined: v.optional(v.boolean()), // Whether subreddit is quarantined
  over18: v.optional(v.boolean()), // NSFW status
  // Timestamps
  createdUtc: v.number(), // Reddit thread creation timestamp
  editedUtc: v.optional(v.number()), // Last edit timestamp if edited
  // Processing metadata
  commentsHydrated: v.optional(v.boolean()), // Whether comments have been fetched
  commentsCount: v.optional(v.number()), // Number of comments we've stored
  // AI Reply tracking
  aiReply: v.optional(v.string()), // Generated AI reply content
  aiReplyGeneratedAt: v.optional(v.number()), // When AI reply was generated
  isReplied: v.optional(v.boolean()), // Whether user has marked as replied
  repliedAt: v.optional(v.number()), // When user marked as replied
  isArchivedByUser: v.optional(v.boolean()), // Whether user has archived this thread
  archivedByUserAt: v.optional(v.number()), // When user archived this thread
  // Comment submission tracking (unified for both manual and autopilot)
  orderId: v.optional(v.string()), // BuyUpvotes or CrowdReply order/task ID for tracking
  commentService: v.optional(v.union(v.literal("buyupvotes"), v.literal("crowdreply"))), // Which service was used to post the comment
  commentStatus: v.optional(v.union(v.literal("pending"), v.literal("published"), v.literal("removed"), v.literal("failed"), v.literal("cancelled"))), // Unified comment status
  // Status Mapping: CrowdReply → Our System
  //   pending: assigned, assignment-pending, submitted, awaiting-approval, views-screenshot-pending
  //   published: published
  //   removed: user-deleted, automoderation-removed, mod-removed, main-comment-removed-deleted
  //   failed: thread-archived-locked (technical failure)
  //   cancelled: cancelled
  // Status Mapping: BuyUpvotes → Our System
  //   pending: In progress
  //   published: Completed
  autopilotStatus: v.optional(v.string()), // Legacy field for backward compatibility with old data
  commentSubmittedAt: v.optional(v.number()), // When comment was submitted to service
  commentPublishedAt: v.optional(v.number()), // When comment was published on Reddit
  lastStatusCheck: v.optional(v.number()), // Last time we checked status via API
  crowdReplyTaskData: v.optional(v.any()), // Full CrowdReply API response for published comments (includes rank, score, etc.)
  // Retry metadata for autopilot error retries
  autopilotRetryAttempt: v.optional(v.number()),
  autopilotNextRetryAt: v.optional(v.number()),
  // Retry metadata for comment removal retries (separate from failure retries)
  removalRetryAttempt: v.optional(v.number()), // Number of times we've retried after removal (max 3)
  removalRetryNextAt: v.optional(v.number()), // Next retry timestamp for removed comments
  // Reddit comment monitoring (independent tracking via Reddit API)
  submittedCommentText: v.optional(v.string()), // Exact text sent to BuyUpvotes/CrowdReply (for text matching)
  redditCommentId: v.optional(v.string()), // Reddit ID of our posted comment (e.g., "abc123")
  currentRank: v.optional(v.number()), // Current rank position in thread (1 = top comment)
  currentScore: v.optional(v.number()), // Current upvote score from Reddit
  topCommentScore: v.optional(v.number()), // Top comment's score (for competitive analysis)
  rankHistory: v.optional(v.array(v.object({
    rank: v.number(), // Rank position at this timestamp
    score: v.number(), // Upvote score at this timestamp
    topCommentScore: v.optional(v.number()), // Top comment's score at this timestamp
    timestamp: v.number(), // When this was recorded
  }))), // Historical rank tracking
  removalHistory: v.optional(v.array(v.object({
    removedAt: v.number(), // When comment was detected as removed
    commentText: v.string(), // Text of removed comment
    orderId: v.optional(v.string()), // Order ID of removed comment
    commentService: v.optional(v.string()), // Service used (buyupvotes/crowdreply)
  }))), // Track previous removal attempts for analytics
  createdAt: v.number(), // When we discovered this thread
  updatedAt: v.optional(v.number()), // Last time we updated this record
};

// Reddit Comments — Top-level comments and replies from discovered threads (unified across all 4 tabs)
export const redditCommentsTableFields = {
  userId: v.id("users"), // Comment owner
  projectId: v.id("redditAutomationProjects"), // Parent project
  // UNIFIED: Support comments from all 4 data sources
  threadId: v.optional(v.id("redditThreads")), // Parent SERP thread (if dataType=serp)
  realtimePostId: v.optional(v.id("realtimeRedditPosts")), // Parent realtime post (if dataType=realtime)
  diyThreadId: v.optional(v.id("diyRedditThreads")), // Parent DIY thread (if dataType=diy)
  historicalPostId: v.optional(v.id("historicalRedditPosts")), // Parent historical post (if dataType=historical)
  dataType: v.optional(v.union(v.literal("serp"), v.literal("realtime"), v.literal("diy"), v.literal("historical"))), // Source type for this comment (optional for backward compatibility)
  // Reddit comment metadata
  redditId: v.string(), // Reddit comment ID (e.g., "n97qqmc")
  parentId: v.optional(v.string()), // Parent comment ID (null for top-level)
  linkId: v.string(), // Link to parent thread (t3_xxx format)
  // Comment content
  body: v.string(), // Comment text
  bodyHtml: v.string(), // Comment HTML
  author: v.string(), // Comment author username
  authorFullname: v.optional(v.string()), // Reddit author fullname (t2_xxx)
  // Comment metrics
  score: v.number(), // Comment score (upvotes - downvotes)
  ups: v.optional(v.number()), // Upvote count
  downs: v.optional(v.number()), // Downvote count
  controversiality: v.optional(v.number()), // Controversy score
  // Comment hierarchy
  depth: v.number(), // Nesting level (0 for top-level, 1 for reply, etc.)
  isSubmitter: v.optional(v.boolean()), // Whether author is the thread submitter
  // Comment status
  isEdited: v.optional(v.boolean()), // Whether comment was edited
  isRemoved: v.optional(v.boolean()), // Whether comment was removed/deleted
  isStickied: v.optional(v.boolean()), // Whether comment is stickied
  // Timestamps
  createdUtc: v.number(), // Reddit comment creation timestamp
  editedUtc: v.optional(v.number()), // Last edit timestamp if edited
  // Processing metadata
  createdAt: v.number(), // When we stored this comment
};

// Reddit Automation Logs — Processing logs for project-specific operations
export const redditAutomationLogsTableFields = {
  userId: v.id("users"), // Log owner
  projectId: v.id("redditAutomationProjects"), // Related project
  // Log metadata
  step: v.string(), // Processing step (e.g., 'domain_analysis', 'keyword_discovery', 'serp_search', 'reddit_hydration')
  level: v.union(v.literal("info"), v.literal("warn"), v.literal("error")), // Log level
  message: v.string(), // Log message
  // Context data
  keyword: v.optional(v.string()), // Related keyword if applicable
  domain: v.optional(v.string()), // Related domain if applicable
  data: v.optional(v.string()), // JSON string payload (API responses, errors, etc.)
  // Cost tracking
  cost: v.optional(v.number()), // API cost for this operation
  // Timestamps
  createdAt: v.number(),
};

// Realtime Reddit Monitors — Live Reddit monitoring for specific keywords/subreddits
export const realtimeRedditMonitorsTableFields = {
  userId: v.id("users"), // Monitor owner
  projectId: v.id("redditAutomationProjects"), // Associated project
  name: v.string(), // Monitor name (user-defined)
  description: v.optional(v.string()), // Optional description
  keywords: v.array(v.string()), // Keywords to monitor
  subreddits: v.array(v.string()), // Subreddits to monitor (empty = all subreddits)
  excludeSubreddits: v.optional(v.array(v.string())), // Subreddits to exclude
  allowNsfw: v.optional(v.boolean()), // Whether to include NSFW content
  status: v.union(
    v.literal("active"),
    v.literal("paused"),
    v.literal("disabled")
  ), // Monitor status
  lastRunAt: v.optional(v.number()), // Last time monitor ran
  nextRunAt: v.optional(v.number()), // Next scheduled run
  totalPostsFound: v.optional(v.number()), // Total posts found by this monitor
  totalCreditsCharged: v.optional(v.number()), // Total credits charged
  errorMessage: v.optional(v.string()), // Error description if run failed
  createdAt: v.number(),
  updatedAt: v.optional(v.number()),
};

// Realtime Reddit Posts — Posts found by realtime monitors
export const realtimeRedditPostsTableFields = {
  userId: v.id("users"), // Post owner
  projectId: v.id("redditAutomationProjects"), // Associated project
  monitorId: v.id("realtimeRedditMonitors"), // Monitor that found this post
  // Reddit post data
  redditId: v.string(), // Reddit post ID
  url: v.string(), // Full Reddit URL
  title: v.string(), // Post title
  selftext: v.optional(v.string()), // Post body text
  subreddit: v.string(), // Subreddit name without r/ prefix
  subredditPrefixed: v.string(), // Subreddit with r/ prefix (e.g., "r/seo")
  author: v.string(), // Post author username
  // Post metrics
  score: v.number(), // Upvotes minus downvotes
  upvoteRatio: v.optional(v.number()), // Ratio of upvotes (0.0-1.0)
  numComments: v.number(), // Total comment count
  // Post status
  isLocked: v.optional(v.boolean()), // Whether post is locked
  isArchived: v.optional(v.boolean()), // Whether post is archived
  over18: v.optional(v.boolean()), // NSFW status
  // Keywords that matched
  matchedKeywords: v.array(v.string()), // Keywords that triggered this match
  // AI features (reuse same pattern as SERP threads)
  aiReply: v.optional(v.string()), // Generated AI reply content
  aiReplyGeneratedAt: v.optional(v.number()), // When AI reply was generated
  isReplied: v.optional(v.boolean()), // Whether user has marked as replied
  repliedAt: v.optional(v.number()), // When user marked as replied
  isArchivedByUser: v.optional(v.boolean()), // Whether user has archived this post
  archivedByUserAt: v.optional(v.number()), // When user archived this post
  // Comment submission tracking (unified for both manual and autopilot)
  orderId: v.optional(v.string()), // BuyUpvotes or CrowdReply order/task ID for tracking
  commentService: v.optional(v.union(v.literal("buyupvotes"), v.literal("crowdreply"))), // Which service was used to post the comment
  commentStatus: v.optional(v.union(v.literal("pending"), v.literal("published"), v.literal("removed"), v.literal("failed"), v.literal("cancelled"))), // Unified comment status
  // Status Mapping: CrowdReply → Our System
  //   pending: assigned, assignment-pending, submitted, awaiting-approval, views-screenshot-pending
  //   published: published
  //   removed: user-deleted, automoderation-removed, mod-removed, main-comment-removed-deleted
  //   failed: thread-archived-locked (technical failure)
  //   cancelled: cancelled
  // Status Mapping: BuyUpvotes → Our System
  //   pending: In progress
  //   published: Completed
  autopilotStatus: v.optional(v.string()), // Legacy field for backward compatibility with old data
  commentSubmittedAt: v.optional(v.number()), // When comment was submitted to service
  commentPublishedAt: v.optional(v.number()), // When comment was published on Reddit
  lastStatusCheck: v.optional(v.number()), // Last time we checked status via API
  crowdReplyTaskData: v.optional(v.any()), // Full CrowdReply API response for published comments (includes rank, score, etc.)
  // Retry metadata for autopilot error retries
  autopilotRetryAttempt: v.optional(v.number()),
  autopilotNextRetryAt: v.optional(v.number()),
  // Retry metadata for comment removal retries (separate from failure retries)
  removalRetryAttempt: v.optional(v.number()), // Number of times we've retried after removal (max 3)
  removalRetryNextAt: v.optional(v.number()), // Next retry timestamp for removed comments
  // Reddit comment monitoring (independent tracking via Reddit API)
  submittedCommentText: v.optional(v.string()), // Exact text sent to BuyUpvotes/CrowdReply (for text matching)
  redditCommentId: v.optional(v.string()), // Reddit ID of our posted comment (e.g., "abc123")
  currentRank: v.optional(v.number()), // Current rank position in thread (1 = top comment)
  currentScore: v.optional(v.number()), // Current upvote score from Reddit
  topCommentScore: v.optional(v.number()), // Top comment's score (for competitive analysis)
  rankHistory: v.optional(v.array(v.object({
    rank: v.number(), // Rank position at this timestamp
    score: v.number(), // Upvote score at this timestamp
    topCommentScore: v.optional(v.number()), // Top comment's score at this timestamp
    timestamp: v.number(), // When this was recorded
  }))), // Historical rank tracking
  removalHistory: v.optional(v.array(v.object({
    removedAt: v.number(), // When comment was detected as removed
    commentText: v.string(), // Text of removed comment
    orderId: v.optional(v.string()), // Order ID of removed comment
    commentService: v.optional(v.string()), // Service used (buyupvotes/crowdreply)
  }))), // Track previous removal attempts for analytics
  // Timestamps
  redditCreatedUtc: v.number(), // Reddit post creation timestamp
  discoveredAt: v.number(), // When we discovered this post
  creditsCharged: v.number(), // Credits charged for this post (default: 10)
  updatedAt: v.optional(v.number()), // Last update timestamp
  // Lightweight cached comments for AI context
  sampleComments: v.optional(
    v.array(
      v.object({
        author: v.string(),
        body: v.string(),
        score: v.number(),
      }),
    ),
  ),
};

// Historical Reddit Scans — User-initiated historical Reddit search scans
export const historicalRedditScansTableFields = {
  userId: v.id("users"), // Scan owner
  projectId: v.id("redditAutomationProjects"), // Associated project
  name: v.string(), // Scan name (e.g., "January 2025 Historical Scan")
  keywords: v.array(v.string()), // Keywords used for this scan
  searchSort: v.union(
    v.literal("top"),
    v.literal("relevance"),
    v.literal("comments")
  ), // Reddit sort parameter (default: "top")
  searchWindow: v.union(
    v.literal("all"),
    v.literal("year"),
    v.literal("month"),
    v.literal("week")
  ), // Time window (default: "all")
  status: commonFields.status, // Scan processing state
  progress: v.optional(v.number()), // Processing completion percentage (0-100)
  progressMessage: v.optional(v.string()), // Current processing step description
  totalPostsFound: v.optional(v.number()), // Count of discovered Reddit posts
  totalCreditsCharged: v.optional(v.number()), // Total credits charged for this scan
  estimatedMonthlyTraffic: v.optional(v.number()), // Combined estimated monthly traffic
  createdAt: v.number(),
  completedAt: v.optional(v.number()),
  errorMessage: v.optional(v.string()),
};

// Historical Reddit Posts — Posts found by historical scans
export const historicalRedditPostsTableFields = {
  userId: v.id("users"), // Post owner
  projectId: v.id("redditAutomationProjects"), // Associated project
  scanId: v.id("historicalRedditScans"), // Parent scan that found this post
  // Reddit post data (identical structure to realtimeRedditPosts)
  redditId: v.string(), // Reddit post ID
  url: v.string(), // Full Reddit URL
  title: v.string(), // Post title
  selftext: v.optional(v.string()), // Post body text
  subreddit: v.string(), // Subreddit name without r/ prefix
  subredditPrefixed: v.string(), // Subreddit with r/ prefix (e.g., "r/seo")
  author: v.string(), // Post author username
  // Post metrics
  score: v.number(), // Upvotes minus downvotes
  upvoteRatio: v.optional(v.number()), // Ratio of upvotes (0.0-1.0)
  numComments: v.number(), // Total comment count
  // Post status
  isLocked: v.optional(v.boolean()), // Whether post is locked
  isArchived: v.optional(v.boolean()), // Whether post is archived
  over18: v.optional(v.boolean()), // NSFW status
  // Discovery context (unique to historical)
  sourceKeyword: v.string(), // Which keyword discovered this post
  matchedKeywords: v.array(v.string()), // All matching keywords
  searchSort: v.string(), // Sort used for discovery (e.g., "top")
  searchWindow: v.string(), // Time window used (e.g., "all")
  // Traffic data
  estimatedTraffic: v.optional(v.number()), // Estimated monthly traffic from DataForSEO
  // AI features (reuse same pattern as other thread types)
  aiReply: v.optional(v.string()), // Generated AI reply content
  aiReplyGeneratedAt: v.optional(v.number()), // When AI reply was generated
  isReplied: v.optional(v.boolean()), // Whether user has marked as replied
  repliedAt: v.optional(v.number()), // When user marked as replied
  isArchivedByUser: v.optional(v.boolean()), // Whether user has archived this post
  archivedByUserAt: v.optional(v.number()), // When user archived this post
  // Comment submission tracking (unified for both manual and autopilot)
  orderId: v.optional(v.string()), // BuyUpvotes or CrowdReply order/task ID for tracking
  commentService: v.optional(v.union(v.literal("buyupvotes"), v.literal("crowdreply"))), // Which service was used to post the comment
  commentStatus: v.optional(v.union(v.literal("pending"), v.literal("published"), v.literal("removed"), v.literal("failed"), v.literal("cancelled"))), // Unified comment status
  autopilotStatus: v.optional(v.string()), // Legacy field for backward compatibility
  commentSubmittedAt: v.optional(v.number()), // When comment was submitted to service
  commentPublishedAt: v.optional(v.number()), // When comment was published on Reddit
  lastStatusCheck: v.optional(v.number()), // Last time we checked status via API
  crowdReplyTaskData: v.optional(v.any()), // Full CrowdReply API response for published comments
  // Retry metadata for autopilot error retries
  autopilotRetryAttempt: v.optional(v.number()),
  autopilotNextRetryAt: v.optional(v.number()),
  // Retry metadata for comment removal retries
  removalRetryAttempt: v.optional(v.number()), // Number of times we've retried after removal (max 3)
  removalRetryNextAt: v.optional(v.number()), // Next retry timestamp for removed comments
  // Reddit comment monitoring (independent tracking via Reddit API)
  submittedCommentText: v.optional(v.string()), // Exact text sent to BuyUpvotes/CrowdReply (for text matching)
  redditCommentId: v.optional(v.string()), // Reddit ID of our posted comment (e.g., "abc123")
  currentRank: v.optional(v.number()), // Current rank position in thread (1 = top comment)
  currentScore: v.optional(v.number()), // Current upvote score from Reddit
  topCommentScore: v.optional(v.number()), // Top comment's score (for competitive analysis)
  rankHistory: v.optional(v.array(v.object({
    rank: v.number(), // Rank position at this timestamp
    score: v.number(), // Upvote score at this timestamp
    topCommentScore: v.optional(v.number()), // Top comment's score at this timestamp
    timestamp: v.number(), // When this was recorded
  }))), // Historical rank tracking
  removalHistory: v.optional(v.array(v.object({
    removedAt: v.number(), // When comment was detected as removed
    commentText: v.string(), // Text of removed comment
    orderId: v.optional(v.string()), // Order ID of removed comment
    commentService: v.optional(v.string()), // Service used (buyupvotes/crowdreply)
  }))), // Track previous removal attempts for analytics
  // Timestamps
  redditCreatedUtc: v.number(), // Reddit post creation timestamp
  discoveredAt: v.number(), // When we discovered this post
  creditsCharged: v.number(), // Credits charged for this post (default: 10)
  updatedAt: v.optional(v.number()), // Last update timestamp
  // Lightweight cached comments for AI context
  sampleComments: v.optional(
    v.array(
      v.object({
        author: v.string(),
        body: v.string(),
        score: v.number(),
      }),
    ),
  ),
};

// Autopilot Logs — Processing logs for autopilot operations
export const autopilotLogsTableFields = {
  userId: v.id("users"), // Log owner
  projectId: v.optional(v.id("redditAutomationProjects")), // Related project (if applicable)
  threadId: v.optional(v.id("redditThreads")), // Related SERP thread (if applicable)
  realtimePostId: v.optional(v.id("realtimeRedditPosts")), // Related realtime post (if applicable)
  historicalPostId: v.optional(v.id("historicalRedditPosts")), // Related historical post (if applicable)
  // Log metadata
  step: v.string(), // Processing step (e.g., 'ai_generation', 'comment_submission', 'status_check', 'credit_charge')
  level: v.union(v.literal("info"), v.literal("warn"), v.literal("error")), // Log level
  message: v.string(), // Log message
  // Autopilot context
  orderId: v.optional(v.string()), // BuyUpvotes order ID if applicable
  commentStatus: v.optional(v.union(v.literal("none"), v.literal("pending"), v.literal("published"), v.literal("failed"), v.literal("cancelled"))), // Comment status being processed
  autopilotStatus: v.optional(v.string()), // Legacy field for backward compatibility with old logs
  emulationMode: v.optional(v.boolean()), // Whether operation was in emulation mode
  // Context data
  data: v.optional(v.string()), // JSON string payload (API responses, errors, etc.)
  // Cost tracking
  cost: v.optional(v.number()), // API cost for this operation
  creditsCharged: v.optional(v.number()), // Credits charged for this operation
  // Timestamps
  createdAt: v.number(),
};

// DIY Reddit Threads — Manually added Reddit threads for individual tracking
export const diyRedditThreadsTableFields = {
  userId: v.id("users"), // Thread owner
  projectId: v.id("redditAutomationProjects"), // Parent project
  // User input
  url: v.string(), // Reddit URL provided by user
  crowdReplyPostTaskId: v.optional(v.id("crowdReplyPostTasks")), // Linked CrowdReply premium post task
  notes: v.optional(v.string()), // Optional user notes about this thread
  // Reddit thread metadata (hydrated from Reddit API)
  redditId: v.optional(v.string()), // Reddit thread ID (e.g., "1e3psy4")
  title: v.optional(v.string()), // Thread title
  selftext: v.optional(v.string()), // Thread body text
  subreddit: v.optional(v.string()), // Subreddit name without r/ prefix
  subredditPrefixed: v.optional(v.string()), // Subreddit with r/ prefix (e.g., "r/localseo")
  subredditType: v.optional(v.string()), // Subreddit visibility type (public, private, etc.)
  author: v.optional(v.string()), // Thread author username
  // Thread metrics (hydrated from Reddit API)
  score: v.optional(v.number()), // Upvotes minus downvotes
  upvoteRatio: v.optional(v.number()), // Ratio of upvotes (0.0-1.0)
  numComments: v.optional(v.number()), // Total comment count
  // Thread status (hydrated from Reddit API)
  isLocked: v.optional(v.boolean()), // Whether thread is locked
  isArchived: v.optional(v.boolean()), // Whether thread is archived
  isRemoved: v.optional(v.boolean()), // Whether thread was removed by mods/admins
  isQuarantined: v.optional(v.boolean()), // Whether subreddit is quarantined
  over18: v.optional(v.boolean()), // NSFW status
  // Timestamps (hydrated from Reddit API)
  redditCreatedUtc: v.optional(v.number()), // Reddit thread creation timestamp
  // Processing metadata
  isHydrated: v.optional(v.boolean()), // Whether Reddit data has been fetched
  hydratedAt: v.optional(v.number()), // When Reddit data was fetched
  hydrationError: v.optional(v.string()), // Error message if hydration failed
  // AI Reply tracking (same pattern as other thread types)
  aiReply: v.optional(v.string()), // Generated AI reply content
  aiReplyGeneratedAt: v.optional(v.number()), // When AI reply was generated
  isReplied: v.optional(v.boolean()), // Whether user has marked as replied
  repliedAt: v.optional(v.number()), // When user marked as replied
  isArchivedByUser: v.optional(v.boolean()), // Whether user has archived this thread
  archivedByUserAt: v.optional(v.number()), // When user archived this thread
  // Comment submission tracking (unified for both manual and autopilot)
  orderId: v.optional(v.string()), // BuyUpvotes or CrowdReply order/task ID for tracking
  commentService: v.optional(v.union(v.literal("buyupvotes"), v.literal("crowdreply"))), // Which service was used to post the comment
  commentStatus: v.optional(v.union(v.literal("pending"), v.literal("published"), v.literal("removed"), v.literal("failed"), v.literal("cancelled"))), // Unified comment status
  // Status Mapping: CrowdReply → Our System
  //   pending: assigned, assignment-pending, submitted, awaiting-approval, views-screenshot-pending
  //   published: published
  //   removed: user-deleted, automoderation-removed, mod-removed, main-comment-removed-deleted
  //   failed: thread-archived-locked (technical failure)
  //   cancelled: cancelled
  // Status Mapping: BuyUpvotes → Our System
  //   pending: In progress
  //   published: Completed
  autopilotStatus: v.optional(v.string()), // Legacy field for backward compatibility with old data
  commentSubmittedAt: v.optional(v.number()), // When comment was submitted to service
  commentPublishedAt: v.optional(v.number()), // When comment was published on Reddit
  lastStatusCheck: v.optional(v.number()), // Last time we checked status via API
  crowdReplyTaskData: v.optional(v.any()), // Full CrowdReply API response for published comments (includes rank, score, etc.)
  // Reddit comment monitoring (independent tracking via Reddit API)
  submittedCommentText: v.optional(v.string()), // Exact text sent to BuyUpvotes/CrowdReply (for text matching)
  redditCommentId: v.optional(v.string()), // Reddit ID of our posted comment (e.g., "abc123")
  currentRank: v.optional(v.number()), // Current rank position in thread (1 = top comment)
  currentScore: v.optional(v.number()), // Current upvote score from Reddit
  topCommentScore: v.optional(v.number()), // Top comment's score (for competitive analysis)
  rankHistory: v.optional(v.array(v.object({
    rank: v.number(), // Rank position at this timestamp
    score: v.number(), // Upvote score at this timestamp
    topCommentScore: v.optional(v.number()), // Top comment's score at this timestamp
    timestamp: v.number(), // When this was recorded
  }))), // Historical rank tracking
  removalHistory: v.optional(v.array(v.object({
    removedAt: v.number(), // When comment was detected as removed
    commentText: v.string(), // Text of removed comment
    orderId: v.optional(v.string()), // Order ID of removed comment
    commentService: v.optional(v.string()), // Service used (buyupvotes/crowdreply)
  }))), // Track previous removal attempts for analytics
  // Timestamps
  createdAt: v.number(), // When user added this thread
  updatedAt: v.optional(v.number()), // Last time we updated this record
  // Lightweight cached comments for AI context
  sampleComments: v.optional(
    v.array(
      v.object({
        author: v.string(),
        body: v.string(),
        score: v.number(),
      }),
    ),
  ),
};

// CrowdReply Post Tasks — Tracks premium Reddit post submissions via CrowdReply
export const crowdReplyPostTasksTableFields = {
  userId: v.id("users"), // Task owner
  projectId: v.id("redditAutomationProjects"), // Parent project for attribution
  projectName: v.optional(v.string()), // Cached project name for quick rendering
  subredditName: v.optional(v.string()), // Normalized subreddit name
  subredditUrl: v.string(), // Target subreddit URL (e.g., https://www.reddit.com/r/localseo/)
  postTitle: v.string(), // Post title provided by the user
  content: v.string(), // Body content submitted for the post
  flair: v.optional(v.string()), // Optional flair text
  scheduleAt: v.optional(v.string()), // Optional ISO timestamp for scheduled publishing
  orderId: v.optional(v.string()), // CrowdReply task identifier
  status: v.optional(
    v.union(
      v.literal("pending"),
      v.literal("published"),
      v.literal("removed"),
      v.literal("failed"),
      v.literal("cancelled"),
      v.literal("views_pending"),
    ),
  ), // Normalized status mapping
  creditsCharged: v.optional(v.number()), // Credits deducted for this post
  publishedUrl: v.optional(v.string()), // Link to published Reddit post
  publishedAt: v.optional(v.number()), // When the Reddit post went live
  crowdReplyTaskData: v.optional(v.any()), // Raw CrowdReply payload for auditing
  upvoteConfig: v.optional(v.object({
    quantity: v.number(),
    upvotesPerInterval: v.number(),
    intervalUnit: v.union(v.literal("minute"), v.literal("day"), v.literal("6_minutes"), v.literal("2_minutes")),
    triggerAt: v.optional(v.string()),
  })), // Upvote order configuration for BuyUpvotes
  upvoteOrderId: v.optional(v.id("upvoteOrders")), // Reference to BuyUpvotes order
  lastStatusCheck: v.optional(v.number()), // Last time we checked status via API
  statusRaw: v.optional(v.string()), // Raw status returned by CrowdReply
  // Reddit data tracking (live data from Reddit API)
  redditId: v.optional(v.string()), // Reddit post ID extracted from published URL (e.g., "1e3psy4")
  redditAuthor: v.optional(v.string()), // CrowdReply account username that posted
  currentScore: v.optional(v.number()), // Current Reddit post score (upvotes - downvotes)
  currentCommentCount: v.optional(v.number()), // Current number of comments on post
  lastRedditDataFetch: v.optional(v.number()), // Last time we fetched live data from Reddit
  // Timestamps
  createdAt: v.number(), // Created timestamp
  updatedAt: v.optional(v.number()), // Last update timestamp
};

// Comment Replies — Tracks submitted replies to specific comments via CrowdReply
export const commentRepliesTableFields = {
  userId: v.id("users"), // Reply owner
  projectId: v.id("redditAutomationProjects"), // Parent project
  // UNIFIED: Support all 4 data sources
  threadId: v.optional(v.id("redditThreads")), // SERP thread (if dataType=serp)
  realtimePostId: v.optional(v.id("realtimeRedditPosts")), // Realtime post (if dataType=realtime)
  diyThreadId: v.optional(v.id("diyRedditThreads")), // DIY thread (if dataType=diy)
  historicalPostId: v.optional(v.id("historicalRedditPosts")), // Historical post (if dataType=historical)
  dataType: v.union(v.literal("serp"), v.literal("realtime"), v.literal("diy"), v.literal("historical")), // Source type
  // Parent comment reference
  parentCommentId: v.id("redditComments"), // Comment being replied to
  parentCommentRedditId: v.string(), // Reddit ID of parent comment (e.g., "n97qqmc")
  parentCommentUrl: v.string(), // Full Reddit URL to parent comment
  // Reply content
  replyContent: v.string(), // Reply text submitted to CrowdReply
  wasAiGenerated: v.optional(v.boolean()), // Whether reply was AI-generated
  aiGeneratedAt: v.optional(v.number()), // When AI generated the reply
  // Comment submission tracking (unified for both BuyUpvotes and CrowdReply)
  orderId: v.optional(v.string()), // BuyUpvotes order number or CrowdReply task ID
  commentService: v.optional(v.union(v.literal("crowdreply"), v.literal("buyupvotes"))), // Which service was used to post the reply
  commentStatus: v.optional(v.union(v.literal("pending"), v.literal("published"), v.literal("removed"), v.literal("failed"), v.literal("cancelled"))), // Reply status
  // Status Mapping: CrowdReply → Our System
  //   pending: assigned, assignment-pending, submitted, awaiting-approval, views-screenshot-pending
  //   published: published
  //   removed: user-deleted, automoderation-removed, mod-removed, main-comment-removed-deleted
  //   failed: thread-archived-locked (technical failure)
  //   cancelled: cancelled
  // Status Mapping: BuyUpvotes → Our System
  //   pending: In progress
  //   published: Completed
  commentSubmittedAt: v.optional(v.number()), // When reply was submitted to service
  commentPublishedAt: v.optional(v.number()), // When reply was published on Reddit
  lastStatusCheck: v.optional(v.number()), // Last time we checked status via API
  // Published reply data
  publishedUrl: v.optional(v.string()), // URL to published reply on Reddit
  rank: v.optional(v.number()), // Reply position in comment tree (deprecated - use currentRank)
  upvotes: v.optional(v.number()), // Upvotes on published reply (deprecated - use currentScore)
  crowdReplyTaskData: v.optional(v.any()), // Full CrowdReply API response for published replies
  // Reddit comment monitoring (independent tracking via Reddit API)
  submittedCommentText: v.optional(v.string()), // Exact text sent to BuyUpvotes/CrowdReply (for text matching)
  redditCommentId: v.optional(v.string()), // Reddit ID of our posted reply (e.g., "def456")
  currentRank: v.optional(v.number()), // Current rank position relative to sibling replies
  currentScore: v.optional(v.number()), // Current upvote score from Reddit
  rankHistory: v.optional(v.array(v.object({
    rank: v.number(), // Rank position at this timestamp
    score: v.number(), // Upvote score at this timestamp
    timestamp: v.number(), // When this was recorded
  }))), // Historical rank tracking
  removalHistory: v.optional(v.array(v.object({
    removedAt: v.number(), // When reply was detected as removed
    commentText: v.string(), // Text of removed reply
    orderId: v.optional(v.string()), // Order ID of removed reply
    commentService: v.optional(v.string()), // Service used (buyupvotes/crowdreply)
  }))), // Track previous removal attempts for analytics
  // Timestamps
  createdAt: v.number(), // When user created this reply
  updatedAt: v.optional(v.number()), // Last update timestamp
};

// Upvote Orders — Tracks BuyUpvotes upvote orders for published comments/replies/posts
export const upvoteOrdersTableFields = {
  userId: v.id("users"), // Order owner
  projectId: v.id("redditAutomationProjects"), // Parent project
  // Target reference (what we're boosting upvotes for)
  targetType: v.union(
    v.literal("thread_comment"), // Thread-level comment (user's published comment on a thread)
    v.literal("comment_reply"), // Comment reply (user's published reply to another comment)
    v.literal("diy_post") // DIY post (CrowdReply published post)
  ), // Type of content being boosted
  // UNIFIED: Support all 4 data sources + DIY posts
  threadId: v.optional(v.id("redditThreads")), // SERP thread (if applicable)
  realtimePostId: v.optional(v.id("realtimeRedditPosts")), // Realtime post (if applicable)
  diyThreadId: v.optional(v.id("diyRedditThreads")), // DIY thread (if applicable)
  historicalPostId: v.optional(v.id("historicalRedditPosts")), // Historical post (if applicable)
  commentReplyId: v.optional(v.id("commentReplies")), // Comment reply being boosted (if targetType=comment_reply)
  crowdReplyPostTaskId: v.optional(v.id("crowdReplyPostTasks")), // DIY post being boosted (if targetType=diy_post)
  dataType: v.union(v.literal("serp"), v.literal("realtime"), v.literal("diy"), v.literal("historical"), v.literal("diy_posts")), // Source type
  // Reddit target info
  redditCommentUrl: v.string(), // Full Reddit URL to the comment/reply/post being boosted
  redditCommentId: v.string(), // Reddit ID of the comment/reply/post (e.g., "n97qqmc" for comments, "1e3psy4" for posts)
  // Order configuration
  orderId: v.string(), // BuyUpvotes order number from API response
  quantity: v.number(), // Number of upvotes ordered (1-500)
  speed: v.number(), // Delivery speed (12, 30, 60, 120, 180, 240, 300 votes/hour)
  creditsCharged: v.number(), // Credits charged for this order (quantity * CREDITS_PER_UPVOTE)
  // Order status tracking
  status: v.union(
    v.literal("pending"), // Order submitted but not completed
    v.literal("completed"), // All upvotes delivered
    v.literal("cancelled"), // Order cancelled by user
    v.literal("failed") // Order failed
  ), // Order status
  votesDelivered: v.optional(v.number()), // Number of upvotes delivered so far (from status API)
  lastStatusCheck: v.optional(v.number()), // Last time we polled BuyUpvotes API
  buyUpvotesResponse: v.optional(v.any()), // Latest BuyUpvotes API response data
  // Timestamps
  createdAt: v.number(), // When order was created
  completedAt: v.optional(v.number()), // When order was completed/cancelled
  updatedAt: v.optional(v.number()), // Last update timestamp
};

// Global Top Sources Cache — Pre-computed global citation data for dashboard performance
export const globalTopSourcesCacheTableFields = {
  engine: v.union(
    v.literal("chatgpt"),
    v.literal("claude"),
    v.literal("gemini"),
    v.literal("perplexity"),
    v.literal("google_ai_overview"),
    v.literal("google_organic"),
  ), // AI engine
  sources: v.array(
    v.object({
      domain: v.string(), // Root domain
      count: v.number(), // Citation count
      lastSeen: v.number(), // Most recent citation timestamp
      sampleTitle: v.string(), // Sample citation title
    }),
  ), // Top 50 sources for this engine
  computedAt: v.number(), // When this cache was computed
  updatedAt: v.number(), // Last update timestamp
};

// Onboarding Agent Logs — Tracks all user interactions with the onboarding agent for debugging
export const onboardingAgentLogsTableFields = {
  userId: v.id("users"), // User who performed the action
  eventType: v.union(
    v.literal("agent_opened"), // Agent was opened
    v.literal("agent_closed"), // Agent was closed
    v.literal("agent_minimized"), // Agent was minimized
    v.literal("agent_maximized"), // Agent was maximized (from minimized)
    v.literal("agent_compacted"), // Agent was compacted to corner
    v.literal("agent_expanded"), // Agent was expanded from compact
    v.literal("message_sent"), // User sent a message
    v.literal("message_received"), // Agent sent a response
    v.literal("tool_executed"), // Agent executed a tool (navigation, etc.)
    v.literal("error_occurred"), // An error occurred
    v.literal("new_chat_started"), // User started a new chat
    v.literal("upgrade_link_clicked"), // User clicked an upgrade link
  ), // Type of event
  // Event context
  userMessage: v.optional(v.string()), // User's message (for message_sent)
  agentResponse: v.optional(v.string()), // Agent's response (for message_received)
  toolName: v.optional(v.string()), // Tool name (for tool_executed)
  toolArgs: v.optional(v.any()), // Tool arguments (for tool_executed)
  errorMessage: v.optional(v.string()), // Error details (for error_occurred)
  errorStack: v.optional(v.string()), // Error stack trace (for error_occurred)
  // User context
  userTier: v.optional(v.string()), // User's subscription tier at time of event
  creditsAvailable: v.optional(v.number()), // Credits available at time of event
  // Session context
  messagesCount: v.optional(v.number()), // Number of messages in current conversation
  sessionDuration: v.optional(v.number()), // Time since agent was opened (ms)
  // Metadata
  userAgent: v.optional(v.string()), // Browser user agent
  timestamp: v.number(), // When event occurred
};

// Credit Ledger — Comprehensive credit transaction tracking for user transparency and debugging
export const creditLedgerTableFields = {
  userId: v.id("users"), // User who performed the transaction
  // Transaction details
  amount: v.number(), // Credits amount (negative for charges, positive for additions/refunds)
  transactionType: v.union(
    v.literal("charge"), // Credit deduction for a service
    v.literal("refund"), // Credit refund for failed/cancelled operations
    v.literal("purchase"), // Credit purchase/top-up
    v.literal("subscription_renewal"), // Credits added via subscription renewal
    v.literal("subscription_yearly_drip"), // Monthly credit drip for annual subscriptions
    v.literal("bonus"), // Bonus credits (promotions, etc.)
    v.literal("adjustment"), // Manual adjustment by admin
  ), // Type of transaction
  // Operation context
  operation: v.string(), // High-level operation (e.g., "ai_rank_tracker_scan", "keyword_research", "reddit_comment", "upvote_order")
  operationDetails: v.optional(v.string()), // Sub-operation details (e.g., "chatgpt_scan", "buyupvotes_comment", "crowdreply_post")
  description: v.string(), // User-friendly description (e.g., "AI Rank Tracker scan: 5 keywords × 6 engines")
  // Resource linkage (for detailed tracking)
  resourceId: v.optional(v.string()), // ID of related resource (flexible string to support various ID types)
  resourceType: v.optional(v.string()), // Type of resource (e.g., "projectScanRun", "upvoteOrder", "redditThread", "realtimeRedditPost")
  // Additional context
  metadata: v.optional(v.string()), // JSON string with additional context (keywords, URLs, etc.)
  // Balance tracking
  balanceAfter: v.number(), // User's credit balance after this transaction (for reconciliation)
  // Timestamps
  createdAt: v.number(), // When transaction occurred
};

// Stripe Events — Webhook event tracking for idempotency and debugging
export const stripeEventsTableFields = {
  eventId: v.string(), // Stripe event ID (unique identifier from Stripe)
  type: v.string(), // Event type (e.g., "checkout.session.completed", "customer.subscription.created")
  status: v.union(
    v.literal("pending"), // Event received but not yet processed
    v.literal("processed"), // Event successfully processed
    v.literal("failed"), // Event processing failed
  ), // Processing status
  receivedAt: v.number(), // When webhook was received
  processedAt: v.optional(v.number()), // When processing completed
  error: v.optional(v.string()), // Error message if processing failed
  raw: v.optional(v.string()), // Full Stripe event data as JSON string for debugging
};

export default defineSchema({
  users: defineTable(usersTableFields)
    .index("by_email", ["email"])
    .index("by_django_user_id", ["djangoUserId"]),
  projects: defineTable(projectsTableFields).index("by_user", ["userId"]),
  projectScans: defineTable(projectScanTableFields)
    .index("by_user", ["userId"])
    .index("by_project", ["projectId"]),
  projectScanRuns: defineTable(projectScanRunsTableFields)
    .index("by_user", ["userId"])
    .index("by_project", ["projectId"])
    .index("by_project_scan", ["projectScanId"])
    .index("by_run_number", ["projectScanId", "runNumber"]),
  keywordEngineScans: defineTable(keywordEngineScansTableFields)
    .index("by_user", ["userId"])
    .index("by_project", ["projectId"])
    .index("by_scan_run", ["projectScanRunId"])
    .index("by_keyword", ["keyword"])
    .index("by_keyword_engine", ["keyword", "engine"])
    .index("by_project_keyword", ["projectId", "keyword"]),
  engineRequestTracker: defineTable(engineRequestTrackerTableFields)
    .index("by_engine", ["engine"])
    .index("by_engine_status", ["engine", "status"])
    .index("by_scan_run", ["scanRunId"]),
  keywordResearchSessions: defineTable(keywordResearchSessionsTableFields)
    .index("by_user", ["userId"])
    .index("by_user_created", ["userId", "createdAt"]),
  keywordResearchResults: defineTable(keywordResearchResultsTableFields)
    .index("by_user", ["userId"])
    .index("by_session", ["sessionId"])
    .index("by_session_keyword", ["sessionId", "keyword"]),
  // Sentiment Analysis
  brandSentimentReports: defineTable(brandSentimentReportsTableFields)
    .index("by_user_created", ["userId", "createdAt"]),
  aiBrandSentiments: defineTable(aiBrandSentimentsTableFields)
    .index("by_report_engine", ["reportId", "engine"]),
  aiBrandReviews: defineTable(aiBrandReviewsTableFields)
    .index("by_report_engine", ["reportId", "engine"]),
  brandSentimentLogs: defineTable(brandSentimentLogsTableFields)
    .index("by_report_created", ["reportId", "createdAt"]),
  // Reddit Automations
  redditAutomationProjects: defineTable(redditAutomationProjectsTableFields)
    .index("by_user", ["userId"])
    .index("by_user_created", ["userId", "createdAt"])
    .index("by_status", ["status"]),
  redditThreads: defineTable(redditThreadsTableFields)
    .index("by_user", ["userId"])
    .index("by_project", ["projectId"])
    .index("by_project_keyword", ["projectId", "keyword"])
    .index("by_keyword", ["keyword"])
    .index("by_subreddit", ["subreddit"])
    .index("by_reddit_id", ["redditId"])
    .index("by_created", ["createdAt"])
    // Optimized indexes for Reddit automation filtering and sorting
    .index("by_project_serp_position", ["projectId", "serpPosition"]) // For "Highest Traffic" sorting
    .index("by_project_score", ["projectId", "score"]) // For "Most Upvotes" sorting
    .index("by_project_comments", ["projectId", "numComments"]) // For "Most Comments" sorting
    .index("by_project_created_utc", ["projectId", "createdUtc"]) // For "Most Recent" sorting based on Reddit post date
    .index("by_project_ai_status", ["projectId", "aiReply", "isReplied"]) // For status-based filtering (Draft Ready, Replied, Action Required)
    .index("by_user_project_created", ["userId", "projectId", "createdUtc"]) // Compound index for user + project + date sorting
    .index("by_user_ai_replies", ["userId", "aiReply"]) // For finding user's AI replies
    .index("by_user_replied", ["userId", "isReplied"]) // For finding user's replied threads
    .index("by_project_archived", ["projectId", "isArchivedByUser"]) // For filtering archived/unarchived threads
    .index("by_comment_status", ["commentStatus"]) // For comment status polling queries
    .index("by_project_comment_status", ["projectId", "commentStatus"]) // For project-specific comment status queries
    .index("by_service_status", ["commentService", "commentStatus"]), // For service-specific status queries
  redditComments: defineTable(redditCommentsTableFields)
    .index("by_user", ["userId"])
    .index("by_project", ["projectId"])
    .index("by_thread", ["threadId"]) // SERP threads
    .index("by_realtime_post", ["realtimePostId"]) // Realtime posts
    .index("by_diy_thread", ["diyThreadId"]) // DIY threads
    .index("by_historical_post", ["historicalPostId"]) // Historical posts
    .index("by_data_type", ["dataType"]) // Filter by source type
    .index("by_reddit_id", ["redditId"])
    .index("by_author", ["author"])
    .index("by_depth", ["depth"])
    .index("by_score", ["score"])
    // Optimized indexes for comment analysis (UNIFIED - support all 4 data sources)
    .index("by_thread_score", ["threadId", "score"]) // For finding top SERP comments by score
    .index("by_thread_created", ["threadId", "createdUtc"]) // For chronological SERP comment ordering
    .index("by_realtime_score", ["realtimePostId", "score"]) // For finding top realtime comments by score
    .index("by_realtime_created", ["realtimePostId", "createdUtc"]) // For chronological realtime comment ordering
    .index("by_diy_score", ["diyThreadId", "score"]) // For finding top DIY comments by score
    .index("by_diy_created", ["diyThreadId", "createdUtc"]) // For chronological DIY comment ordering
    .index("by_historical_score", ["historicalPostId", "score"]) // For finding top historical comments by score
    .index("by_historical_created", ["historicalPostId", "createdUtc"]) // For chronological historical comment ordering
    .index("by_project_created", ["projectId", "createdUtc"]) // For project-wide comment timeline
    .index("by_user_thread_depth", ["userId", "threadId", "depth"]), // For user's SERP comments in thread by depth
  redditAutomationLogs: defineTable(redditAutomationLogsTableFields)
    .index("by_project", ["projectId"])
    .index("by_project_created", ["projectId", "createdAt"])
    .index("by_step", ["step"])
    .index("by_level", ["level"])
    // Optimized indexes for log analysis and debugging
    .index("by_user_project_step", ["userId", "projectId", "step"]) // For user's project-specific logs by step
    .index("by_project_level_created", ["projectId", "level", "createdAt"]) // For error logs chronologically
    .index("by_user_level_created", ["userId", "level", "createdAt"]), // For user's error logs across projects
  // Realtime Reddit Monitoring
  realtimeRedditMonitors: defineTable(realtimeRedditMonitorsTableFields)
    .index("by_user", ["userId"])
    .index("by_project", ["projectId"])
    .index("by_user_project", ["userId", "projectId"])
    .index("by_status", ["status"])
    .index("by_next_run", ["nextRunAt"])
    .index("by_active_monitors", ["status", "nextRunAt"]), // For cron job queries
  realtimeRedditPosts: defineTable(realtimeRedditPostsTableFields)
    .index("by_user", ["userId"])
    .index("by_project", ["projectId"])
    .index("by_monitor", ["monitorId"])
    .index("by_user_project", ["userId", "projectId"])
    .index("by_user_project_discovered", ["userId", "projectId", "discoveredAt"]) // For sorted user queries
    .index("by_reddit_id", ["redditId"])
    .index("by_discovered_at", ["discoveredAt"])
    .index("by_monitor_discovered", ["monitorId", "discoveredAt"])
    .index("by_subreddit", ["subreddit"])
    .index("by_keywords", ["matchedKeywords"]) // For keyword-based queries
    .index("by_archive_status", ["isArchivedByUser", "discoveredAt"]) // For filtering archived posts
    .index("by_comment_status", ["commentStatus"]) // For comment status polling queries
    .index("by_project_comment_status", ["projectId", "commentStatus"]) // For project-specific comment status queries
    .index("by_service_status", ["commentService", "commentStatus"]), // For service-specific status queries
  // Autopilot Logs
  autopilotLogs: defineTable(autopilotLogsTableFields)
    .index("by_user", ["userId"])
    .index("by_project", ["projectId"])
    .index("by_thread", ["threadId"])
    .index("by_realtime_post", ["realtimePostId"])
    .index("by_historical_post", ["historicalPostId"])
    .index("by_order_id", ["orderId"])
    .index("by_step", ["step"])
    .index("by_level", ["level"])
    .index("by_created", ["createdAt"])
    .index("by_project_created", ["projectId", "createdAt"])
    .index("by_user_level_created", ["userId", "level", "createdAt"]),
  // Historical Reddit Scans
  historicalRedditScans: defineTable(historicalRedditScansTableFields)
    .index("by_user", ["userId"])
    .index("by_project", ["projectId"])
    .index("by_user_project", ["userId", "projectId"])
    .index("by_status", ["status"])
    .index("by_created", ["createdAt"])
    .index("by_user_created", ["userId", "createdAt"])
    .index("by_project_created", ["projectId", "createdAt"]),
  // Historical Reddit Posts
  historicalRedditPosts: defineTable(historicalRedditPostsTableFields)
    .index("by_user", ["userId"])
    .index("by_project", ["projectId"])
    .index("by_scan", ["scanId"])
    .index("by_user_project", ["userId", "projectId"])
    .index("by_user_project_discovered", ["userId", "projectId", "discoveredAt"]) // For sorted user queries
    .index("by_reddit_id", ["redditId"]) // For deduplication across all sources
    .index("by_discovered_at", ["discoveredAt"])
    .index("by_scan_discovered", ["scanId", "discoveredAt"])
    .index("by_subreddit", ["subreddit"])
    .index("by_keywords", ["matchedKeywords"]) // For keyword-based queries
    .index("by_archive_status", ["isArchivedByUser", "discoveredAt"]) // For filtering archived posts
    .index("by_comment_status", ["commentStatus"]) // For autopilot queries
    .index("by_project_comment_status", ["projectId", "commentStatus"]) // For project-specific autopilot queries
    .index("by_service_status", ["commentService", "commentStatus"]), // For service-specific status queries
  // DIY Reddit Threads
  diyRedditThreads: defineTable(diyRedditThreadsTableFields)
    .index("by_user", ["userId"])
    .index("by_project", ["projectId"])
    .index("by_user_project", ["userId", "projectId"])
    .index("by_url", ["url"])
    .index("by_post_task", ["crowdReplyPostTaskId"])
    .index("by_reddit_id", ["redditId"])
    .index("by_created", ["createdAt"])
    .index("by_project_created", ["projectId", "createdAt"])
    .index("by_hydration_status", ["isHydrated"])
    .index("by_ai_status", ["aiReply", "isReplied"])
    .index("by_archived", ["isArchivedByUser"])
    .index("by_comment_status", ["commentStatus"]) // For comment status polling queries
    .index("by_service_status", ["commentService", "commentStatus"]), // For service-specific status queries
  // CrowdReply Post Tasks
  crowdReplyPostTasks: defineTable(crowdReplyPostTasksTableFields)
    .index("by_user", ["userId"])
    .index("by_project", ["projectId"])
    .index("by_user_project", ["userId", "projectId"])
    .index("by_created", ["createdAt"])
    .index("by_status", ["status"])
    .index("by_status_project", ["status", "projectId"]),
  // Comment Replies
  commentReplies: defineTable(commentRepliesTableFields)
    .index("by_user", ["userId"])
    .index("by_project", ["projectId"])
    .index("by_thread", ["threadId"]) // SERP threads
    .index("by_realtime_post", ["realtimePostId"]) // Realtime posts
    .index("by_diy_thread", ["diyThreadId"]) // DIY threads
    .index("by_historical_post", ["historicalPostId"]) // Historical posts
    .index("by_data_type", ["dataType"])
    .index("by_parent_comment", ["parentCommentId"]) // For finding replies to specific comments
    .index("by_comment_status", ["commentStatus"]) // For status polling queries
    .index("by_service_status", ["commentService", "commentStatus"]) // For service-specific status queries
    .index("by_user_project", ["userId", "projectId"])
    .index("by_created", ["createdAt"])
    .index("by_user_created", ["userId", "createdAt"]), // For user's recent replies
  // Upvote Orders
  upvoteOrders: defineTable(upvoteOrdersTableFields)
    .index("by_user", ["userId"])
    .index("by_project", ["projectId"])
    .index("by_thread", ["threadId"]) // SERP threads
    .index("by_realtime_post", ["realtimePostId"]) // Realtime posts
    .index("by_diy_thread", ["diyThreadId"]) // DIY threads
    .index("by_historical_post", ["historicalPostId"]) // Historical posts
    .index("by_comment_reply", ["commentReplyId"]) // Comment replies
    .index("by_post_task", ["crowdReplyPostTaskId"]) // DIY posts (CrowdReply)
    .index("by_data_type", ["dataType"])
    .index("by_target_type", ["targetType"]) // Filter by what's being boosted
    .index("by_status", ["status"]) // For status polling queries
    .index("by_order_id", ["orderId"]) // For BuyUpvotes order lookup
    .index("by_user_project", ["userId", "projectId"])
    .index("by_created", ["createdAt"])
    .index("by_reddit_comment", ["redditCommentId"]), // For finding orders by Reddit comment ID
  // Global Top Sources Cache
  globalTopSourcesCache: defineTable(globalTopSourcesCacheTableFields)
    .index("by_engine", ["engine"]) // One record per engine for fast lookup
    .index("by_computed_at", ["computedAt"]), // For finding latest computation
  // Onboarding Agent Logs
  onboardingAgentLogs: defineTable(onboardingAgentLogsTableFields)
    .index("by_user", ["userId"])
    .index("by_event_type", ["eventType"])
    .index("by_user_timestamp", ["userId", "timestamp"])
    .index("by_timestamp", ["timestamp"]),
  // Credit Ledger
  creditLedger: defineTable(creditLedgerTableFields)
    .index("by_user", ["userId"])
    .index("by_user_created", ["userId", "createdAt"]) // For chronological user transaction history
    .index("by_operation", ["operation"]) // For filtering by operation type
    .index("by_transaction_type", ["transactionType"]) // For filtering by transaction type
    .index("by_resource", ["resourceType", "resourceId"]) // For finding transactions related to specific resources
    .index("by_user_operation", ["userId", "operation"]) // For user-specific operation queries
    .index("by_created", ["createdAt"]), // For global chronological queries
  // Stripe Events
  stripeEvents: defineTable(stripeEventsTableFields)
    .index("by_event_id", ["eventId"]) // For idempotency checks (unique Stripe event ID)
    .index("by_type", ["type"]) // For filtering by event type
    .index("by_status", ["status"]) // For finding pending/failed events
    .index("by_received_at", ["receivedAt"]) // For chronological event tracking
    .index("by_type_status", ["type", "status"]), // For finding specific event types by status
});

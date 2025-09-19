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
  createdAt: v.number(), // Account creation timestamp
  updatedAt: v.number(), // Last modification timestamp
};

// Project configuration - represents user's products/companies to track
export const projectsTableFields = {
  userId: v.id("users"), // Owner of this project
  name: v.string(), // Project/company name
  website: v.optional(v.string()), // Company website URL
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
  rankings: v.array(v.string()), // Ordered company names from this engine (up to 20)
  projectRank: v.optional(v.number()), // Project position in results (1-based, null if not mentioned)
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

// Reddit Automations engagement tables
const redditReplySchema = v.object({
  id: v.string(),
  author: v.optional(v.string()),
  body: v.string(),
  score: v.optional(v.number()),
  createdUtc: v.optional(v.number()),
});

const redditCommentSchema = v.object({
  id: v.string(),
  author: v.optional(v.string()),
  body: v.string(),
  score: v.optional(v.number()),
  createdUtc: v.optional(v.number()),
  replies: v.optional(v.array(redditReplySchema)),
});

export const redditAutomationsPlaybooksTableFields = {
  userId: v.id("users"),
  domain: v.string(),
  name: v.string(),
  status: v.union(v.literal("active"), v.literal("paused")),
  businessSummary: v.optional(v.string()),
  businessMetadata: v.optional(
    v.object({
      title: v.optional(v.string()),
      description: v.optional(v.string()),
      image: v.optional(v.string()),
      icon: v.optional(v.string()),
    }),
  ),
  additionalNotes: v.optional(v.string()),
  rankedKeywords: v.optional(
    v.array(
      v.object({
        keyword: v.string(),
        volume: v.optional(v.number()),
        position: v.optional(v.number()),
        landingUrl: v.optional(v.string()),
      }),
    ),
  ),
  adsKeywordSuggestions: v.optional(
    v.array(
      v.object({
        keyword: v.string(),
        volume: v.optional(v.number()),
        competition: v.optional(v.string()),
        cpc: v.optional(v.number()),
      }),
    ),
  ),
  recommendedKeywords: v.array(
    v.object({
      original: v.string(),
      rewritten: v.string(),
      volume: v.optional(v.number()),
    }),
  ),
  lastDiscoveryStartedAt: v.optional(v.number()),
  lastDiscoveryCompletedAt: v.optional(v.number()),
  latestDiscoveryStatus: v.optional(commonFields.status),
  latestDiscoveryPhase: v.optional(
    v.union(
      v.literal("queued"),
      v.literal("collecting-serp"),
      v.literal("hydrating-threads"),
      v.literal("saving-results"),
      v.literal("completed"),
    ),
  ),
  lastDiscoveryError: v.optional(v.string()),
  lastDiscoveryCost: v.optional(v.number()),
  createdAt: v.number(),
  updatedAt: v.number(),
};

export const redditAutomationsMatchesTableFields = {
  userId: v.id("users"),
  playbookId: v.id("redditAutomationsPlaybooks"),
  keyword: v.optional(v.string()),
  originalKeyword: v.optional(v.string()),
  redditId: v.string(),
  subreddit: v.string(),
  title: v.string(),
  body: v.optional(v.string()),
  permalink: v.string(),
  url: v.string(),
  author: v.optional(v.string()),
  score: v.optional(v.number()),
  numComments: v.optional(v.number()),
  createdUtc: v.optional(v.number()),
  serpRank: v.optional(v.number()),
  serpTitle: v.optional(v.string()),
  serpSnippet: v.optional(v.string()),
  serpCheckUrl: v.optional(v.string()),
  topComments: v.optional(v.array(redditCommentSchema)),
  status: v.union(
    v.literal("pending"),
    v.literal("replied"),
    v.literal("archived"),
    v.literal("responded"),
    v.literal("completed"),
    v.literal("ignored"),
  ),
  repliedAt: v.optional(v.number()),
  replyNotes: v.optional(v.string()),
  lastAiReply: v.optional(v.string()),
  lastAiReplyGeneratedAt: v.optional(v.number()),
  redditRaw: v.optional(v.string()),
  discoveryRunAt: v.optional(v.number()),
};

export const redditAutomationsLogsTableFields = {
  playbookId: v.id("redditAutomationsPlaybooks"),
  userId: v.id("users"),
  keyword: v.optional(v.string()),
  phase: v.optional(
    v.union(
      v.literal("queued"),
      v.literal("collecting-serp"),
      v.literal("hydrating-threads"),
      v.literal("saving-results"),
      v.literal("completed"),
    ),
  ),
  step: v.string(),
  level: v.union(v.literal("info"), v.literal("warn"), v.literal("error")),
  message: v.string(),
  metadata: v.optional(v.string()),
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
  redditAutomationsPlaybooks: defineTable(redditAutomationsPlaybooksTableFields)
    .index("by_user", ["userId"])
    .index("by_status", ["status"]),
  redditAutomationsMatches: defineTable(redditAutomationsMatchesTableFields)
    .index("by_user", ["userId"])
    .index("by_playbook", ["playbookId"])
    .index("by_playbook_status", ["playbookId", "status"])
    .index("by_playbook_keyword", ["playbookId", "keyword"])
    .index("by_reddit_id", ["redditId"]),
  redditAutomationsLogs: defineTable(redditAutomationsLogsTableFields)
    .index("by_playbook_created", ["playbookId", "createdAt"])
    .index("by_playbook_keyword", ["playbookId", "keyword", "createdAt"]),
});

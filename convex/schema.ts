import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// Reusable field definitions for consistent schema structure
export const commonFields = {
    status: v.union(v.literal("pending"), v.literal("running"), v.literal("completed"), v.literal("failed"), v.literal("scheduled")), // Operation state: pending/running/completed/failed/scheduled
}

// Mock authentication users - for development/demo purposes
export const authUsersTableFields = {
    email: v.string(), // User email address
    passwordHash: v.string(), // Hashed password for authentication
    firstName: v.string(), // User's first name
    lastName: v.string(), // User's last name
    subscriptionTier: v.union(v.literal("free"), v.literal("pro"), v.literal("enterprise")), // Subscription plan
    subscriptionStatus: v.union(v.literal("active"), v.literal("cancelled"), v.literal("expired")), // Subscription state
    creditsAvailable: v.number(), // Available credits for current cycle
    creditsConsumed: v.number(), // Credits consumed this cycle
    lifetimeCreditsUsed: v.number(), // Total credits used across all time
    lastLogin: v.optional(v.number()), // Last login timestamp
}



// User account management - stores user profiles and billing information
export const usersTableFields = {
    djangoUserId: v.string(), // Reference to Django backend user ID for auth
    email: v.string(), // User email cached from Django for quick access
    currentCycleCreditsAvailable: v.number(), // Remaining credits for current billing period
    currentCycleCreditsConsumed: v.number(), // Credits used this billing period
    lifetimeCreditsUsed: v.optional(v.number()), // Total credits used across all time
    subscriptionTier: v.optional(v.union(v.literal("free"), v.literal("pro"), v.literal("enterprise"))), // User's plan: free/pro/enterprise
    subscriptionStatus: v.optional(v.union(v.literal("active"), v.literal("cancelled"), v.literal("expired"))), // Subscription state
    createdAt: v.number(), // Account creation timestamp
    updatedAt: v.number(), // Last modification timestamp
}

// Project configuration - represents user's products/companies to track
export const projectsTableFields = {
    userId: v.id("users"), // Owner of this project
    name: v.string(), // Project/company name
    website: v.optional(v.string()), // Company website URL
    logo: v.optional(v.string()), // Logo image URL for UI
    description: v.string(), // Business description for LLM context
    keywords: v.array(v.string()), // Keywords to monitor across LLM platforms
    createdAt: v.number(), // Project creation timestamp
    updatedAt: v.number(), // Last modification timestamp
}

// Scan configuration - defines how and when to monitor a project's keywords
export const projectScanTableFields = {
    userId: v.id('users'), // Scan owner
    projectId: v.id('projects'), // Project being scanned
    status: commonFields.status, // Scan configuration state
    keywords: v.array(v.string()), // Keywords to search across LLM platforms
    runs: v.optional(v.array(v.id('projectScanRuns'))), // Historical scan executions
    type: v.union(v.literal("one-time"), v.literal("recurring")), // One-time or recurring scan
    recurringInterval: v.optional(v.union(v.literal("daily"), v.literal("weekly"), v.literal("monthly"))), // Frequency for recurring scans
    createdAt: v.number(), // Scan configuration creation timestamp
    lastRunCompletedAt: v.optional(v.number()), // Most recent successful run timestamp
    nextRunAt: v.optional(v.number()), // Next scheduled run timestamp
}

// Individual scan execution - represents one instance of running a project scan
export const projectScanRunsTableFields = {
    userId: v.id('users'), // Run owner
    projectId: v.id('projects'), // Project being scanned
    projectScanId: v.id('projectScans'), // Parent scan configuration
    runNumber: v.number(), // Sequential run number (1, 2, 3, etc.)
    progress: v.optional(v.number()), // Completion percentage (0-100)
    status: commonFields.status, // Run execution state
    startedAt: v.number(), // Run start timestamp
    completedAt: v.optional(v.number()), // Run completion timestamp
    keywordScanResults: v.optional(v.array(v.id('keywordScans'))), // Keyword-specific results from this run
    errorMessage: v.optional(v.string()), // Error description if run failed
}

// Keyword-specific scan results - stores ranking data for one keyword across all LLM platforms
export const keywordScansTableField = {
    userId: v.id('users'), // Keyword scan owner
    projectId: v.id('projects'), // Project this keyword belongs to
    projectScanId: v.id('projectScans'), // Parent scan configuration
    projectScanRunId: v.optional(v.id('projectScanRuns')), // Run instance that generated this data
    keyword: v.string(), // The searched keyword
    status: commonFields.status, // Keyword scan execution state
    companiesRankingForKeyword: v.object({
        chatgpt: v.optional(v.array(v.string())), // Ordered company names from ChatGPT
        gemini: v.optional(v.array(v.string())), // Ordered company names from Gemini
        claude: v.optional(v.array(v.string())), // Ordered company names from Claude
        perplexity: v.optional(v.array(v.string())), // Ordered company names from Perplexity
    }),
    projectRankForKeyword: v.object({
        chatgpt: v.optional(v.number()), // Project position in ChatGPT results (1-based, null if not mentioned)
        gemini: v.optional(v.number()), // Project position in Gemini results
        claude: v.optional(v.number()), // Project position in Claude results
        perplexity: v.optional(v.number()), // Project position in Perplexity results
    }),
    createdAt: v.number(), // Keyword scan start timestamp
    completedAt: v.optional(v.number()), // Keyword scan completion timestamp
    error:v.string()//error if a specific keyword scan fails
}



export default defineSchema({
    users: defineTable(usersTableFields)
        .index("by_email", ["email"])
        .index("by_django_user_id", ["djangoUserId"]),
    authUsers: defineTable(authUsersTableFields)
        .index("by_email", ["email"]),
    projects: defineTable(projectsTableFields).index("by_user", ["userId"]),
    projectScans: defineTable(projectScanTableFields).index("by_user", ["userId"]).index("by_project", ["projectId"]),
    projectScanRuns: defineTable(projectScanRunsTableFields)
        .index("by_user", ["userId"])
        .index("by_project", ["projectId"])
        .index("by_project_scan", ["projectScanId"])
        .index("by_run_number", ["projectScanId", "runNumber"]),
    keywordScans:defineTable(keywordScansTableField).index("by_keyword", ["keyword"]).index("by_scan_run", ["projectScanRunId"]),
});
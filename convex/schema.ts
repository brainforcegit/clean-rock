import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// Reusable field definitions for consistent schema structure
export const commonFields = {
    // Shared identifiers
    status: v.union(v.literal("pending"), v.literal("running"), v.literal("completed"), v.literal("failed")),
}



// Table field definitions using reusable common fields
export const usersTableFields = {
    email: v.string()
}

export const projectsTableFields = {
    userId: v.id("users"),
    name: v.string(),
    website: v.optional(v.string()),
    logo: v.optional(v.string()),
    description: v.string(),
    keywords: v.array(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
}

export const projectScanTableFields = {
    userId: v.id('users'),
    projectId: v.id('projects'),
    status: commonFields.status,
    keywords:v.array(v.string()),
    runs: v.optional(v.array(v.id('projectScanRuns'))),
    type: v.union(v.literal("one-time"), v.literal("recurring")),
    recurringInterval: v.optional(v.union(v.literal("daily"), v.literal("weekly"), v.literal("monthly"))),
    createdAt: v.number(),
    lastRunCompletedAt: v.optional(v.number()),
    nextRunAt: v.optional(v.number()),
}

export const projectScanRunsTableFields = {
    userId: v.id('users'),
    projectId: v.id('projects'),
    projectScanId: v.id('projectScans'), // Links to the recurring scan configuration
    runNumber: v.number(),
    progress: v.optional(v.number()), // Sequential run number (1, 2, 3, etc.)
    status: commonFields.status,
    startedAt: v.number(),
    completedAt: v.optional(v.number()),
    keywordScanResults: v.optional(v.array(v.id('keywordScans'))), // Results from this specific run
    errorMessage: v.optional(v.string()), // If the run failed
}

export const keywordScansTableField = v.object({
    projectId:v.id('projects'),
    projectScanId: v.id('projectScans'),
    scanRunId: v.optional(v.id('scanRuns')), // Links to the specific run
    keyword: v.string(),
    status:commonFields.status,
    companiesRankingForKeyword: v.object({
        chatgpt: v.optional(v.array(v.string())),
        gemini: v.optional(v.array(v.string())),
        claude: v.optional(v.array(v.string())),
        perplexity: v.optional(v.array(v.string())),
    }),
    projectRankForKeyword: v.object({
        chatgpt: v.optional(v.number()),
        gemini: v.optional(v.number()),
        claude: v.optional(v.number()),
        perplexity: v.optional(v.number()),
    }),
    createdAt: v.number(),
    completedAt: v.optional(v.number()),
})



export default defineSchema({
    users: defineTable(usersTableFields).index("by_email", ["email"]),
    projects: defineTable(projectsTableFields).index("by_user", ["userId"]),
    projectScans: defineTable(projectScanTableFields).index("by_user", ["userId"]).index("by_project", ["projectId"]),
    projectScanRuns: defineTable(projectScanRunsTableFields)
        .index("by_user", ["userId"])
        .index("by_project", ["projectId"])
        .index("by_project_scan", ["projectScanId"])
        .index("by_run_number", ["projectScanId", "runNumber"]),
    keywordScans:defineTable(keywordScansTableField).index("by_keyword", ["keyword"]).index("by_scan_run", ["scanRunId"]),
});
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// Export table field definitions for reuse across the app!
export const usersTableFields = {
    email: v.string()
}

export const projectsTableFields = {
    userId: v.id("users"),
    name: v.string(),
    website: v.optional(v.string()),
    logo: v.optional(v.string()),
    description: v.optional(v.string()),
    keywords: v.array(v.object({
        keyword: v.string(),
        group: v.optional(v.string()),
        searchEngines: v.object({
            chatgpt: v.optional(v.number()),
            perplexity: v.optional(v.number()),
            claude: v.optional(v.number()),
            gemini: v.optional(v.number()),
        })
    })),
    createdAt: v.number(),
    updatedAt: v.number(),
}

export const scansTableFields = {
    userId: v.id("users"),
    projectId: v.id("projects"),
    name: v.string(),
    status: v.union(v.literal("pending"), v.literal("running"), v.literal("completed"), v.literal("failed")),
    progress: v.optional(v.number()),
    results: v.optional(v.array(v.object({
        keyword: v.string(),
        searchEngines: v.object({
            chatgpt: v.optional(v.number()),
            perplexity: v.optional(v.number()),
            claude: v.optional(v.number()),
            gemini: v.optional(v.number()),
        }),
        previousPositions: v.optional(v.object({
            chatgpt: v.optional(v.number()),
            perplexity: v.optional(v.number()),
            claude: v.optional(v.number()),
            gemini: v.optional(v.number()),
        }))
    }))),
    createdAt: v.number(),
    completedAt: v.optional(v.number()),
}

export default defineSchema({
    users: defineTable(usersTableFields).index("by_email", ["email"]),
    projects: defineTable(projectsTableFields).index("by_user", ["userId"]),
    scans: defineTable(scansTableFields).index("by_user", ["userId"]).index("by_project", ["projectId"]),
});
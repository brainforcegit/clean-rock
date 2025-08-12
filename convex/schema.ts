import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// Export table field definitions for reuse across the app!
export const usersTableFields = {
    email: v.string()
}

export const agentMessagesTableFields = {
    userId: v.id("users"),
    role: v.union(v.literal("user"), v.literal("assistant")),
    content: v.string(),
    timestamp: v.number(),
}

export default defineSchema({
    users: defineTable(usersTableFields).index("by_email", ["email"]),
    
    agentMessages: defineTable(agentMessagesTableFields)
    .index("by_user", ["userId"])
    .index("by_user_timestamp", ["userId", "timestamp"]),
});
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// Export table field definitions for reuse across the app!
export const usersTableFields = {
    email: v.string()
}

export default defineSchema({
    users: defineTable(usersTableFields).index("by_email", ["email"]),
});
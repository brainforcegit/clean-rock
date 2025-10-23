import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

/**
 * Log an onboarding agent event for debugging and analytics
 */
export const logEvent = mutation({
  args: {
    userId: v.id("users"),
    eventType: v.union(
      v.literal("agent_opened"),
      v.literal("agent_closed"),
      v.literal("agent_minimized"),
      v.literal("agent_maximized"),
      v.literal("agent_compacted"),
      v.literal("agent_expanded"),
      v.literal("message_sent"),
      v.literal("message_received"),
      v.literal("tool_executed"),
      v.literal("error_occurred"),
      v.literal("new_chat_started"),
      v.literal("upgrade_link_clicked"),
    ),
    userMessage: v.optional(v.string()),
    agentResponse: v.optional(v.string()),
    toolName: v.optional(v.string()),
    toolArgs: v.optional(v.any()),
    errorMessage: v.optional(v.string()),
    errorStack: v.optional(v.string()),
    userTier: v.optional(v.string()),
    creditsAvailable: v.optional(v.number()),
    messagesCount: v.optional(v.number()),
    sessionDuration: v.optional(v.number()),
    userAgent: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("onboardingAgentLogs", {
      userId: args.userId,
      eventType: args.eventType,
      userMessage: args.userMessage,
      agentResponse: args.agentResponse,
      toolName: args.toolName,
      toolArgs: args.toolArgs,
      errorMessage: args.errorMessage,
      errorStack: args.errorStack,
      userTier: args.userTier,
      creditsAvailable: args.creditsAvailable,
      messagesCount: args.messagesCount,
      sessionDuration: args.sessionDuration,
      userAgent: args.userAgent,
      timestamp: Date.now(),
    });
  },
});

/**
 * Get recent logs for a user
 */
export const getUserLogs = query({
  args: {
    userId: v.id("users"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 100;

    const logs = await ctx.db
      .query("onboardingAgentLogs")
      .withIndex("by_user_timestamp", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(limit);

    return logs;
  },
});

/**
 * Get all logs for debugging (admin use)
 */
export const getAllLogs = query({
  args: {
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 100;

    const logs = await ctx.db
      .query("onboardingAgentLogs")
      .withIndex("by_timestamp")
      .order("desc")
      .take(limit);

    return logs;
  },
});

/**
 * Get logs by event type
 */
export const getLogsByEventType = query({
  args: {
    eventType: v.union(
      v.literal("agent_opened"),
      v.literal("agent_closed"),
      v.literal("agent_minimized"),
      v.literal("agent_maximized"),
      v.literal("agent_compacted"),
      v.literal("agent_expanded"),
      v.literal("message_sent"),
      v.literal("message_received"),
      v.literal("tool_executed"),
      v.literal("error_occurred"),
      v.literal("new_chat_started"),
      v.literal("upgrade_link_clicked"),
    ),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 100;

    const logs = await ctx.db
      .query("onboardingAgentLogs")
      .withIndex("by_event_type", (q) => q.eq("eventType", args.eventType))
      .order("desc")
      .take(limit);

    return logs;
  },
});

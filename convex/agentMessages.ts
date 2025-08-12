import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { agentMessagesTableFields } from "./schema";

// SIMPLEST APPROACH: Just use the fields directly inline!
// No need for `as typeof` or complex patterns

export const getMessages = query({
  args: { userId: agentMessagesTableFields.userId }, // Reuse field validator!
  handler: async (ctx, args) => {
    return await ctx.db
      .query("agentMessages")
      .withIndex("by_user_timestamp", (q) => q.eq("userId", args.userId))
      .order("asc")
      .collect();
  },
});

export const addMessage = mutation({
  args: {
    userId: agentMessagesTableFields.userId,
    role: agentMessagesTableFields.role,
    content: agentMessagesTableFields.content,
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("agentMessages", {
      ...args,
      timestamp: Date.now(), // Add server-generated field
    });
  },
});

export const updateLastMessage = mutation({
  // For streaming updates - much more efficient with message ID!
  args: {
    messageId: v.id("agentMessages"), // ID of the message to update
    content: agentMessagesTableFields.content, // Required - the chunk to append
  },
  handler: async (ctx, args) => {
    // Get the message directly by ID - no query needed!
    const message = await ctx.db.get(args.messageId);
    
    if (!message) {
      throw new Error("Message not found");
    }
    
    if (message.role !== "assistant") {
      throw new Error("Can only update assistant messages");
    }
    
    await ctx.db.patch(args.messageId, {
      content: message.content + args.content,
    });
    
    return args.messageId;
  },
});

// GENERIC UPDATE - use v.optional() for partial updates
export const updateMessage = mutation({
  args: {
    messageId: v.id("agentMessages"),
    // Optional fields - only update what's provided
    content: v.optional(agentMessagesTableFields.content),
    role: v.optional(agentMessagesTableFields.role),
  },
  handler: async (ctx, args) => {
    const { messageId, ...updates } = args;
    
    // Remove undefined values for clean patch
    const updateData = Object.fromEntries(
      Object.entries(updates).filter(([_, value]) => value !== undefined)
    );
    
    if (Object.keys(updateData).length > 0) {
      await ctx.db.patch(messageId, updateData);
    }
    
    return messageId;
  },
});

export const clearMessages = mutation({
  args: { userId: agentMessagesTableFields.userId }, // Reuse!
  handler: async (ctx, args) => {
    const messages = await ctx.db
      .query("agentMessages")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();
    
    for (const message of messages) {
      await ctx.db.delete(message._id);
    }
    
    return { deleted: messages.length };
  },
});

export const getRecentMessages = query({
  args: { 
    userId: agentMessagesTableFields.userId, // Reuse!
    limit: v.optional(v.number())
  },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 50;
    
    const messages = await ctx.db
      .query("agentMessages")
      .withIndex("by_user_timestamp", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(limit);
    
    return messages.reverse();
  },
});
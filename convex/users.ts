import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { usersTableFields } from "./schema";

// Query user by email
export const findByEmail = query({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .first();
  },
});

// Query user by Convex ID
export const getUserById = query({
  args: { id: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

// Query user by Django ID - this is the main query for getting current user
export const getUserByDjangoId = query({
  args: { djangoUserId: usersTableFields.djangoUserId },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("users")
      .withIndex("by_django_user_id", (q) => q.eq("djangoUserId", args.djangoUserId))
      .first();
  },
});

// Create user - ONLY called on initial signup
export const createUserFromDjango = mutation({
  args: {
    djangoUserId: usersTableFields.djangoUserId,
    email: usersTableFields.email,
  },
  handler: async (ctx, args) => {
    // Check if user already exists
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_django_user_id", (q) => q.eq("djangoUserId", args.djangoUserId))
      .first();

    if (existingUser) {
      // User already exists, return existing ID
      return existingUser._id;
    }

    // Create new user with default values
    const now = Date.now();
    const userId = await ctx.db.insert("users", {
      djangoUserId: args.djangoUserId,
      email: args.email,
      subscriptionTier: "free", // Default tier
      subscriptionStatus: "active", // Default status
      currentCycleCreditsAvailable: 1000, // Default credits for free tier
      currentCycleCreditsConsumed: 0,
      lifetimeCreditsUsed: 0,
      createdAt: now,
      updatedAt: now,
    });
    
    return userId;
  },
});
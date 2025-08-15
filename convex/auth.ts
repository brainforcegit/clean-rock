import { v } from "convex/values";
import { action, mutation, query } from "./_generated/server";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";

// Mock JWT for development - in production you'd use a proper JWT library
const createMockJWT = (user: any) => {
  const payload = {
    djangoUserId: user._id,
    email: user.email,
    subscription_tier: user.subscriptionTier || 'free',
    subscription_status: user.subscriptionStatus || 'active',
    exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60) // 24 hours
  };
  
  // In a real app, you'd use a proper JWT library and secret
  return btoa(JSON.stringify(payload));
};

const verifyMockJWT = (token: string) => {
  try {
    const payload = JSON.parse(atob(token));
    if (payload.exp < Math.floor(Date.now() / 1000)) {
      throw new Error('Token expired');
    }
    return payload;
  } catch {
    throw new Error('Invalid token');
  }
};

// Simple password hashing for development
const hashPassword = (password: string) => {
  // In production, use bcrypt or similar
  return btoa(password + 'salt');
};

const verifyPassword = (password: string, hash: string) => {
  return hashPassword(password) === hash;
};

// HTTP Action: User Registration
export const registerUser = action({
  args: {
    email: v.string(),
    password: v.string(),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
  },
  handler: async (ctx, { email, password, firstName, lastName }) => {
    try {
      // Check if user exists
      const existingUser = await ctx.runQuery(api.auth.getUserByEmail, { email });
      if (existingUser) {
        return {
          success: false,
          error: 'User with this email already exists',
          status: 400
        };
      }

      // Create user
      const hashedPassword = hashPassword(password);
      const userId = await ctx.runMutation(api.auth.createUser, {
        email,
        passwordHash: hashedPassword,
        firstName: firstName || '',
        lastName: lastName || '',
        subscriptionTier: 'free',
        subscriptionStatus: 'active'
      });

      const user = await ctx.runQuery(api.auth.getUserById, { userId });
      const token = createMockJWT(user);

      return {
        success: true,
        token,
        user: {
          djangoUserId: user._id,
          email: user.email,
          first_name: user.firstName,
          last_name: user.lastName,
          subscription_tier: user.subscriptionTier,
          subscription_status: user.subscriptionStatus
        },
        status: 201
      };
    } catch (error) {
      return {
        success: false,
        error: 'Internal server error',
        status: 500
      };
    }
  },
});

// HTTP Action: User Login
export const loginUser = action({
  args: {
    email: v.string(),
    password: v.string(),
  },
  handler: async (ctx, { email, password }) => {
    try {
      const user = await ctx.runQuery(api.auth.getUserByEmail, { email });
      if (!user) {
        return {
          success: false,
          error: 'Invalid credentials',
          status: 401
        };
      }

      if (!verifyPassword(password, user.passwordHash)) {
        return {
          success: false,
          error: 'Invalid credentials',
          status: 401
        };
      }

      // Update last login
      await ctx.runMutation(api.auth.updateLastLogin, { userId: user._id });

      const token = createMockJWT(user);

      return {
        success: true,
        token,
        user: {
          djangoUserId: user._id,
          email: user.email,
          first_name: user.firstName,
          last_name: user.lastName,
          subscription_tier: user.subscriptionTier,
          subscription_status: user.subscriptionStatus,
          current_cycle_credits_available: user.creditsAvailable || 1000,
          current_cycle_credits_consumed: user.creditsConsumed || 0,
          lifetime_credits_used: user.lifetimeCreditsUsed || 0
        },
        status: 200
      };
    } catch (error) {
      return {
        success: false,
        error: 'Internal server error',
        status: 500
      };
    }
  },
});

// HTTP Action: Validate Token
export const validateToken = action({
  args: {
    token: v.string(),
  },
  handler: async (ctx, { token }) => {
    try {
      const payload = verifyMockJWT(token);
      const user = await ctx.runQuery(api.auth.getUserById, { userId: payload.djangoUserId });
      
      if (!user) {
        return {
          valid: false,
          error: 'User not found',
          status: 404
        };
      }

      return {
        valid: true,
        user: {
          djangoUserId: user._id,
          email: user.email,
          subscription_tier: user.subscriptionTier,
          subscription_status: user.subscriptionStatus,
          credits_available: user.creditsAvailable || 1000,
          credits_consumed: user.creditsConsumed || 0
        },
        status: 200
      };
    } catch (error) {
      return {
        valid: false,
        error: 'Invalid token',
        status: 401
      };
    }
  },
});

// HTTP Action: Get User Profile
export const getUserProfile = action({
  args: {
    token: v.string(),
  },
  handler: async (ctx, { token }) => {
    try {
      const payload = verifyMockJWT(token);
      const user = await ctx.runQuery(api.auth.getUserById, { userId: payload.djangoUserId });
      
      if (!user) {
        return {
          success: false,
          error: 'User not found',
          status: 404
        };
      }

      return {
        success: true,
        user: {
          djangoUserId: user._id,
          email: user.email,
          first_name: user.firstName,
          last_name: user.lastName,
          subscription_tier: user.subscriptionTier,
          subscription_status: user.subscriptionStatus,
          current_cycle_credits_available: user.creditsAvailable || 1000,
          current_cycle_credits_consumed: user.creditsConsumed || 0,
          lifetime_credits_used: user.lifetimeCreditsUsed || 0,
          date_joined: user._creationTime,
          last_login: user.lastLogin
        },
        status: 200
      };
    } catch (error) {
      return {
        success: false,
        error: 'Invalid token',
        status: 401
      };
    }
  },
});

// Mutation: Create User
export const createUser = mutation({
  args: {
    email: v.string(),
    passwordHash: v.string(),
    firstName: v.string(),
    lastName: v.string(),
    subscriptionTier: v.string(),
    subscriptionStatus: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("authUsers", {
      email: args.email,
      passwordHash: args.passwordHash,
      firstName: args.firstName,
      lastName: args.lastName,
      subscriptionTier: args.subscriptionTier,
      subscriptionStatus: args.subscriptionStatus,
      creditsAvailable: 1000,
      creditsConsumed: 0,
      lifetimeCreditsUsed: 0,
      lastLogin: null,
    });
  },
});

// Mutation: Update Last Login
export const updateLastLogin = mutation({
  args: {
    userId: v.id("authUsers"),
  },
  handler: async (ctx, { userId }) => {
    await ctx.db.patch(userId, {
      lastLogin: Date.now(),
    });
  },
});

// Query: Get User by Email
export const getUserByEmail = query({
  args: {
    email: v.string(),
  },
  handler: async (ctx, { email }) => {
    return await ctx.db
      .query("authUsers")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();
  },
});

// Query: Get User by ID
export const getUserById = query({
  args: {
    userId: v.id("authUsers"),
  },
  handler: async (ctx, { userId }) => {
    return await ctx.db.get(userId);
  },
});

// Seed mock auth users for development/demo
export const seedMockAuthUsers = mutation({
  args: {},
  handler: async (ctx) => {
    // Check if users already exist
    const existingUsers = await ctx.db.query("authUsers").collect();
    if (existingUsers.length > 0) {
      return { message: "Mock users already exist", count: existingUsers.length };
    }

    const mockUsers = [
      {
        email: "test@example.com",
        passwordHash: hashPassword("password123"),
        firstName: "Test",
        lastName: "User",
        subscriptionTier: "free" as const,
        subscriptionStatus: "active" as const,
        creditsAvailable: 1000,
        creditsConsumed: 0,
        lifetimeCreditsUsed: 0,
        lastLogin: null,
      },
      {
        email: "pro@example.com", 
        passwordHash: hashPassword("password123"),
        firstName: "Pro",
        lastName: "User",
        subscriptionTier: "pro" as const,
        subscriptionStatus: "active" as const,
        creditsAvailable: 5000,
        creditsConsumed: 1200,
        lifetimeCreditsUsed: 8500,
        lastLogin: Date.now() - 86400000, // 1 day ago
      },
      {
        email: "enterprise@example.com",
        passwordHash: hashPassword("password123"),
        firstName: "Enterprise",
        lastName: "User", 
        subscriptionTier: "enterprise" as const,
        subscriptionStatus: "active" as const,
        creditsAvailable: 25000,
        creditsConsumed: 5000,
        lifetimeCreditsUsed: 45000,
        lastLogin: Date.now() - 3600000, // 1 hour ago
      },
      {
        email: "demo@example.com",
        passwordHash: hashPassword("demo123"),
        firstName: "Demo",
        lastName: "Account",
        subscriptionTier: "free" as const,
        subscriptionStatus: "active" as const,
        creditsAvailable: 800,
        creditsConsumed: 200,
        lifetimeCreditsUsed: 200,
        lastLogin: Date.now() - 7200000, // 2 hours ago
      }
    ];

    const createdUsers = [];
    for (const user of mockUsers) {
      const userId = await ctx.db.insert("authUsers", user);
      createdUsers.push(userId);
    }

    return { 
      message: "Mock auth users created successfully", 
      count: createdUsers.length,
      users: mockUsers.map(u => ({ email: u.email, tier: u.subscriptionTier }))
    };
  },
});

// Action: List available test users (for development)
export const getTestUsers = action({
  args: {},
  handler: async () => {
    return {
      message: "Available test users for mock auth",
      users: [
        { email: "test@example.com", password: "password123", tier: "free" },
        { email: "pro@example.com", password: "password123", tier: "pro" },
        { email: "enterprise@example.com", password: "password123", tier: "enterprise" },
        { email: "demo@example.com", password: "demo123", tier: "free" }
      ],
      endpoints: {
        register: "POST /api/auth/register",
        login: "POST /api/auth/login", 
        profile: "GET /api/auth/profile",
        validate: "POST /api/auth/validate-token"
      }
    };
  },
});
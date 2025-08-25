import { mutation } from "./_generated/server";

export const resetUserById = mutation({
  args: {},
  handler: async (ctx) => {
    // Find the specific user by djangoUserId "1"
    const user = await ctx.db
      .query("users")
      .withIndex("by_django_user_id", (q) => q.eq("djangoUserId", "1"))
      .first();
    
    if (!user) {
      return { success: false, message: "User not found" };
    }
    
    // Reset to free plan with zero credits
    await ctx.db.patch(user._id, {
      currentCycleCreditsAvailable: 0,
      subscriptionTier: "free",
      subscriptionStatus: "cancelled",
      updatedAt: Date.now(),
    });
    
    return { 
      success: true, 
      message: "User hassanhamza930@gmail.com reset to free plan with 0 credits",
      oldCredits: 1041400,
      newCredits: 0
    };
  },
});
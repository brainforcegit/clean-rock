import { query } from "./_generated/server";

export const listAllUsers = query({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();
    return users.map(user => ({
      id: user._id,
      djangoUserId: user.djangoUserId,
      email: user.email,
      subscriptionTier: user.subscriptionTier,
      credits: user.currentCycleCreditsAvailable,
    }));
  },
});
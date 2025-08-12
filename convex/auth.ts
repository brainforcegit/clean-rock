import { action, mutation } from "./_generated/server";
import { v } from "convex/values";

const RESEND_API_KEY = "re_EEJcDTWP_F6cBaxbq3M125a3X5JQTkjU1";

export const sendOtp = action({
  args: { 
    email: v.string(),
    otpCode: v.string()
  },
  handler: async (_ctx, args): Promise<{ success: boolean }> => {
    if (!args.email || !args.email.includes('@')) {
      throw new Error('Valid email required');
    }

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'airank.so <noreply@airank.so>',
          to: [args.email],
          subject: 'airank.so - OTP Access Code',
          html: `
            <div style="font-family: Arial, sans-serif; background: #f9f9f9; color: #333; padding: 20px;">
              <h2>One-time access code for airank.so</h2>
              <div style="background: #fff; padding: 15px; border: 1px solid #ddd; border-radius: 5px; margin: 20px 0;">
                <code style="font-size: 18px; font-weight: bold; color: #0066cc;">
                  ${args.otpCode}
                </code>
              </div>
              <p>This code expires in 10 minutes.</p>
              <p>Track your AI search rankings with airank.so</p>
            </div>
          `,
        }),
      });

      if (!response.ok) {
        throw new Error(`Email API error: ${response.status}`);
      }

      return { success: true };
    } catch (error) {
      console.error('Email send error:', error);
      throw new Error('Failed to send email');
    }
  },
});

export const findOrCreateUser = mutation({
  args: { email: v.string() },
  handler: async (ctx, args): Promise<string> => {
    // First, try to find existing user
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .first();
    
    if (existingUser) {
      return existingUser._id;
    }
    
    // If not found, create new user
    const userId = await ctx.db.insert("users", { 
      email: args.email 
    });
    
    return userId;
  },
});
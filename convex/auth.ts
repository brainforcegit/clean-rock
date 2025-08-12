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
          from: 'crude.space <noreply@crude.space>',
          to: [args.email],
          subject: 'crude.space - OTP Access Code',
          html: `
            <div style="font-family: 'Courier New', monospace; background: #0a0400; color: #ffaa00; padding: 20px;">
              <h2>$ one time access code for <span style="color: #ffaa00">crude-space</span></h2>
              <code style="background: #150800; padding: 10px; display: block; font-size: 18px; border: 1px solid #ffaa00;">
                ${args.otpCode}
              </code>
              <p>This code expires in 10 minutes.</p>
              <p> enter "the bloomberg terminal" for deep work</p>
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
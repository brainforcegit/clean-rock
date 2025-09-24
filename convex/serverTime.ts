import { query } from "./_generated/server";
import { v } from "convex/values";

// Lightweight server-time source for client-side clocks
// Pass an optional tick to revalidate at a cadence from the client.
export const now = query({
  args: { tick: v.optional(v.number()) },
  handler: async () => {
    return Date.now();
  },
});


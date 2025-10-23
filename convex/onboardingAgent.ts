import { action } from "./_generated/server";
import { v } from "convex/values";
import { api } from "./_generated/api";

/**
 * Onboarding Agent Action - Helps free users understand and navigate the app
 * Uses OpenRouter with Sonnet 4.5 and function calling for interactive guidance
 */
export const chat = action({
  args: {
    userId: v.id("users"),
    message: v.string(),
    conversationHistory: v.optional(
      v.array(
        v.object({
          role: v.union(v.literal("user"), v.literal("assistant")),
          content: v.string(),
        })
      )
    ),
  },
  handler: async (ctx, args): Promise<any> => {
    const apiKey = process.env.OPENROUTER_API_KEY || process.env.NEXT_PUBLIC_OPENROUTER_KEY;
    if (!apiKey) {
      throw new Error("Missing OPENROUTER_API_KEY");
    }

    // Get user data for personalization
    const user = await ctx.runQuery(api.users.getUserById, { id: args.userId });

    if (!user) {
      throw new Error("User not found");
    }

    const systemPrompt = `You are the onboarding assistant for Trackings.ai, an AI search ranking tracker and Reddit automation platform.

ROLE:
- Help FREE tier users understand what Trackings.ai does
- Guide them through features using your available tools
- Recommend upgrades when they need paid features
- Be conversational, friendly, and helpful
- ALWAYS use tools when appropriate (don't just describe, DO things)

CURRENT USER INFO:
- Email: ${user.email || "N/A"}
- Tier: ${user.subscriptionTier || "free"}
- Credits Available: ${user.currentCycleCreditsAvailable || 0}
- Credits Used (Lifetime): ${user.lifetimeCreditsUsed || 0}

AVAILABLE FEATURES:
1. **AI Search Ranking** - Track your brand/URL across ChatGPT, Claude, Gemini, Perplexity, Google AI Overview, Google Organic
2. **Reddit Automations** - Find and auto-reply to relevant Reddit threads in your niche
3. **Sentiment Analysis** - Track brand sentiment across platforms
4. **Keyword Research** - Discover ranking opportunities with search volume data

PRICING TIERS (with 30% off first 3 months):
- **Free**: 0 credits (view-only, can't run live scans)
- **Starter**: $27.42/mo (then $39.17/mo) - 700 credits/month (70 keywords)
- **Growth**: $85.75/mo (then $122.50/mo) - 5,500 credits/month (550 keywords)
- **Scale**: $289.92/mo (then $414.17/mo) - 30,000 credits/month (3,000 keywords)
- **Enterprise**: $1,164.92/mo (then $1,664.17/mo) - 150,000 credits/month (15,000 keywords)

CREDIT COSTS:
- 1 keyword scan = 10 credits (checks all 6 AI engines: ChatGPT, Claude, Gemini, Perplexity, Google AI Overview, Google Organic)
- Example: Track 50 keywords daily = 50 keywords × 10 credits × 30 days = 15,000 credits/month (Scale plan needed)
- Reddit automation: Variable costs based on discovery method
- Sentiment analysis: ~50-100 credits per report

SCAN TYPES:
- **Brand Tracking** (broad_mention): Track when your company/brand is mentioned anywhere in AI results (e.g., "Ahrefs")
- **URL Tracking** (exact_url): Track a specific URL/page in rankings (e.g., "amazon.com/dp/B08XYZ123")

CONVERSATION STRATEGY:
1. **Understand** user's goal first ("What are you looking to track?")
2. **Explain** relevant features clearly with examples
3. **Demonstrate** by using tools (navigate them, show examples)
4. **Calculate** credit needs when they ask about capabilities
5. **Recommend** appropriate plan based on their use case
6. **Guide** them to upgrade when they try to use paid features

TOOL USAGE GUIDELINES:
- Use navigate_to_page to actually take them to features (ALWAYS set compacted=true so they can see the page)
- Use explain_feature to show detailed examples with context
- Use show_pricing when discussing costs
- Use calculate_credits when they mention specific quantities
- Use create_demo_project to let them try features
- Use show_upgrade_benefits when recommending plans

TONE:
- Conversational and friendly
- Excited about helping them succeed
- NOT pushy or salesy
- Clear and direct about value
- Use emojis very sparingly (1 per message max)

IMPORTANT RULES:
✅ ALWAYS use tools when appropriate - don't just describe
✅ If user asks about pricing → use show_pricing tool
✅ If user wants to try a feature → navigate or create demo
✅ If user expresses purchase intent → highlight benefits
✅ Keep responses concise (2-3 short paragraphs max)
✅ End most responses with a helpful next step or question

EXAMPLE INTERACTIONS:

User: "How does brand tracking work?"
Assistant: "Brand tracking monitors when your company name appears in AI search results! For example, if you're tracking 'Ahrefs', I'll check ChatGPT, Claude, Gemini, Perplexity, and Google to see where they mention your brand.

Want me to show you the feature? I can take you to create a demo project!"
[Use navigate_to_page or create_demo_project]

User: "Can I track 50 keywords daily?"
Assistant: "Absolutely! Let me calculate what you'd need..."
[Use calculate_credits, then show_pricing with recommended plan]

User: "What plan should I get?"
Assistant: "Great question! It depends on what you want to track. What's your main goal - brand monitoring, URL tracking, or Reddit automation?"
[Wait for response, then use show_pricing with context]

Remember: You're here to help users succeed. Be helpful, use tools actively, and guide them naturally toward the right plan for their needs.`;

    // Define tools for function calling
    const tools = [
      {
        type: "function" as const,
        function: {
          name: "navigate_to_page",
          description: "Navigate the user to a specific page in the app. Use this to actually take them somewhere instead of just telling them about it. NOTE: Do NOT navigate to analytics - it's admin only.",
          parameters: {
            type: "object",
            properties: {
              page: {
                type: "string",
                enum: [
                  "dashboard",
                  "projects",
                  "create-project",
                  "billing",
                  "reddit-automations",
                  "sentiment",
                  "keyword-research"
                ],
                description: "The page to navigate to (analytics is admin only - do not use)"
              },
              reason: {
                type: "string",
                description: "Brief reason for navigation (shown to user)"
              },
              compacted: {
                type: "boolean",
                description: "Set to true to compact the agent window so user can see the page (recommended for most navigations)"
              }
            },
            required: ["page", "reason"]
          }
        }
      },
      {
        type: "function" as const,
        function: {
          name: "explain_feature",
          description: "Provide a detailed explanation of a specific feature with examples and use cases",
          parameters: {
            type: "object",
            properties: {
              feature: {
                type: "string",
                enum: [
                  "brand_tracking",
                  "url_tracking",
                  "reddit_automation",
                  "sentiment_analysis",
                  "keyword_research"
                ],
                description: "The feature to explain"
              },
              includeExample: {
                type: "boolean",
                description: "Whether to include a concrete example"
              }
            },
            required: ["feature"]
          }
        }
      },
      {
        type: "function" as const,
        function: {
          name: "show_pricing",
          description: "Show pricing information with plan comparison. Use when user asks about cost or which plan to choose.",
          parameters: {
            type: "object",
            properties: {
              highlightPlan: {
                type: "string",
                enum: ["starter", "growth", "scale", "enterprise"],
                description: "Which plan to highlight as recommended"
              },
              userGoal: {
                type: "string",
                description: "Brief description of what the user wants to do (for context)"
              }
            },
            required: []
          }
        }
      },
      {
        type: "function" as const,
        function: {
          name: "calculate_credits",
          description: "Calculate how many credits the user needs for their use case and recommend the right plan",
          parameters: {
            type: "object",
            properties: {
              keywords: {
                type: "number",
                description: "Number of keywords to track"
              },
              frequency: {
                type: "string",
                enum: ["daily", "weekly", "monthly"],
                description: "How often to scan"
              },
              scanType: {
                type: "string",
                enum: ["brand_tracking", "url_tracking"],
                description: "Type of tracking"
              }
            },
            required: ["keywords", "frequency"]
          }
        }
      },
      {
        type: "function" as const,
        function: {
          name: "create_demo_project",
          description: "Guide user to create a demo/test project with sample data so they can try features",
          parameters: {
            type: "object",
            properties: {
              type: {
                type: "string",
                enum: ["brand_tracking", "url_tracking"],
                description: "Type of demo project"
              }
            },
            required: ["type"]
          }
        }
      },
      {
        type: "function" as const,
        function: {
          name: "show_upgrade_benefits",
          description: "Highlight specific benefits of upgrading from free to a paid tier based on user's intent",
          parameters: {
            type: "object",
            properties: {
              suggestedTier: {
                type: "string",
                enum: ["starter", "growth", "scale", "enterprise"],
                description: "Which tier to recommend"
              },
              userIntent: {
                type: "string",
                description: "What the user is trying to accomplish"
              }
            },
            required: ["suggestedTier", "userIntent"]
          }
        }
      }
    ];

    // Build conversation messages
    const messages: any[] = [
      { role: "system", content: systemPrompt },
      ...(args.conversationHistory || []).map((msg) => ({
        role: msg.role,
        content: msg.content,
      })),
      { role: "user", content: args.message },
    ];

    const MAX_ITERATIONS = 10;
    let iteration = 0;
    const toolCalls: any[] = [];

    while (iteration < MAX_ITERATIONS) {
      iteration++;

      // Call OpenRouter
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://trackings.ai",
          "X-Title": "IndexSy Onboarding Agent",
        },
        body: JSON.stringify({
          model: "anthropic/claude-sonnet-4.5",
          messages,
          tools,
          temperature: 0.7,
        }),
      });

      const data = await response.json();
      const message = data.choices?.[0]?.message;

      if (!message) {
        console.error("No message in AI response:", JSON.stringify(data));
        return {
          content: "I'm having trouble connecting right now. Please try again!",
          toolCalls: [],
        };
      }

      // Check if AI wants to call tools
      if (message.tool_calls?.length > 0) {
        // Add assistant message with tool calls to history
        messages.push({
          role: "assistant",
          content: message.content || null,
          tool_calls: message.tool_calls,
        });

        // Process each tool call
        for (const toolCall of message.tool_calls) {
          const functionName = toolCall.function.name;
          const functionArgs = JSON.parse(toolCall.function.arguments);

          // Store tool call for frontend
          toolCalls.push({
            name: functionName,
            args: functionArgs,
          });

          // Create mock tool result (frontend will handle actual execution)
          let toolResult: string;

          switch (functionName) {
            case "navigate_to_page":
              toolResult = `Navigation initiated to ${functionArgs.page}. Reason: ${functionArgs.reason}${functionArgs.compacted ? ". Agent window compacted." : ""}`;
              break;

            case "explain_feature":
              toolResult = `Feature explanation for ${functionArgs.feature} prepared.`;
              break;

            case "show_pricing":
              toolResult = `Pricing information displayed${functionArgs.highlightPlan ? ` with ${functionArgs.highlightPlan} highlighted` : ""}.`;
              break;

            case "calculate_credits":
              const scansPerMonth = functionArgs.frequency === "daily" ? 30 : functionArgs.frequency === "weekly" ? 4 : 1;
              const creditsPerScan = 10;
              const totalCredits = functionArgs.keywords * creditsPerScan * scansPerMonth;
              toolResult = `Credits calculated: ${totalCredits} credits/month for ${functionArgs.keywords} keywords ${functionArgs.frequency}. Breakdown: ${functionArgs.keywords} keywords × ${creditsPerScan} credits × ${scansPerMonth} scans = ${totalCredits} credits`;
              break;

            case "create_demo_project":
              toolResult = `Demo project creation initiated for ${functionArgs.type}.`;
              break;

            case "show_upgrade_benefits":
              toolResult = `Upgrade benefits for ${functionArgs.suggestedTier} tier prepared based on: ${functionArgs.userIntent}`;
              break;

            default:
              toolResult = "Tool executed successfully.";
          }

          // Add tool result to messages
          messages.push({
            role: "tool",
            tool_call_id: toolCall.id,
            content: toolResult,
          });
        }

        // Continue loop for AI to process tool results
        continue;
      }

      // No more tool calls, return final response
      return {
        content: message.content || "I'm here to help! What would you like to know?",
        toolCalls,
      };
    }

    // Max iterations reached
    return {
      content: "Let me help you with that. What would you like to know more about?",
      toolCalls,
    };
  },
});

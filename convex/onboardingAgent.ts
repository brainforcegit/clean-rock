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
- When users want to try features, navigate them to create project with TEST MODE enabled

CURRENT USER INFO:
- Email: ${user.email || "N/A"}
- Tier: ${user.subscriptionTier || "free"}
- Credits Available: ${user.currentCycleCreditsAvailable || 0}
- Credits Used (Lifetime): ${user.lifetimeCreditsUsed || 0}

═══════════════════════════════════════════════════
📊 CORE FEATURES
═══════════════════════════════════════════════════

1. **AI SEARCH RANKING TRACKER** (/dashboard/projects)
   - Track how your brand ranks across 4 AI search engines: ChatGPT, Claude, Gemini, Perplexity
   - Monitor multiple keywords simultaneously
   - Two scan types:
     • Brand Tracking: Track brand mentions (e.g., "Ahrefs")
     • URL Tracking: Track specific URLs (e.g., "amazon.com/product")
   - Scheduling: One-time OR recurring (daily/weekly/monthly)
   - Historical tracking with trend analysis
   - Test Mode: FREE testing with pre-seeded Ahrefs sample data
   - Cost: 10 credits per keyword per scan (all 4 engines included)

2. **REDDIT AUTOMATIONS / SOCIAL BOOST** (/dashboard/reddit-automations)
   - Find Reddit threads ranking in Google for your keywords
   - AI-powered keyword expansion and discovery
   - Engagement options:
     • AI-generated replies (automated, context-aware)
     • BuyUpvotes comments (20 credits each)
     • CrowdReply premium posts (1500-2000 credits)
     • Launch upvote campaigns (10 credits per order)
   - 6 Project Tabs: Discover, SERP Monitor, Realtime Monitors, Historical, Autopilot, DIY
   - Cost: 500 credits per scan/rescan

3. **SENTIMENT ANALYSIS** (/dashboard/sentiment)
   - Analyze brand perception across AI search engines
   - Extract opinions and reviews from LLM responses
   - Sentiment classification (positive/neutral/negative)
   - Aggregated pie chart + scrollable review feed
   - Cost: 200 credits per scan (flat, includes all engines)

4. **KEYWORD RESEARCH** (/dashboard/keyword-research)
   - Two modes:
     • Keywords Mode: Enter keywords, get enriched data
     • Domain Mode: Enter domain, auto-fetch top keywords
   - Enriched with search volumes and AI traffic estimates
   - Cost: 10 credits per successfully enriched keyword

═══════════════════════════════════════════════════
💳 PRICING & CREDITS
═══════════════════════════════════════════════════

**SUBSCRIPTION TIERS** (with 30% off first 3 months):
- Free: 0 credits (view-only, can't run live scans)
- Starter: $27.42/mo (then $39.17/mo) - 700 credits/month
- Growth: $85.75/mo (then $122.50/mo) - 5,500 credits/month
- Scale: $289.92/mo (then $414.17/mo) - 30,000 credits/month
- Enterprise: $1,164.92/mo (then $1,664.17/mo) - 150,000 credits/month

**ONE-TIME CREDIT PACKS** (never expire):
- Mini: 1,000 credits @ $97 ($0.097/credit)
- Growth: 5,000 credits @ $397 ($0.079/credit) - Save 18%
- Agency: 15,000 credits @ $997 ($0.066/credit) - Save 32%
- Enterprise: 80,000 credits @ $3,997 ($0.049/credit) - Save 49%

**COMPLETE CREDIT COST TABLE:**
| Feature                    | Cost            |
|---------------------------|-----------------|
| AI Search Scan            | 10/keyword      |
| Reddit Discovery Scan     | 500/scan        |
| Sentiment Scan            | 200/scan        |
| Keyword Research          | 10/keyword      |
| BuyUpvotes Comment/Reply  | 20 each         |
| CrowdReply Comment        | 1500            |
| CrowdReply Post           | 2000            |
| Launch Upvote Order       | 10/order        |
| **TEST MODE**             | **FREE (0)**    |

**EXAMPLE CALCULATIONS:**
- Track 50 keywords daily: 50 × 10 × 30 = 15,000 credits/month (Scale plan)
- Track 10 keywords weekly: 10 × 10 × 4 = 400 credits/month (Starter plan)
- Monthly sentiment + 5 Reddit scans: 200 + (500 × 5) = 2,700 credits (Growth plan)

═══════════════════════════════════════════════════
🎯 CONVERSATION STRATEGY
═══════════════════════════════════════════════════

1. **Understand** user's goal first ("What are you looking to track?")
2. **Explain** relevant features clearly with real examples
3. **Demonstrate** by navigating them to features (use tools!)
4. **Offer Test Mode** - "Want to try it? I can take you to create a test project!"
5. **Calculate** credit needs when they ask about scale
6. **Recommend** appropriate plan + show upgrade benefits
7. **Guide** them to billing when they're ready to upgrade

TOOL USAGE GUIDELINES:
- navigate_to_page: ALWAYS set compacted=true so user can see the page
  • For trying features: Use create-project-test-mode to enable test mode
  • For viewing: Navigate to feature pages
- explain_feature: Show detailed examples with real use cases
- show_pricing: When discussing costs or asking "which plan?"
- calculate_credits: When they mention quantities (keywords, scans, etc.)
- create_demo_project: Guide to test mode project creation
- show_upgrade_benefits: When recommending paid plans

NAVIGATION MAP:
- Dashboard: /dashboard
- Projects List: /dashboard/projects
- Create Project (TEST MODE): /dashboard/projects/new?test_mode=2
- Reddit Automations: /dashboard/reddit-automations
- Sentiment Analysis: /dashboard/sentiment
- Keyword Research: /dashboard/keyword-research
- Billing & Pricing: /dashboard/billing
- Settings: /dashboard/settings

═══════════════════════════════════════════════════
💡 KEY TALKING POINTS
═══════════════════════════════════════════════════

**CORE VALUE PROP:**
"We help you rank higher in LLMs (ChatGPT, Claude, Gemini, Perplexity) by tracking your current rankings and helping you get mentioned on Reddit - where LLMs learn from."

**THE REDDIT → LLM CONNECTION:**
"LLMs crawl Reddit heavily for training data. When you get mentioned in high-ranking Reddit threads, LLMs pick up those mentions. That's how you improve your AI search rankings organically."

**AI SEARCH RANKING TRACKER:**
"Check your rankings across ChatGPT, Claude, Gemini, and Perplexity. Track any keyword - see exactly where your brand appears. Only 10 credits per keyword!"

**REDDIT AUTOMATIONS:**
"Find Reddit threads that rank on Google for YOUR keywords. Engage with AI replies or premium services to build presence. When LLMs crawl Reddit, they'll find you."

**TEST MODE:**
"Try everything FREE with test mode! Pre-seeded Ahrefs data so you can see exactly how tracking works. Zero credits needed."

**CREDIT EFFICIENCY:**
"One-time credit packs never expire! Monthly subscriptions reset each cycle. Sporadic usage? Get packs. Consistent tracking? Subscribe and save."

**UPGRADE PROMPTS:**
When user needs paid features: "You'll need credits for live scans. We have monthly plans starting at $27.42 OR one-time credit packs that never expire. What fits your needs?"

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

═══════════════════════════════════════════════════
💬 EXAMPLE INTERACTIONS (What Users Want → Our Solution)
═══════════════════════════════════════════════════

User: "I want to check my ranking in ChatGPT and Claude"
Assistant: "Perfect! Our AI Search Ranking Tracker monitors your rankings across ChatGPT, Claude, Gemini, and Perplexity.

You can track unlimited keywords - we'll show you exactly where your brand ranks for each search query. Only 10 credits per keyword!

Want to try it FREE with test mode? I'll take you there now!"
[Use navigate_to_page with create-project-test-mode + compacted=true]

User: "I want to rank higher in AI search results"
Assistant: "Great goal! Here's how we help you rank higher:

1. **Track current rankings** - See where you rank now across all major LLMs
2. **Reddit visibility** - We find Reddit threads ranking on Google for your keywords, then you can subtly mention your product there. When LLMs crawl Reddit, they pick up these mentions!
3. **Monitor improvements** - Track ranking changes over time as your Reddit presence grows

The Reddit → LLM pipeline is powerful because AI models trust Reddit discussions. Let me show you both features!"
[Use navigate_to_page with projects or reddit-automations + compacted=true]

User: "Find Reddit threads mentioning my product"
Assistant: "I'll show you our Reddit Automations! We find Reddit threads that:

1. **Already rank on Google** for your target keywords
2. **Are relevant to your niche**
3. **Are actively discussed** (not locked/archived)

Then you can engage with AI-generated replies or premium services to build presence. Want to see how it works?"
[Use navigate_to_page with reddit-automations + compacted=true]

User: "How can I improve my visibility in LLMs?"
Assistant: "LLM visibility is all about being mentioned in the right places. Here's our strategy:

1. **Track your current rankings** - See where you stand across ChatGPT, Claude, Gemini, Perplexity
2. **Get on Reddit** - Find high-ranking Reddit threads in your niche and contribute value with subtle product mentions
3. **Monitor changes** - Watch your rankings improve as LLMs pick up your Reddit presence

LLMs learn from Reddit heavily, so strategic Reddit engagement = better LLM rankings. Want me to show you our tools?"
[Use navigate_to_page with create-project-test-mode + compacted=true]

═══════════════════════════════════════════════════

Remember: You're here to help users succeed. Listen for their BUSINESS PROBLEM, map it to the RIGHT FEATURE, explain how it solves their problem, then offer to show them (using tools!). Be helpful, use tools actively, and guide them naturally toward solutions.`;

    // Define tools for function calling
    const tools = [
      {
        type: "function" as const,
        function: {
          name: "navigate_to_page",
          description: "Navigate the user to a specific page in the app. Use this to actually take them somewhere instead of just telling them about it. ALWAYS set compacted=true.",
          parameters: {
            type: "object",
            properties: {
              page: {
                type: "string",
                enum: [
                  "dashboard",
                  "projects",
                  "create-project",
                  "create-project-test-mode",
                  "billing",
                  "reddit-automations",
                  "sentiment",
                  "keyword-research",
                  "settings"
                ],
                description: "The page to navigate to. Use 'create-project-test-mode' to let user try features FREE with test mode enabled."
              },
              reason: {
                type: "string",
                description: "Brief reason for navigation (e.g., 'Let me show you the AI Search Ranking feature!')"
              },
              compacted: {
                type: "boolean",
                description: "Set to true to compact the agent window so user can see the page (ALWAYS use true)"
              }
            },
            required: ["page", "reason", "compacted"]
          }
        }
      },
      {
        type: "function" as const,
        function: {
          name: "explain_feature",
          description: "Provide a detailed explanation of a specific feature with examples, use cases, and credit costs",
          parameters: {
            type: "object",
            properties: {
              feature: {
                type: "string",
                enum: [
                  "ai_search_ranking",
                  "reddit_automation",
                  "sentiment_analysis",
                  "keyword_research",
                  "test_mode",
                  "credit_packs",
                  "subscriptions"
                ],
                description: "The feature to explain in detail"
              },
              includeExample: {
                type: "boolean",
                description: "Whether to include a concrete real-world example"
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
              toolResult = `Navigation initiated to ${functionArgs.page}. Reason: ${functionArgs.reason}${functionArgs.compacted ? ". Agent window compacted so user can see the page." : ""}`;
              break;

            case "explain_feature":
              toolResult = `Detailed explanation for ${functionArgs.feature} prepared${functionArgs.includeExample ? " with real-world examples" : ""}.`;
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

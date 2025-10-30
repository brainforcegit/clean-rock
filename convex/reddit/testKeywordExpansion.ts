/**
 * Test Action for Keyword Expansion
 * Temporary file to test keyword expansion logic
 */

import { action } from "../_generated/server";
import { v } from "convex/values";
import {
  openRouterJSONSchema,
  OPENROUTER_MODEL,
  openRouterKeywordWebResearch,
  OpenRouterWebSearchContext,
} from "../utils/openrouter";

export const testKeywordExpansion = action({
  args: {
    seedKeywords: v.array(v.string()),
    businessDescription: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    console.log("🧪 Testing keyword expansion with seeds:", args.seedKeywords);

    // Step 1: Fetch web research context
    const webSearchContext = await fetchKeywordWebContext(
      args.seedKeywords,
      args.businessDescription
    );

    console.log("📊 Web research context:", webSearchContext);

    // Step 2: Rewrite keywords with high intent
    const rewriteResult = await rewriteKeywordsHighIntent(
      args.seedKeywords,
      args.businessDescription,
      webSearchContext
    );

    console.log("✨ Keyword rewrite result:", rewriteResult);

    return {
      seedKeywords: args.seedKeywords,
      webSearchContext,
      rewriteResult,
      finalKeywords: rewriteResult.success
        ? rewriteResult.items.map(item => item.rewritten)
        : args.seedKeywords,
    };
  },
});

async function fetchKeywordWebContext(
  keywords: string[],
  businessDescription?: string | null
): Promise<OpenRouterWebSearchContext | null> {
  const trimmed = keywords
    .map((kw) => kw?.trim())
    .filter((kw): kw is string => !!kw && kw.length > 0);

  if (trimmed.length === 0) {
    return null;
  }

  const limited = trimmed.slice(0, 12);

  console.log(`🌐 Researching live context for ${limited.length} seed terms`);

  try {
    const research = await openRouterKeywordWebResearch(limited, businessDescription);

    if (!research.ok || !research.context || research.context.insights.length === 0) {
      console.log("⚠️ Web search returned no actionable insights");
      return null;
    }

    console.log("✅ Web search context captured");
    return research.context;
  } catch (error) {
    console.error("❌ Web search error:", error);
    return null;
  }
}

async function rewriteKeywordsHighIntent(
  keywords: string[],
  businessDescription?: string | null,
  webSearchContext?: OpenRouterWebSearchContext | null
): Promise<{
  success: boolean;
  items: { original: string; rewritten: string }[];
  cost?: number;
  error?: string;
}> {
  if (keywords.length === 0) {
    return { success: true, items: [] };
  }

  const system = "You are a keyword intent rewriter. You must respond with valid JSON only. Stay focused on the exact keywords provided - do NOT invent new topics or categories.";

  const businessContext = businessDescription?.trim()
    ? `\n\nBusiness Context: ${businessDescription.trim()}\n`
    : "";

  const insightsList =
    webSearchContext?.insights?.length
      ? webSearchContext.insights.slice(0, 8).map((item) => `- ${item}`).join("\n")
      : "";

  const webResearchBlock = webSearchContext && insightsList
    ? `\n\nWeb Research Summary:\n${webSearchContext.summary}\n\nKey Findings:\n${insightsList}\n`
    : "";

  const prompt = `Your task: Rewrite the provided seed keywords into high-intent search queries that people use when looking for Reddit discussions, reviews, and opinions.

🚨 CRITICAL RULES:
1. ONLY expand on the EXACT seed keywords provided below
2. DO NOT introduce new topics, categories, or concepts not present in the seeds
3. Every rewritten keyword MUST be a direct variation of one of the seed keywords
4. If a seed keyword is "claude code", all expansions must be about "claude code" specifically
5. DO NOT add generic AI/tech keywords unless they directly relate to the seed keywords

ALLOWED EXPANSION PATTERNS (apply to each seed keyword):
- Add intent modifiers: "best [keyword]", "[keyword] review", "[keyword] worth it"
- Add comparison: "[keyword] vs [competitor from web research]", "[keyword] alternative"
- Add use cases: "[keyword] for [specific use case from web research]"
- Add problem-solving: "[keyword] issues", "how to use [keyword]", "[keyword] not working"
- Add year: "[keyword] 2025"

TARGET OUTPUT SIZE: 30-50 total keywords (10-15 per seed keyword on average)

${businessContext}${webResearchBlock}

SEED KEYWORDS TO EXPAND: ${keywords.join(", ")}

Return JSON with this exact structure:
{
  "keywords": [
    {"original": "seed keyword 1", "rewritten": "best seed keyword 1"},
    {"original": "seed keyword 1", "rewritten": "seed keyword 1 review 2025"},
    {"original": "seed keyword 2", "rewritten": "seed keyword 2 vs competitor"}
  ]
}

REMEMBER: Every "rewritten" value must contain the words from its "original" value. Stay focused on the seeds provided.`;

  const schema = {
    type: "object",
    additionalProperties: false,
    required: ["keywords"],
    properties: {
      keywords: {
        type: "array",
        minItems: 1,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["original", "rewritten"],
          properties: {
            original: { type: "string" },
            rewritten: { type: "string" },
          },
        },
      },
    },
  };

  try {
    // Use Claude Sonnet 4.5 with :online for web search, no temperature for deterministic output
    const response = await openRouterJSONSchema(
      system,
      prompt,
      schema,
      "high_intent_keywords",
      "anthropic/claude-sonnet-4.5:online"
    );

    if (!response.ok || !response.content) {
      return {
        success: false,
        items: [],
        error: response.error || "OpenRouter returned an empty response",
      };
    }

    // Strip markdown code fences if present
    let cleanedContent = response.content.trim();
    if (cleanedContent.startsWith("```")) {
      cleanedContent = cleanedContent.replace(/^```(?:json)?\s*\n/, "").replace(/\n```\s*$/, "");
    }

    const parsed = JSON.parse(cleanedContent);
    const items: { original: string; rewritten: string }[] = Array.isArray(parsed?.keywords)
      ? parsed.keywords.filter((item: any) => item && typeof item.original === "string" && typeof item.rewritten === "string")
      : [];

    if (items.length === 0) {
      return {
        success: false,
        items: [],
        error: "OpenRouter returned no keywords",
      };
    }

    return {
      success: true,
      items,
      cost: response.cost,
    };
  } catch (error) {
    return {
      success: false,
      items: [],
      error: error instanceof Error ? error.message : "Failed to parse OpenRouter response",
    };
  }
}

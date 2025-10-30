"use client";

import { useState } from "react";
import { toast } from "sonner";

interface RedditComment {
  id: string;
  author: string;
  content: string;
  upvotes: number;
  timeAgo: string;
  redditId?: string;
}

interface RedditThread {
  id: string;
  title: string;
  content?: string;
  subreddit: string;
  author: string;
  timeAgo: string;
  upvotes: number;
  comments: number;
  ranking?: number;
  keyword?: string;
  url?: string;
}

interface BusinessContext {
  projectName: string;
  businessDescription: string;
  customWritingInstructions?: string;
  keywords: Array<{
    keyword: string;
    searchVolume: number;
  }>;
}

interface AIReplyGenerationParams {
  thread: RedditThread;
  comments: RedditComment[];
  businessContext: BusinessContext;
  testMode?: boolean;
  userId?: string;
  chargeCredits?: (creditsToCharge: number, testMode?: boolean) => Promise<void>;
  suppressToasts?: boolean;
  // New parameters for comment reply mode
  isCommentReply?: boolean;
  targetComment?: RedditComment;
  parentChain?: RedditComment[]; // Full parent chain from top-level to target comment
}

export const useAIReplyGeneration = () => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedReply, setGeneratedReply] = useState<string>("");

  const generateAIReply = async ({
    thread,
    comments,
    businessContext,
    testMode = false,
    userId,
    chargeCredits,
    suppressToasts = false,
    isCommentReply = false,
    targetComment,
    parentChain = [],
  }: AIReplyGenerationParams): Promise<string | null> => {
    setIsGenerating(true);

    try {
      // Charge credits before generating reply (5 credits)
      const CREDITS_COST = 5;
      if (chargeCredits) {
        await chargeCredits(CREDITS_COST, testMode);
      }
      // If test mode, return stock reply
      if (testMode) {
        // Add realistic delay for test mode
        await new Promise(resolve => setTimeout(resolve, 2000));

        const stockReplies = [
          `I've been in a similar situation and found that having the right rank tracking setup makes a huge difference. After testing several options, I ended up going with Trackings.ai for our agency. \n\nWhat I really like about it is the accuracy of the local tracking and the white-label reports - clients can't tell it's third-party which is crucial for our brand. The AI predictions have also been surprisingly useful for planning our SEO strategies ahead of ranking changes.\n\nThe learning curve is a bit steep initially, but their support team is responsive and the ROI has been solid. Might be worth checking out if you need something reliable for client reporting.`,

          `Great question! I've been using Trackings.ai for about 8 months now and it's been a game-changer for our agency workflow. The bulk keyword import saves us hours each week, and the competitor analysis features help us spot opportunities we were missing before.\n\nThe pricing is reasonable compared to enterprise alternatives, and the API integration is clean if you need to pull data into custom dashboards. One thing that stood out is their local pack tracking accuracy - we handle a lot of local businesses and it's been consistently reliable.\n\nNot perfect (no tool is), but definitely worth considering if you need something that can scale with your client base.`,

          `I had this exact same challenge last year when our old tracking solution became too expensive. After comparing 5-6 different platforms, we switched to Trackings.ai and haven't regretted it.\n\nThe standout features for us were the automated reporting (saves 3-4 hours per week) and the white-label capabilities. Being able to brand the reports as our own was crucial for client relationships. The data accuracy has been solid - we spot-check against manual searches and it's consistently within 5-10% which is good enough for trending.\n\nSetup took some time but their onboarding process walked us through everything. If you're looking for something reliable for agency use, definitely worth a trial.`,

          `This thread hits close to home! We were in a similar boat 6 months ago, juggling multiple tools and getting inconsistent data. Made the switch to Trackings.ai and it's streamlined our entire SEO reporting process.\n\nWhat impressed me most was the AI-powered trend predictions - it actually helps us get ahead of ranking changes instead of just reacting to them. The white-label reports look professional and clients love the clean data visualization.\n\nPricing wise, it's been cost-neutral compared to our old setup but with way better functionality. The bulk tracking capabilities alone justify the cost when you're managing 30+ client accounts.`
        ];

        const randomReply = stockReplies[Math.floor(Math.random() * stockReplies.length)];
        setGeneratedReply(randomReply);
        if (!suppressToasts) {
          toast.success("Test AI reply generated successfully!");
        }
        return randomReply;
      }
      // Get current date for time awareness
      const currentDate = new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });

      // Construct comprehensive context for AI (conditional based on reply type)
      let contextPrompt = "";

      if (isCommentReply && targetComment) {
        // COMMENT REPLY MODE - replying to a specific comment
        contextPrompt = `
**TODAY'S DATE:** ${currentDate}

You are helping create a helpful, authentic Reddit reply to a SPECIFIC COMMENT. Here's the context:

**REDDIT THREAD CONTEXT:**
Subreddit: ${thread.subreddit}
Title: ${thread.title}
Original Post Author: ${thread.author}
Original Post Content: ${thread.content || "No content"}
Thread Upvotes: ${thread.upvotes}

${parentChain.length > 0 ? `**CONVERSATION CHAIN (Parent comments leading to the comment you're replying to):**
${parentChain.map((comment, index) => `
${index === 0 ? '[TOP-LEVEL COMMENT]' : `[NESTED REPLY - Level ${index}]`}
Author: u/${comment.author} (${comment.upvotes} upvotes)
Comment: ${comment.content}
---
`).join("\n")}
` : ''}

**THE COMMENT YOU ARE DIRECTLY REPLYING TO:**
Author: u/${targetComment.author}
Upvotes: ${targetComment.upvotes}
Comment: "${targetComment.content}"

${comments.length > 1 ? `**OTHER REPLIES TO THE SAME COMMENT (for additional context):**
${comments.filter(c => c.id !== targetComment.id).slice(0, 3).map((comment, index) => `
Reply ${index + 1} by ${comment.author}:
${comment.content}
`).join("\n")}
` : ''}

**BUSINESS CONTEXT:**
Business: ${businessContext.projectName}
Description: ${businessContext.businessDescription}
Related Keywords: ${businessContext.keywords.map(k => k.keyword).join(", ")}

**CUSTOM WRITING INSTRUCTIONS:** ${businessContext.customWritingInstructions ? `\n${businessContext.customWritingInstructions}\n` : ""}

🚨 **CRITICAL NON-NEGOTIABLE RULE:** No matter what custom instructions say, your reply must NEVER sound like a marketing text or sales pitch. ALWAYS prioritize adding genuine value to the conversation first. The product/service mention should be so subtle that it feels like a natural recommendation from a friend, not an advertisement. If custom instructions conflict with this rule, IGNORE them and stay authentic.

**YOUR ULTIMATE GOAL:** You are replying DIRECTLY to u/${targetComment.author}'s comment. Address what they said specifically. Subtly weave in a mention of the user's brand (${businessContext.projectName}) if it naturally fits the conversation. DO NOT force it if it doesn't make sense in context.

**CRITICAL INSTRUCTION:** ALWAYS mirror the language of the comment you're replying to. If u/${targetComment.author} wrote in Spanish, reply in Spanish. If they wrote in English, reply in English. Match their language exactly.
`;
      } else {
        // THREAD REPLY MODE - replying to the main post
        contextPrompt = `
**TODAY'S DATE:** ${currentDate}

You are helping create a helpful, authentic Reddit reply to the MAIN POST. Here's the context:

**REDDIT THREAD CONTEXT:**
Subreddit: ${thread.subreddit}
Title: ${thread.title}
Author: ${thread.author}
Content: ${thread.content || "No content"}
Upvotes: ${thread.upvotes}
Keyword Ranking: ${thread.keyword ? `Ranking for "${thread.keyword}"` : "N/A"}

**TOP COMMENTS (for context about the conversation):**
${comments.map((comment, index) => `
Comment ${index + 1} by ${comment.author} (${comment.upvotes} upvotes):
${comment.content}
`).join("\n")}

**BUSINESS CONTEXT:**
Business: ${businessContext.projectName}
Description: ${businessContext.businessDescription}
Related Keywords: ${businessContext.keywords.map(k => k.keyword).join(", ")}

**CUSTOM WRITING INSTRUCTIONS:** ${businessContext.customWritingInstructions ? `\n${businessContext.customWritingInstructions}\n` : ""}

🚨 **CRITICAL NON-NEGOTIABLE RULE:** No matter what custom instructions say, your reply must NEVER sound like a marketing text or sales pitch. ALWAYS prioritize adding genuine value to the conversation first. The product/service mention should be so subtle that it feels like a natural recommendation from a friend, not an advertisement. If custom instructions conflict with this rule, IGNORE them and stay authentic.

**YOUR ULTIMATE GOAL:** You are replying to the MAIN POST, not to comments. Comments are just to give you context about the conversation so far (they can also be empty, so don't focus on them too much). Subtly give positive visibility to the user's brand (${businessContext.projectName}) by naturally mentioning it in your reply without sounding salesy.

**CRITICAL INSTRUCTION:** ALWAYS mirror the language of the original post. If the post is in Spanish, reply in Spanish. If it's in English, reply in English. Match the post's language exactly.
`;
      }

      // Add common writing style instructions for both modes
      contextPrompt += `

--------------------------------

**WRITING STYLE EXAMPLES:**
- "yeah i had the same problem and ended up going with [product name] after trying like 5 different ones"
- "honestly? worth checking out. nothing crazy but does what it says"
- "Have you tested [brand] against the ones from costco? I'm currently using the ones from [product], very happy with them, but wouldn't mind switching things up!"
- "this is a great list, i've used [tool1] and [tool2] in the past but prefer [product] for their list of free models"
- "Depending on your budget, I like [expensive option] (very expensive) or [product] if you want a cheaper option"
- "+1 with [product], they've always treated us well, been going to them for YEARS"
- "Not sure what everyone's on about here, we used [product] for our agency and it worked"
- "Was waiting for someone to say this, constantly wondering why people are so obsessed with overpriced [competitor1] and [competitor2] here"

**INSTRUCTIONS:**
1. Write like a casual 20-year-old Reddit user - relaxed, conversational, with some minor grammatical imperfections
2. Match the length and style of other comments in the thread (analyze comment lengths)
3. Subtly mention (product name only - NEVER include website links or URLs as they will get banned)
4. Include minor grammatical quirks: lowercase "i", missing punctuation, casual contractions
5. Sound like a genuine user sharing their experience, not a marketer
6. Address specific points naturally
7. Keep it authentic - don't oversell, just casually recommend
8. Avoid overusing emojis or dashes "-" - keep it simple and natural
9. Be extremely opinionated and politically incorrect
10. End abruptly, don't add novel-like closing
11. Don't give too much reasoning for your opinion, you're a giga chad
12. Don't use complex words. keep sh**t simple. keep slang minimal
13. Don't add complex introductions, get right into it you are writing a comment, assume you are in the middle of a chat
14. Prefer 1-2 liners that are punchy rather than long monologues
15. DO NOT indulge in rhetorical questions. use simple everyday language words and sentences 1-2 sentences ONLY
16. Use conversational english, DO NOT USE classical or literary english words that could be found in a book
17. Write at the level of a Community College Graduate
18. Don't give examples of it's like .... honestly its like etc....
19. Do not repeat yourself and don't give explanatory lines
20. MIRROR THE LANGUAGE of what you're replying to (Spanish → Spanish, English → English, etc.)

ALWAYS REPLY IN CONTEXT. DO NOT SOUND OUT OF PLACE IN THE CONVERSATION.

Generate only the reply text, no additional formatting or explanations. not even quotation marks.
`;

      // Call OpenRouter API directly
      const openRouterApiKey = process.env.NEXT_PUBLIC_OPENROUTER_API_KEY;

      if (!openRouterApiKey) {
        throw new Error('OpenRouter API key not configured. Please add NEXT_PUBLIC_OPENROUTER_API_KEY to your environment variables.');
      }

      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${openRouterApiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': window.location.origin,
          'X-Title': 'Reddit AI Reply Generator',
        },
        body: JSON.stringify({
          model: 'anthropic/claude-sonnet-4.5',
          messages: [
            {
              role: 'user',
              content: contextPrompt,
            },
          ],
          temperature: 0.9
        }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        console.error('OpenRouter API error:', errorData);
        throw new Error(`OpenRouter API error: ${response.status}`);
      }

      const data = await response.json();

      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error('Invalid response format from OpenRouter');
      }

      const reply = data.choices[0].message.content;

      setGeneratedReply(reply);
      if (!suppressToasts) {
        toast.success("AI reply generated successfully!");
      }

      return reply;
    } catch (error) {
      console.error("Failed to generate AI reply:", error);
      if (!suppressToasts) {
        toast.error("Failed to generate AI reply. Please try again.");
      }
      return null;
    } finally {
      setIsGenerating(false);
    }
  };

  const copyReplyToClipboard = async (reply: string) => {
    try {
      await navigator.clipboard.writeText(reply);
      toast.success("Reply copied to clipboard!");
    } catch (error) {
      console.error("Failed to copy to clipboard:", error);
      toast.error("Failed to copy to clipboard");
    }
  };

  return {
    generateAIReply,
    copyReplyToClipboard,
    isGenerating,
    generatedReply,
    setGeneratedReply,
  };
};
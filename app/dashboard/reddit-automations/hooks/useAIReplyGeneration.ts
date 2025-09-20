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
}

export const useAIReplyGeneration = () => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedReply, setGeneratedReply] = useState<string>("");

  const generateAIReply = async ({
    thread,
    comments,
    businessContext,
    testMode = false,
  }: AIReplyGenerationParams): Promise<string | null> => {
    setIsGenerating(true);

    try {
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
        toast.success("Test AI reply generated successfully!");
        return randomReply;
      }
      // Construct comprehensive context for AI
      const contextPrompt = `
You are helping create a helpful, authentic Reddit reply. Here's the context:

**REDDIT THREAD CONTEXT:**
Subreddit: ${thread.subreddit}
Title: ${thread.title}
Author: ${thread.author}
Content: ${thread.content || "No content"}
Upvotes: ${thread.upvotes}
Keyword Ranking: ${thread.keyword ? `Ranking for "${thread.keyword}"` : "N/A"}

**TOP COMMENTS:**
${comments.map((comment, index) => `
Comment ${index + 1} by ${comment.author} (${comment.upvotes} upvotes):
${comment.content}
`).join("\n")}

**BUSINESS CONTEXT:**
Business: ${businessContext.projectName}
Description: ${businessContext.businessDescription}
Related Keywords: ${businessContext.keywords.map(k => k.keyword).join(", ")}

**INSTRUCTIONS:**
1. Write a helpful, authentic Reddit reply that naturally contributes to the discussion
2. Subtly mention "${businessContext.projectName}" as a relevant solution WITHOUT including any website links
3. Keep the tone conversational and Reddit-appropriate (not overly promotional)
4. Address the specific points raised in the thread and comments
5. Provide genuine value while naturally referencing the product
6. Avoid obvious marketing language - make it sound like a genuine recommendation from a user
7. Keep the reply concise but informative (2-4 paragraphs max)

Generate only the reply text, no additional formatting or explanations.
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
          model: 'anthropic/claude-3.5-sonnet',
          messages: [
            {
              role: 'user',
              content: contextPrompt,
            },
          ],
          max_tokens: 500,
          temperature: 0.7,
          top_p: 0.9,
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
      toast.success("AI reply generated successfully!");

      return reply;
    } catch (error) {
      console.error("Failed to generate AI reply:", error);
      toast.error("Failed to generate AI reply. Please try again.");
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
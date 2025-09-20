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
}

export const useAIReplyGeneration = () => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedReply, setGeneratedReply] = useState<string>("");

  const generateAIReply = async ({
    thread,
    comments,
    businessContext,
  }: AIReplyGenerationParams): Promise<string | null> => {
    setIsGenerating(true);

    try {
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
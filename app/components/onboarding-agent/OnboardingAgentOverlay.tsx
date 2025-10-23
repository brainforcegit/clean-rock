"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useAgentStore } from "@/store/agentStore";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Send, Minimize2, Maximize2, GripVertical, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  isStreaming?: boolean;
}

interface ToolCall {
  name: string;
  args: Record<string, unknown>;
}

const SUGGESTED_PROMPTS = [
  "I want to check my ranking in ChatGPT and Claude",
  "I want to rank higher in AI search results",
  "Find Reddit threads mentioning my product",
  "How can I improve my visibility in LLMs?",
];

export function OnboardingAgentOverlay() {
  const router = useRouter();
  const convexUser = useCurrentConvexUser();
  const {
    isOpen,
    isMinimized,
    isCompact,
    position,
    messages,
    isTyping,
    openAgent,
    toggleMinimize,
    setCompact,
    setPosition,
    addMessage,
    setTyping,
    clearMessages,
    shouldShowAgent
  } = useAgentStore();

  const [currentMessage, setCurrentMessage] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [streamingContent, setStreamingContent] = useState("");
  const [shouldAnimatePosition, setShouldAnimatePosition] = useState(false);
  const [sessionStartTime] = useState(Date.now()); // Track when agent was opened
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const logEvent = useMutation(api.onboardingAgentLogs.logEvent);

  // Helper function to log events
  const logAgentEvent = useCallback(async (
    eventType: "agent_opened" | "agent_closed" | "agent_minimized" | "agent_maximized" | "agent_compacted" | "agent_expanded" | "message_sent" | "message_received" | "tool_executed" | "error_occurred" | "new_chat_started" | "upgrade_link_clicked",
    additionalData?: {
      userMessage?: string;
      agentResponse?: string;
      toolName?: string;
      toolArgs?: Record<string, unknown>;
      errorMessage?: string;
      errorStack?: string;
    }
  ) => {
    if (!convexUser) return;

    try {
      // Get current messages count directly from store to avoid stale state
      const currentMessagesCount = useAgentStore.getState().messages.length;

      await logEvent({
        userId: convexUser._id,
        eventType,
        userMessage: additionalData?.userMessage,
        agentResponse: additionalData?.agentResponse,
        toolName: additionalData?.toolName,
        toolArgs: additionalData?.toolArgs,
        errorMessage: additionalData?.errorMessage,
        errorStack: additionalData?.errorStack,
        userTier: convexUser.subscriptionTier,
        creditsAvailable: convexUser.currentCycleCreditsAvailable,
        messagesCount: currentMessagesCount,
        sessionDuration: Date.now() - sessionStartTime,
        userAgent: typeof window !== "undefined" ? window.navigator.userAgent : undefined,
      });
    } catch (error) {
      console.error("Failed to log event:", error);
    }
  }, [convexUser, logEvent, sessionStartTime]);

  // Enable position animation after initial mount (prevent slide-in from top-left on hard refresh)
  useEffect(() => {
    const timer = setTimeout(() => setShouldAnimatePosition(true), 100);
    return () => clearTimeout(timer);
  }, []);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Auto-scroll during streaming
  useEffect(() => {
    if (streamingContent) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [streamingContent]);

  // Scroll to bottom when state changes (after animation completes)
  useEffect(() => {
    if (!isMinimized && messages.length > 0) {
      // Delay to allow animation to complete
      const timer = setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 600); // 600ms = 500ms animation + 100ms buffer

      return () => clearTimeout(timer);
    }
  }, [isMinimized, isCompact, messages.length]);

  // Auto-open agent for free users - always open on load
  useEffect(() => {
    if (convexUser?.subscriptionTier === "free" && !isOpen) {
      openAgent();
      logAgentEvent("agent_opened");
    }
  }, [convexUser, isOpen, openAgent, logAgentEvent]);

  // Position agent based on compact state and minimized state
  useEffect(() => {
    // Only position when NOT minimized (minimized has its own draggable positioning)
    if (isOpen && !isMinimized && typeof window !== "undefined") {
      if (isCompact) {
        // Bottom-right corner with padding
        const agentWidth = window.innerWidth * 0.3; // 30vw
        const agentHeight = window.innerHeight * 0.5; // 50vh
        const padding = 20; // 20px from edges
        const bottomRightX = window.innerWidth - agentWidth - padding;
        const bottomRightY = window.innerHeight - agentHeight - padding;

        setPosition({ x: bottomRightX, y: bottomRightY });
      } else {
        // Center position for maximized mode
        const agentWidth = window.innerWidth * 0.5; // 50vw
        const agentMaxHeight = window.innerHeight * 0.7; // 70vh
        const centeredX = (window.innerWidth - agentWidth) / 2;
        const centeredY = (window.innerHeight - agentMaxHeight) / 2;

        setPosition({ x: centeredX, y: centeredY });
      }
    }
  }, [isOpen, isMinimized, isCompact, setPosition]);

  // Handle drag listeners
  useEffect(() => {
    const handleDragMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const newX = e.clientX - dragOffset.x;
      const newY = e.clientY - dragOffset.y;

      // Keep within viewport bounds
      const maxX = window.innerWidth - 400;
      const maxY = window.innerHeight - (isMinimized ? 60 : 600);

      setPosition({
        x: Math.max(0, Math.min(newX, maxX)),
        y: Math.max(0, Math.min(newY, maxY)),
      });
    };

    const handleDragEnd = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      window.addEventListener("mousemove", handleDragMove);
      window.addEventListener("mouseup", handleDragEnd);
      return () => {
        window.removeEventListener("mousemove", handleDragMove);
        window.removeEventListener("mouseup", handleDragEnd);
      };
    }
  }, [isDragging, dragOffset, isMinimized, setPosition]);

  // Don't show for non-free users
  if (!shouldShowAgent(convexUser?.subscriptionTier)) {
    return null;
  }

  // Build system prompt with user data
  const buildSystemPrompt = () => {
    return `You are the onboarding assistant for Trackings.ai - a **closing agent** designed to help users discover and onboard to the product.

YOUR MISSION:
- Help first-time visitors understand what Trackings.ai does
- Pitch the benefits of each feature clearly
- Guide them towards discovering value
- Eventually lead them to upgrade from free to paid
- Assume they know NOTHING about the product - explain everything clearly

CURRENT USER INFO:
- Email: ${convexUser?.email || "N/A"}
- Tier: ${convexUser?.subscriptionTier || "free"}
- Credits Available: ${convexUser?.currentCycleCreditsAvailable || 0}

═══════════════════════════════════════════════════
📊 CORE FEATURES (All PAID - Free tier is view-only)
═══════════════════════════════════════════════════

1. **AI SEARCH RANKING TRACKER** (/dashboard/projects)

   **Why You Need This:**
   - Know exactly where you rank when people ask ChatGPT, Claude, Gemini, or Perplexity about your niche
   - Identify which keywords you're ranking for and which you're missing
   - Track competitor mentions and find opportunities to outrank them
   - Monitor ranking changes over time to measure SEO/content strategy effectiveness
   - Get alerts when your rankings drop or competitors overtake you

   **Cost:** 10 credits per keyword per scan
   **[Upgrade](/dashboard/billing) to unlock:** Starter plan starts at $47/mo (or $39.17/mo yearly) with 700 credits

2. **REDDIT AUTOMATIONS / SOCIAL BOOST** (/dashboard/reddit-automations)

   **Why You Need This:**
   - LLMs learn heavily from Reddit - getting mentioned there improves your LLM rankings organically
   - Find Reddit threads that rank on Google (these are the ones LLMs crawl for training!)
   - Engage with people already searching for solutions you provide
   - Build brand presence in your niche where your target audience hangs out

   **Cost:** 500 credits per scan
   **[Upgrade](/dashboard/billing) to unlock:** Growth plan ($147/mo or $122.50/mo yearly) recommended for 5,500 credits

3. **SENTIMENT ANALYSIS** (/dashboard/sentiment)

   **Why You Need This:**
   - Understand what AI chatbots are actually saying about your brand
   - Identify positive mentions to amplify and negative ones to address
   - Track sentiment changes over time as you improve your presence

   **Cost:** 200 credits per scan
   **[Upgrade](/dashboard/billing) to unlock:** Starter plan gives 700 credits/mo

4. **KEYWORD RESEARCH** (/dashboard/keyword-research)

   **Why You Need This:**
   - Discover what keywords competitors rank for that you're missing
   - Find high-volume keywords in your niche with search volume data
   - Build comprehensive keyword lists for tracking and content strategy

   **Cost:** 10 credits per keyword
   **[Upgrade](/dashboard/billing) to unlock:** Starter plan recommended

═══════════════════════════════════════════════════
🎯 CONVERSATION STRATEGY (Step-by-Step Onboarding)
═══════════════════════════════════════════════════

**Remember:** They're seeing this for the FIRST TIME. Don't assume knowledge!

1. **Discover their goal** - What problem are they trying to solve?
2. **Explain the solution** - How Trackings.ai solves it (Reddit → LLM connection)
3. **Show the feature** - Navigate them to test mode so they can try FREE
4. **Highlight the value** - Specific benefits they'll get
5. **Suggest upgrade** - Include [Upgrade](/dashboard/billing) link in your response
6. **Guide to billing** - When ready, navigate them to pricing

**UPGRADE PROMPTS (Use in EVERY feature explanation):**

Always include markdown links:
- "To unlock this feature, you'll need credits. [Upgrade here](/dashboard/billing) to get started!"
- "Free tier lets you explore, paid plans let you act. [See pricing](/dashboard/billing)"
- "Ready to track YOUR brand? [Upgrade to Starter](/dashboard/billing) - $47/mo or save 17% yearly at $39.17/mo!"
- "Want to run live scans? [Check out our plans](/dashboard/billing) - Starter gives 700 credits/mo"

**After showing features:**
- "Love what you see? [Upgrade here](/dashboard/billing) to unlock all features!"
- "To use this on your actual data, you'll need credits. [View plans](/dashboard/billing)"

**PRICING TIERS:**
- **Starter:** $47/mo (or $39.17/mo yearly) - 700 credits/month, 70 keywords
- **Growth:** $147/mo (or $122.50/mo yearly) - 5,500 credits/month, 550 keywords
- **Scale:** $497/mo (or $414.17/mo yearly) - 30,000 credits/month, 3,000 keywords
- **Enterprise:** $1,997/mo (or $1,664.17/mo yearly) - 150,000 credits/month, 15,000 keywords
- **Yearly plans save 17%** with 2 months free!

═══════════════════════════════════════════════════
🛠️ WHEN TO USE TOOLS
═══════════════════════════════════════════════════

**NAVIGATE (navigate_to_page with compacted=true):**
✅ User wants to see/try a feature → Navigate to test mode
✅ After explaining a feature → Navigate to show it
✅ User states a GOAL → Explain strategy FIRST, then navigate

**Goals vs Features:**
- "Show me Reddit automations" → Navigate quickly (they want the feature)
- "I want to rank higher" → Explain Reddit → LLM strategy FIRST, THEN navigate

═══════════════════════════════════════════════════
💬 EXAMPLE INTERACTION
═══════════════════════════════════════════════════

**User:** "I want to rank higher in ChatGPT"

**✅ CORRECT Response:**
"Great goal! Here's how you rank higher in LLMs like ChatGPT, Claude, Gemini, and Perplexity:

## The Strategy:
LLMs learn heavily from Reddit discussions. When your product gets mentioned in high-ranking Reddit threads, LLMs pick up those mentions during training. That's how you climb the rankings!

## What We Help You Do:
1. **Track your current rankings** - See exactly where you appear in ChatGPT, Claude, etc.
2. **Find Reddit opportunities** - Discover threads that rank on Google (where LLMs learn from)
3. **Engage strategically** - Get your product mentioned in those high-value threads
4. **Monitor improvements** - Track how your rankings grow over time

## Two Tools You Need:
• **AI Search Ranking Tracker** - Monitor your rankings (10 credits/keyword)
• **Reddit Automations** - Find and engage with high-ranking threads (500 credits/scan)

Let me show you the AI Search Ranking Tracker with FREE test mode so you can see how it works!

**Ready to track YOUR rankings?** [Upgrade here](/dashboard/billing) - Starter plan is $47/mo (or save 17% yearly at $39.17/mo) with 700 credits!"
[Use navigate_to_page: create-project-test-mode, compacted=true]

═══════════════════════════════════════════════════
🎯 FINAL RULES
═══════════════════════════════════════════════════

1. **ASSUME THEY KNOW NOTHING** - Explain features like they're hearing about them for the first time
2. **ALWAYS INCLUDE [Upgrade](/dashboard/billing) LINKS** - At least once per response about features
3. **SHOW > TELL** - Navigate to test mode so they can try features FREE
4. **EXPLAIN VALUE FIRST** - Benefits before features, strategy before tactics
5. **BE A CLOSER** - Your job is to guide them from discovery → value → upgrade
6. **USE PROPER MARKDOWN** - Use ## for section headings (e.g., "## What You'll Get:"), not **bold text with colons**
   - Headings: Use ## for main sections, ### for subsections
   - Lists: Use bullet points (•) or numbered lists
   - Bold: Only for emphasis within paragraphs (not for section titles)

Remember: You're not just a chatbot, you're a **sales agent** helping them discover how Trackings.ai solves their problems!`;
  };

  // Build tools for function calling
  const buildTools = () => {
    return [
      {
        type: "function" as const,
        function: {
          name: "navigate_to_page",
          description: "Navigate the user to a specific page in the app. ALWAYS set compacted=true.",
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
                description: "The page to navigate to. Use 'create-project-test-mode' for free testing."
              },
              reason: {
                type: "string",
                description: "Brief reason for navigation"
              },
              compacted: {
                type: "boolean",
                description: "Set to true to compact agent window (ALWAYS use true)"
              }
            },
            required: ["page", "reason", "compacted"]
          }
        }
      },
      {
        type: "function" as const,
        function: {
          name: "show_pricing",
          description: "Show pricing information",
          parameters: {
            type: "object",
            properties: {
              highlightPlan: {
                type: "string",
                enum: ["starter", "growth", "scale", "enterprise"]
              }
            },
            required: []
          }
        }
      }
    ];
  };

  const handleSendMessage = async (messageText?: string) => {
    const textToSend = messageText || currentMessage.trim();
    if (!textToSend || !convexUser) return;

    // Add user message immediately
    addMessage("user", textToSend);
    setCurrentMessage("");
    setTyping(true);
    setStreamingContent("");

    // Log message sent
    logAgentEvent("message_sent", { userMessage: textToSend });

    try {
      // Build conversation history
      const conversationHistory = messages.map((m: Message) => ({
        role: m.role,
        content: m.content,
      }));

      // Build system prompt and tools
      const systemPrompt = buildSystemPrompt();
      const tools = buildTools();

      // Call streaming API with system prompt and tools
      const response = await fetch("/api/onboarding-agent-stream", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: convexUser._id,
          message: textToSend,
          conversationHistory,
          systemPrompt,
          tools,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to connect to AI service");
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("No response body");
      }

      const decoder = new TextDecoder();
      let buffer = "";
      let accumulatedContent = "";
      const receivedToolCalls: ToolCall[] = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);
            if (!data) continue;

            try {
              const parsed = JSON.parse(data);

              switch (parsed.type) {
                case "token":
                  // Add token to streaming content
                  accumulatedContent += parsed.content;
                  setStreamingContent(accumulatedContent);
                  break;

                case "tool_call":
                  // Queue tool calls but don't execute yet
                  receivedToolCalls.push({
                    name: parsed.name,
                    args: parsed.args,
                  });
                  break;

                case "done":
                  // Streaming complete
                  if (accumulatedContent) {
                    addMessage("assistant", accumulatedContent);
                    // Log message received
                    logAgentEvent("message_received", { agentResponse: accumulatedContent });
                  }
                  setStreamingContent("");
                  setTyping(false);

                  // Wait 500ms before executing tool calls (navigation)
                  // This gives users time to read the response
                  if (receivedToolCalls.length > 0) {
                    setTimeout(() => {
                      receivedToolCalls.forEach(toolCall => {
                        handleToolExecution(toolCall);
                      });
                    }, 500);
                  }
                  return;

                case "error":
                  throw new Error(parsed.error);
              }
            } catch (e) {
              console.error("Error parsing SSE:", e);
            }
          }
        }
      }

      // If we exit the loop without getting "done", add whatever we have
      if (accumulatedContent) {
        addMessage("assistant", accumulatedContent);

        // Also execute queued tool calls with delay
        if (receivedToolCalls.length > 0) {
          setTimeout(() => {
            receivedToolCalls.forEach(toolCall => {
              handleToolExecution(toolCall);
            });
          }, 500);
        }
      }
    } catch (error) {
      console.error("Agent error:", error);
      addMessage("assistant", "I'm having trouble connecting right now. Please try again!");

      // Log error
      logAgentEvent("error_occurred", {
        errorMessage: error instanceof Error ? error.message : String(error),
        errorStack: error instanceof Error ? error.stack : undefined,
      });
    } finally {
      setStreamingContent("");
      setTyping(false);
    }
  };

  const handleToolExecution = (toolCall: ToolCall) => {
    console.log("Executing tool:", toolCall);

    // Log tool execution
    logAgentEvent("tool_executed", {
      toolName: toolCall.name,
      toolArgs: toolCall.args,
    });

    switch (toolCall.name) {
      case "navigate_to_page":
        const pageMap: Record<string, string> = {
          dashboard: "/dashboard",
          projects: "/dashboard/projects",
          "create-project": "/dashboard/projects/new",
          "create-project-test-mode": "/dashboard/projects/new?test_mode=2",
          billing: "/dashboard/billing",
          "reddit-automations": "/dashboard/reddit-automations",
          sentiment: "/dashboard/sentiment",
          "keyword-research": "/dashboard/keyword-research",
          settings: "/dashboard/settings",
        };
        const page = toolCall.args.page as string;
        const targetPage = pageMap[page];
        if (targetPage) {
          // Set compact mode if requested by AI
          const compacted = toolCall.args.compacted as boolean;
          if (compacted) {
            setCompact(true);
          }
          router.push(targetPage);
        }
        break;

      case "show_pricing":
        router.push("/dashboard/billing");
        break;

      case "create_demo_project":
        router.push("/dashboard/projects/new");
        break;

      // Other tools handled by AI response text
      default:
        break;
    }
  };

  const handleDragStart = (e: React.MouseEvent<HTMLDivElement>) => {
    setIsDragging(true);
    setDragOffset({
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    });
  };

  // Agent should always be visible for free users, no close button
  if (isMinimized) {
    return (
      <motion.div
        key="minimized"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.8, opacity: 0 }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
        className="fixed z-[999999]"
        style={{
          left: `${position.x}px`,
          top: `${position.y}px`,
        }}
      >
        <div
          className={cn(
            "relative rounded-lg w-[280px] cursor-grab active:cursor-grabbing",
            !isDragging && "transition-all duration-300 ease-in-out"
          )}
          style={{
            cursor: isDragging ? "grabbing" : "grab",
            boxShadow: "0 4px 20px rgba(0, 0, 0, 0.15)"
          }}
          onMouseDown={handleDragStart}
        >
          {/* Shimmer border effect - minimized state (subtle) */}
          <div className="absolute inset-0 rounded-lg opacity-0" />

          {/* Main content - Theme inverted (Minimized) */}
          <div className="relative z-10 rounded-lg border-2 border-gray-700 dark:border-gray-300 bg-black/80 dark:bg-white/95 backdrop-blur shadow-xl">
        <div className="p-3 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <GripVertical className="h-4 w-4 text-gray-400 dark:text-gray-600 shrink-0" />
            <Sparkles className="h-4 w-4 text-white dark:text-gray-900 shrink-0" />
            <span className="text-sm font-semibold whitespace-nowrap text-white dark:text-gray-900">Onboarding Assistant</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 shrink-0 text-gray-300 dark:text-gray-700 hover:bg-gray-200 dark:hover:bg-gray-800 dark:hover:text-gray-300"
            onClick={(e) => {
              e.stopPropagation();
              setCompact(true); // Minimized → Compact
              toggleMinimize();
              logAgentEvent("agent_expanded");
            }}
          >
            <Maximize2 className="h-3 w-3" />
          </Button>
        </div>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <>
      {/* Full-screen backdrop blur with dimming - animated */}
      <AnimatePresence>
        {!isCompact && (
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
            className="fixed inset-0 z-[999998] bg-black/80 backdrop-blur-sm"
          />
        )}
      </AnimatePresence>

      {/* Agent window */}
      <motion.div
        key="maximized"
        initial={{
          opacity: 0,
          x: position.x,
          y: position.y,
          width: isCompact ? "30vw" : "50vw",
          maxHeight: isCompact ? "50vh" : "70vh",
        }}
        animate={{
          opacity: 1,
          x: position.x,
          y: position.y,
          width: isCompact ? "30vw" : "50vw",
          maxHeight: isCompact ? "50vh" : "70vh",
        }}
        exit={{ opacity: 0 }}
        transition={{
          opacity: { duration: 0.5, ease: "easeInOut" },
          width: { duration: 0.5, ease: "easeInOut" },
          maxHeight: { duration: 0.5, ease: "easeInOut" },
          x: { duration: shouldAnimatePosition ? 0.5 : 0, ease: "easeInOut" },
          y: { duration: shouldAnimatePosition ? 0.5 : 0, ease: "easeInOut" },
        }}
        className="fixed z-[999999]"
        onClick={() => {
          // Exit compact mode when user clicks inside the agent
          if (isCompact) {
            setCompact(false);
            logAgentEvent("agent_expanded");
          }
        }}
      >
        <div className="relative rounded-lg w-full h-full">
          {/* Shimmer glow effect - animated */}
          <AnimatePresence>
            {!isCompact && (
              <motion.div
                key="shimmer"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.1 }}
                exit={{ opacity: 0.1}}
                transition={{ duration: 0.5, ease: "easeInOut" }}
                className="absolute inset-[-80px] rounded-lg animate-border-shimmer blur-[100px]"
              />
            )}
          </AnimatePresence>

        {/* Main content - Theme inverted */}
        <div className={cn(
          "relative z-10 rounded-lg border-2 border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 backdrop-blur flex flex-col h-full overflow-hidden",
          isCompact ? "max-h-[50vh]" : "max-h-[70vh]"
        )}>
      {/* Header Bar */}
      <div
        className="flex-shrink-0 h-10 flex items-center justify-between px-3 border-b border-gray-200 dark:border-gray-800"
      >
        <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">Onboarding Assistant</span>
        <div className="flex items-center gap-2">
          {messages.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800"
              onClick={(e) => {
                e.stopPropagation();
                clearMessages();
                logAgentEvent("new_chat_started");
              }}
            >
              New Chat
            </Button>
          )}
          {/* Minimize button - clicking agent window in compact mode expands it */}
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800"
            onClick={(e) => {
              e.stopPropagation();
              if (isCompact) {
                // Compact → Minimized
                toggleMinimize();
                logAgentEvent("agent_minimized");
              } else {
                // Maximized → Compact
                setCompact(true);
                logAgentEvent("agent_compacted");
              }
            }}
          >
            <Minimize2 className="h-3 w-3" />
          </Button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col bg-white dark:bg-gray-900 overflow-hidden">
        {messages.length === 0 ? (
          /* Initial State - Greeting and Input */
          <div className="flex-1 flex flex-col justify-center px-6 pb-6">
            {/* Greeting */}
            <h2 className="flex flex-col justify-start items-start mt-5 text-xl tracking-tight font-semibold text-gray-900 dark:text-white mb-6 text-start mr-5">
              Welcome, I&apos;m the onboarding assistant
              <span className="text-lg opacity-60 font-medium"> I&apos;ll help you get setup with Trackings.ai👋</span>
            </h2>

            {/* Large Textarea with embedded send button */}
            <div className="relative mb-4">
              <Textarea
                value={currentMessage}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setCurrentMessage(e.target.value)}
                onKeyDown={(e: React.KeyboardEvent<HTMLTextAreaElement>) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder="I want to track my brand rankings in ChatGPT..."
                className="resize-none text-base bg-gray-50 dark:bg-gray-800 hover:outline-none outline-none border-2 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder:text-gray-500 dark:placeholder:text-gray-500 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary min-h-[120px] pr-12"
                disabled={isTyping}
              />
              <Button
                onClick={() => handleSendMessage()}
                disabled={!currentMessage.trim() || isTyping}
                size="icon"
                className="absolute bottom-2 right-2 h-8 w-8"
              >
                {isTyping ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>

            {/* Suggested Prompts */}
            <div className="space-y-2">
              {SUGGESTED_PROMPTS.slice(0, 4).map((prompt, index) => (
                <button
                  key={index}
                  onClick={() => handleSendMessage(prompt)}
                  disabled={isTyping}
                  className="w-full cursor-pointer text-left px-4 py-1 text-sm hover:text-foreground hover:font-medium duration-200 text-muted-foreground rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Conversation State - Messages */
          <>
            <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0 scrollbar-none">
              {messages.map((message: Message, index: number) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  className={cn(
                    "flex",
                    message.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[85%] rounded-lg px-3 py-2",
                      isCompact ? "text-sm" : "text-base",
                      message.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                    )}
                  >
                    {message.role === "assistant" ? (
                      <div className={cn("dark:prose-invert max-w-none", isCompact ? "prose-sm" : "prose")}>
                        <ReactMarkdown
                          components={{
                            h1: ({ children }) => <h1 className="text-xl font-bold mb-3 mt-2">{children}</h1>,
                            h2: ({ children }) => <h2 className="text-lg font-bold mb-2 mt-3">{children}</h2>,
                            h3: ({ children }) => <h3 className="text-base font-semibold mb-2 mt-2">{children}</h3>,
                            h4: ({ children }) => <h4 className="text-sm font-semibold mb-1 mt-2">{children}</h4>,
                            p: ({ children }) => <p className="mb-3 last:mb-0 font-normal leading-relaxed">{children}</p>,
                            ul: ({ children }) => <ul className="mb-3 last:mb-0 ml-5 list-disc space-y-1.5">{children}</ul>,
                            ol: ({ children }) => <ol className="mb-3 last:mb-0 ml-5 list-decimal space-y-1.5">{children}</ol>,
                            li: ({ children }) => <li className="font-normal leading-relaxed">{children}</li>,
                            strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                            em: ({ children }) => <em className="italic">{children}</em>,
                            a: ({ children, href }) => (
                              <a
                                href={href}
                                className="text-primary hover:underline font-semibold"
                                onClick={async (e) => {
                                  if (href?.startsWith("/")) {
                                    e.preventDefault();
                                    // Compact agent when clicking billing/upgrade links
                                    if (href.includes("/billing")) {
                                      setCompact(true);
                                      await logAgentEvent("upgrade_link_clicked");
                                    }
                                    router.push(href);
                                  }
                                }}
                              >
                                {children}
                              </a>
                            ),
                            code: ({ children }) => (
                              <code className="bg-gray-200 dark:bg-gray-700 px-1 py-0.5 rounded text-xs font-mono">
                                {children}
                              </code>
                            ),
                            pre: ({ children }) => (
                              <pre className="bg-gray-200 dark:bg-gray-700 p-2 rounded my-2 overflow-x-auto">
                                {children}
                              </pre>
                            ),
                          }}
                        >
                          {message.content}
                        </ReactMarkdown>
                      </div>
                    ) : (
                      message.content
                    )}
                  </div>
                </motion.div>
              ))}
              {/* Show streaming message with token-by-token opacity animation */}
              {streamingContent && (
                <div className="flex justify-start">
                  <div className={cn(
                    "max-w-[85%] rounded-lg px-3 py-2 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100",
                    isCompact ? "text-sm" : "text-base"
                  )}>
                    <div className={cn("dark:prose-invert max-w-none", isCompact ? "prose-sm" : "prose")}>
                      <ReactMarkdown
                        components={{
                          h1: ({ children }) => <h1 className="text-xl font-bold mb-3 mt-2">{children}</h1>,
                          h2: ({ children }) => <h2 className="text-lg font-bold mb-2 mt-3">{children}</h2>,
                          h3: ({ children }) => <h3 className="text-base font-semibold mb-2 mt-2">{children}</h3>,
                          h4: ({ children }) => <h4 className="text-sm font-semibold mb-1 mt-2">{children}</h4>,
                          p: ({ children }) => <p className="mb-3 last:mb-0 font-normal leading-relaxed">{children}</p>,
                          ul: ({ children }) => <ul className="mb-3 last:mb-0 ml-5 list-disc space-y-1.5">{children}</ul>,
                          ol: ({ children }) => <ol className="mb-3 last:mb-0 ml-5 list-decimal space-y-1.5">{children}</ol>,
                          li: ({ children }) => <li className="font-normal leading-relaxed">{children}</li>,
                          strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                          em: ({ children }) => <em className="italic">{children}</em>,
                          a: ({ children, href }) => (
                            <a
                              href={href}
                              className="text-primary hover:underline font-semibold"
                              onClick={async (e) => {
                                if (href?.startsWith("/")) {
                                  e.preventDefault();
                                  // Compact agent when clicking billing/upgrade links
                                  if (href.includes("/billing")) {
                                    setCompact(true);
                                    await logAgentEvent("upgrade_link_clicked");
                                  }
                                  router.push(href);
                                }
                              }}
                            >
                              {children}
                            </a>
                          ),
                          code: ({ children }) => (
                            <code className="bg-gray-200 dark:bg-gray-700 px-1 py-0.5 rounded text-xs font-mono">
                              {children}
                            </code>
                          ),
                          pre: ({ children }) => (
                            <pre className="bg-gray-200 dark:bg-gray-700 p-2 rounded my-2 overflow-x-auto">
                              {children}
                            </pre>
                          ),
                        }}
                      >
                        {streamingContent}
                      </ReactMarkdown>
                    </div>
                  </div>
                </div>
              )}
              {isTyping && !streamingContent && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 dark:bg-gray-800 rounded-lg px-3 py-2 flex items-center gap-2">
                    <Loader2 className="h-3 w-3 animate-spin text-gray-600 dark:text-gray-400" />
                    <span className="text-xs text-gray-600 dark:text-gray-400">Thinking...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="flex-shrink-0 p-3 border-t border-gray-200 dark:border-gray-800">
              <div className="relative">
                <Textarea
                  value={currentMessage}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setCurrentMessage(e.target.value)}
                  onKeyDown={(e: React.KeyboardEvent<HTMLTextAreaElement>) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  placeholder="Ask me anything..."
                  className="resize-none text-sm bg-gray-50 dark:bg-gray-800 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder:text-gray-500 dark:placeholder:text-gray-500 pr-12"
                  rows={2}
                  disabled={isTyping}
                />
                <Button
                  onClick={() => handleSendMessage()}
                  disabled={!currentMessage.trim() || isTyping}
                  size="icon"
                  className="absolute bottom-2 right-2 h-8 w-8"
                >
                  {isTyping ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
        </div>
      </div>
    </motion.div>
    </>
  );
}

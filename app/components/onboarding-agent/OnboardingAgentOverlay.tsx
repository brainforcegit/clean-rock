"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAction } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useAgentStore } from "@/store/agentStore";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Send, Minimize2, Maximize2, X, GripVertical, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

interface ToolCall {
  name: string;
  args: any;
}

const SUGGESTED_PROMPTS = [
  "I want people to find my product when they ask ChatGPT",
  "I need to get more visibility on Reddit in my niche",
  "How can I track what AI chatbots say about my brand?",
  "I want to find keywords my competitors rank for",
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
    closeAgent,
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
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatAction = useAction(api.onboardingAgent.chat);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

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
    }
  }, [convexUser, isOpen, openAgent]);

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

  const handleSendMessage = async (messageText?: string) => {
    const textToSend = messageText || currentMessage.trim();
    if (!textToSend || !convexUser) return;

    // Add user message immediately
    addMessage("user", textToSend);
    setCurrentMessage("");
    setTyping(true);

    try {
      // Build conversation history
      const conversationHistory = messages.map((m: Message) => ({
        role: m.role,
        content: m.content,
      }));

      // Call agent
      const result = await chatAction({
        userId: convexUser._id,
        message: textToSend,
        conversationHistory,
      });

      // Handle tool calls
      if (result.toolCalls && result.toolCalls.length > 0) {
        for (const toolCall of result.toolCalls) {
          handleToolExecution(toolCall);
        }
      }

      // Add assistant response
      if (result.content) {
        addMessage("assistant", result.content);
      }
    } catch (error) {
      console.error("Agent error:", error);
      addMessage("assistant", "I'm having trouble connecting right now. Please try again!");
    } finally {
      setTyping(false);
    }
  };

  const handleToolExecution = (toolCall: ToolCall) => {
    console.log("Executing tool:", toolCall);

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
        const targetPage = pageMap[toolCall.args.page];
        if (targetPage) {
          // Set compact mode if requested by AI
          if (toolCall.args.compacted) {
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
        className="fixed z-50"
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
            <span className="text-sm font-semibold whitespace-nowrap text-white dark:text-gray-900">AI Assistant</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 shrink-0 text-gray-300 dark:text-gray-700 hover:bg-gray-200 dark:hover:bg-gray-800 dark:hover:text-gray-300"
            onClick={(e) => {
              e.stopPropagation();
              setCompact(true); // Minimized → Compact
              toggleMinimize();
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
            className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm"
          />
        )}
      </AnimatePresence>

      {/* Agent window */}
      <motion.div
        key="maximized"
        initial={{ opacity: 0, width: "50vw", maxHeight: "70vh",left: position.x, top: position.y }}
        animate={{
          opacity: 1,
          left: position.x,
          top: position.y,
          width: isCompact ? "30vw" : "50vw",
          maxHeight: isCompact ? "50vh" : "70vh",
        }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.5, ease: "easeInOut" }}
        className="fixed z-50"
        onClick={() => {
          // Exit compact mode when user clicks inside the agent
          if (isCompact) {
            setCompact(false);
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
              }}
            >
              New Chat
            </Button>
          )}
          {/* Maximize button - only shown in Compact state */}
          {isCompact && (
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800"
              onClick={(e) => {
                e.stopPropagation();
                setCompact(false); // Compact → Maximized
              }}
            >
              <Maximize2 className="h-3 w-3" />
            </Button>
          )}
          {/* Minimize button - shown in Maximized and Compact states */}
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800"
            onClick={(e) => {
              e.stopPropagation();
              if (isCompact) {
                // Compact → Minimized
                toggleMinimize();
              } else {
                // Maximized → Compact
                setCompact(true);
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
              Welcome, I'm the onboarding assistant
              <span className="text-lg opacity-60 font-medium"> I'll help you get setup with Trackings.ai👋</span>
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
            <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
              {messages.map((message: Message, index: number) => (
                <div
                  key={index}
                  className={cn(
                    "flex",
                    message.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[85%] rounded-lg px-3 py-2 text-sm",
                      message.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                    )}
                  >
                    {message.role === "assistant" ? (
                      <div className="prose prose-sm dark:prose-invert max-w-none">
                        <ReactMarkdown
                          components={{
                            p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                            ul: ({ children }) => <ul className="mb-2 last:mb-0 ml-4 list-disc">{children}</ul>,
                            ol: ({ children }) => <ol className="mb-2 last:mb-0 ml-4 list-decimal">{children}</ol>,
                            li: ({ children }) => <li className="mb-1">{children}</li>,
                            strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                            em: ({ children }) => <em className="italic">{children}</em>,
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
                </div>
              ))}
              {isTyping && (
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

"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { Loader2, Send, Sparkles, ChevronRight, Code2, CheckCircle2, XCircle, Trash2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useAction } from "convex/react";
import { api } from "../../../convex/_generated/api";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

const ADMIN_EMAILS = [
  "hassanhamza930@gmail.com",
  "hello@indexsy.com",
  "alertspeteralerts@gmail.com",
];

const STORAGE_KEY = "analytics-chat-history";

interface ExecutionLog {
  iteration: number;
  queryParams?: any;
  result?: any;
  error?: string;
}

interface Message {
  role: "user" | "assistant";
  content: string;
  executionLog?: ExecutionLog[];
}

export default function AnalyticsPage() {
  const convexUser = useCurrentConvexUser();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const analyzeData = useAction(api.aiAnalytics.analyzeData);

  // Check admin access
  const isAdmin = convexUser?.email && ADMIN_EMAILS.includes(convexUser.email);

  // Load chat history from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        console.log("Loaded from localStorage:", parsed.length, "messages");
        setMessages(parsed);
      }
    } catch (error) {
      console.error("Failed to load chat history:", error);
    }
  }, []);

  // Save chat history to localStorage whenever messages change
  useEffect(() => {
    if (messages.length === 0) return;

    try {
      // Only save user messages and assistant responses (text only, no executionLog)
      const simplifiedMessages = messages.map(msg => ({
        role: msg.role,
        content: msg.content,
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(simplifiedMessages));
      console.log("Saved to localStorage:", simplifiedMessages.length, "messages");
    } catch (error) {
      console.error("Failed to save chat history:", error);
    }
  }, [messages]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || !convexUser || loading) return;

    const userMessage: Message = { role: "user", content: input };
    setMessages((prev) => [...prev, userMessage]);
    const currentMessage = input;
    const currentHistory = messages; // Capture history before clearing
    setInput("");
    setLoading(true);

    try {
      const result = await analyzeData({
        userId: convexUser._id,
        message: currentMessage,
        conversationHistory: currentHistory.map(m => ({
          role: m.role,
          content: m.content,
        })),
      });

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: result.content,
          executionLog: result.executionLog,
        },
      ]);
    } catch (error) {
      console.error("Error:", error);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, I encountered an error. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setMessages([]);
    localStorage.removeItem(STORAGE_KEY);
  };

  // Show access denied for non-admin users
  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center min-h-[80vh] px-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto">
              <Sparkles className="w-8 h-8 text-muted-foreground" />
            </div>
            <div>
              <h2 className="text-xl font-semibold mb-2">Access Restricted</h2>
              <p className="text-sm text-muted-foreground">
                This analytics dashboard is only available to admin users.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col px-4 sm:px-6 lg:px-8 py-6">
      <div className="max-w-4xl mx-auto w-full flex flex-col h-full">
        {/* Header */}
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-foreground flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-primary" />
              AI Analytics
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Ask questions about your data in natural language
            </p>
          </div>
          {messages.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={clearChat}
              className="flex items-center gap-2"
            >
              <Trash2 className="h-4 w-4" />
              Clear Chat
            </Button>
          )}
        </div>

        {/* Chat Container */}
        <Card className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <CardContent className="flex-1 flex flex-col p-4 min-h-0 overflow-hidden">
            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto pr-4" ref={scrollRef}>
              <div className="space-y-4 pb-4">
                {messages.length === 0 && (
                  <div className="text-center py-12 text-muted-foreground">
                    <Sparkles className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p className="text-sm">
                      Start by asking a question about your data
                    </p>
                    <div className="mt-4 space-y-2 text-xs">
                      <p className="font-medium">Example queries:</p>
                      <p>"Show my top 5 Reddit projects"</p>
                      <p>"How many credits did I use this month?"</p>
                      <p>"Find threads with &gt;100 upvotes"</p>
                    </div>
                  </div>
                )}

                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex ${
                      msg.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-lg px-4 py-3 overflow-hidden ${
                        msg.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted"
                      }`}
                    >
                      {msg.role === "assistant" ? (
                        <>
                          <div className="prose prose-sm dark:prose-invert max-w-none overflow-x-auto">
                            <ReactMarkdown
                              remarkPlugins={[remarkGfm]}
                              components={{
                                table: ({ node, ...props }) => (
                                  <div className="overflow-x-auto my-4">
                                    <table
                                      className="min-w-full border-collapse"
                                      {...props}
                                    />
                                  </div>
                                ),
                                th: ({ node, ...props }) => (
                                  <th
                                    className="border border-border px-3 py-2 bg-muted font-semibold text-left"
                                    {...props}
                                  />
                                ),
                                td: ({ node, ...props }) => (
                                  <td
                                    className="border border-border px-3 py-2"
                                    {...props}
                                  />
                                ),
                                code: ({ node, inline, ...props }: any) =>
                                  inline ? (
                                    <code
                                      className="bg-muted px-1.5 py-0.5 rounded text-sm break-all"
                                      {...props}
                                    />
                                  ) : (
                                    <code
                                      className="block bg-muted p-3 rounded my-2 overflow-x-auto text-xs"
                                      {...props}
                                    />
                                  ),
                              }}
                            >
                              {msg.content}
                            </ReactMarkdown>
                          </div>

                          {/* Execution Log Debug View */}
                          {msg.executionLog && msg.executionLog.length > 0 && (
                            <Collapsible className="mt-3 border-t pt-3 overflow-hidden">
                              <CollapsibleTrigger className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors w-full">
                                <ChevronRight className="h-3 w-3" />
                                <Code2 className="h-3 w-3" />
                                <span>
                                  Debug: {msg.executionLog.length} query execution{msg.executionLog.length !== 1 ? 's' : ''}
                                </span>
                              </CollapsibleTrigger>
                              <CollapsibleContent className="mt-2 space-y-2 max-h-96 overflow-y-auto">
                                {msg.executionLog.map((log, idx) => (
                                  <div
                                    key={idx}
                                    className="text-xs border rounded p-2 bg-background/50 overflow-hidden"
                                  >
                                    <div className="flex items-center gap-2 mb-1">
                                      {log.error ? (
                                        <XCircle className="h-3 w-3 text-destructive flex-shrink-0" />
                                      ) : (
                                        <CheckCircle2 className="h-3 w-3 text-green-500 flex-shrink-0" />
                                      )}
                                      <span className="font-medium">
                                        Attempt {log.iteration}
                                      </span>
                                    </div>
                                    {log.queryParams && (
                                      <div className="mt-1 overflow-hidden">
                                        <div className="text-muted-foreground mb-1">Query Parameters:</div>
                                        <pre className="bg-muted p-2 rounded overflow-x-auto text-xs max-h-32 overflow-y-auto whitespace-pre-wrap break-words">
                                          {JSON.stringify(log.queryParams, null, 2)}
                                        </pre>
                                      </div>
                                    )}
                                    {log.error && (
                                      <div className="mt-1 overflow-hidden">
                                        <div className="text-destructive mb-1">Error:</div>
                                        <pre className="bg-destructive/10 p-2 rounded overflow-x-auto text-xs text-destructive max-h-32 overflow-y-auto whitespace-pre-wrap break-words">
                                          {log.error}
                                        </pre>
                                      </div>
                                    )}
                                    {log.result && (
                                      <div className="mt-1 overflow-hidden">
                                        <div className="text-muted-foreground mb-1">Result:</div>
                                        <pre className="bg-muted p-2 rounded overflow-auto text-xs max-h-32 whitespace-pre-wrap break-words">
                                          {JSON.stringify(log.result, null, 2)}
                                        </pre>
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </CollapsibleContent>
                            </Collapsible>
                          )}
                        </>
                      ) : (
                        <p className="text-sm whitespace-pre-wrap">
                          {msg.content}
                        </p>
                      )}
                    </div>
                  </div>
                ))}

                {loading && (
                  <div className="flex justify-start">
                    <div className="bg-muted rounded-lg px-4 py-3">
                      <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Input Area */}
            <div className="flex gap-2 mt-4 pt-4 border-t flex-shrink-0">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a question about your data..."
                disabled={loading}
                className="flex-1"
              />
              <Button
                onClick={sendMessage}
                disabled={loading || !input.trim()}
                size="icon"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

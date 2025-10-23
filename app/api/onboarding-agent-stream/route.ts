import { NextRequest } from "next/server";

export const runtime = "edge";

interface Message {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  tool_calls?: any[];
  tool_call_id?: string;
}

export async function POST(request: NextRequest) {
  try {
    const { userId, message, conversationHistory, systemPrompt, tools } = await request.json();

    if (!message || !systemPrompt) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const apiKey = process.env.OPENROUTER_API_KEY || process.env.NEXT_PUBLIC_OPENROUTER_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "Missing OPENROUTER_API_KEY" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    // Build conversation messages
    const messages: Message[] = [
      { role: "system", content: systemPrompt },
      ...(conversationHistory || []).map((msg: any) => ({
        role: msg.role,
        content: msg.content,
      })),
      { role: "user", content: message },
    ];

    // Create a streaming response
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        let iteration = 0;
        const MAX_ITERATIONS = 10;
        const toolCalls: any[] = [];

        while (iteration < MAX_ITERATIONS) {
          iteration++;

          // Call OpenRouter with streaming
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
              tools: tools || [],
              temperature: 0.7,
              stream: true, // Enable streaming
            }),
          });

          if (!response.ok) {
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  type: "error",
                  error: "Failed to connect to AI service"
                })}\n\n`
              )
            );
            controller.close();
            return;
          }

          const reader = response.body?.getReader();
          if (!reader) {
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  type: "error",
                  error: "No response body"
                })}\n\n`
              )
            );
            controller.close();
            return;
          }

          const decoder = new TextDecoder();
          let buffer = "";
          let fullContent = "";
          let currentToolCalls: any[] = [];

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";

            for (const line of lines) {
              if (line.startsWith("data: ")) {
                const data = line.slice(6);
                if (data === "[DONE]") continue;

                try {
                  const parsed = JSON.parse(data);
                  const delta = parsed.choices?.[0]?.delta;

                  if (!delta) continue;

                  // Handle content streaming
                  if (delta.content) {
                    fullContent += delta.content;
                    // Send token to frontend
                    controller.enqueue(
                      encoder.encode(
                        `data: ${JSON.stringify({
                          type: "token",
                          content: delta.content
                        })}\n\n`
                      )
                    );
                  }

                  // Handle tool calls
                  if (delta.tool_calls) {
                    for (const toolCall of delta.tool_calls) {
                      const index = toolCall.index;

                      if (!currentToolCalls[index]) {
                        currentToolCalls[index] = {
                          id: toolCall.id,
                          type: "function",
                          function: {
                            name: toolCall.function?.name || "",
                            arguments: toolCall.function?.arguments || "",
                          },
                        };
                      } else {
                        if (toolCall.function?.name) {
                          currentToolCalls[index].function.name += toolCall.function.name;
                        }
                        if (toolCall.function?.arguments) {
                          currentToolCalls[index].function.arguments += toolCall.function.arguments;
                        }
                      }
                    }
                  }
                } catch (e) {
                  console.error("Error parsing SSE:", e);
                }
              }
            }
          }

          // Check if AI wants to call tools
          if (currentToolCalls.length > 0) {
            // Add assistant message with tool calls to history
            messages.push({
              role: "assistant",
              content: fullContent || "",
              tool_calls: currentToolCalls,
            });

            // Process each tool call
            for (const toolCall of currentToolCalls) {
              const functionName = toolCall.function.name;
              const functionArgs = JSON.parse(toolCall.function.arguments);

              // Store tool call for frontend
              toolCalls.push({
                name: functionName,
                args: functionArgs,
              });

              // Send tool call to frontend
              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({
                    type: "tool_call",
                    name: functionName,
                    args: functionArgs
                  })}\n\n`
                )
              );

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

          // No more tool calls, send completion signal
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: "done",
                toolCalls
              })}\n\n`
            )
          );
          controller.close();
          return;
        }

        // Max iterations reached
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({
              type: "done",
              toolCalls: []
            })}\n\n`
          )
        );
        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
      },
    });
  } catch (error) {
    console.error("Streaming error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}

import { OPENROUTER_API_KEY } from "./env";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

type ChatOptions = {
  model?: string;
  temperature?: number;
  maxTokens?: number;
};

export async function requestChatCompletion(
  messages: ChatMessage[],
  options: ChatOptions,
) {
  const response = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://trackings.ai",
      "X-Title": "trackings.ai",
    },
    body: JSON.stringify({
      model: options.model ?? "gpt-4o-mini",
      temperature: options.temperature ?? 0.2,
      max_tokens: options.maxTokens ?? 600,
      messages,
    }),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "<no body>");
    throw new Error(
      `OpenRouter request failed: ${response.status} ${response.statusText} — ${text}`,
    );
  }

  const data = await response.json();
  const content: string = data.choices?.[0]?.message?.content ?? "";
  return content.trim();
}

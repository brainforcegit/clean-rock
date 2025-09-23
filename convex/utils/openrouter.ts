// OpenRouter helpers centralised for consistent usage across Convex functions

// Single model for all OpenRouter calls
export const OPENROUTER_MODEL = "qwen/qwen3-235b-a22b-2507" as const;

export type OR = {
  ok: boolean;
  status?: number;
  content?: string;
  error?: string;
  usageTokens?: number;
  id?: string;
  cost?: number;
};

export async function openRouterJSON(system: string, user: string): Promise<OR> {
  const key =
    process.env.OPENROUTER_API_KEY || process.env.NEXT_PUBLIC_OPENROUTER_KEY;
  if (!key) return { ok: false, error: "Missing OPENROUTER_API_KEY" };
  const model = OPENROUTER_MODEL;
  const body = {
    model,
    messages: [
      { role: "system", content: system },
      { role: "user", content: (user || "").slice(0, 6000) },
    ],
    response_format: { type: "json_object" as const },
    usage: { include: true },
  };
  const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://trackings.ai",
      "X-Title": "Sentiment Orchestrator",
    },
    body: JSON.stringify(body),
  });
  const status = resp.status;
  let txt = "";
  try {
    txt = await resp.text();
  } catch {}
  try {
    const json: any = JSON.parse(txt);
    const content = json?.choices?.[0]?.message?.content;
    const usageTokens =
      json?.usage?.total_tokens ?? json?.usage?.output_tokens ?? undefined;
    const id = json?.id;
    const cost =
      typeof json?.usage?.cost === "number" ? json.usage.cost : undefined;
    return {
      ok: resp.ok,
      status,
      content,
      usageTokens,
      id,
      cost,
      error: resp.ok ? undefined : json?.error?.message || String(status),
    };
  } catch {
    return { ok: resp.ok, status, content: txt, error: resp.ok ? undefined : String(status) };
  }
}

export async function openRouterToolCall(
  system: string,
  user: string,
  toolName: string,
  parametersSchema: any,
): Promise<{ ok: boolean; status?: number; content?: string; error?: string; toolArgs?: any; cost?: number }>{
  const key =
    process.env.OPENROUTER_API_KEY || process.env.NEXT_PUBLIC_OPENROUTER_KEY;
  if (!key) return { ok: false, error: "Missing OPENROUTER_API_KEY" };
  const model = OPENROUTER_MODEL; // unified model
  const tools = [
    { type: "function", function: { name: toolName, description: `Report data for ${toolName}` , parameters: parametersSchema } },
  ];
  const body: any = {
    model,
    messages: [
      { role: "system", content: system },
      { role: "user", content: (user || "").slice(0, 6000) },
    ],
    tools,
    tool_choice: { type: "function", function: { name: toolName } },
  };
  const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://trackings.ai",
      "X-Title": "Sentiment Orchestrator",
    },
    body: JSON.stringify(body),
  });
  const status = resp.status;
  let txt = "";
  try { txt = await resp.text(); } catch {}
  try {
    const json: any = JSON.parse(txt);
    const call = json?.choices?.[0]?.message?.tool_calls?.[0];
    const argsStr = call?.function?.arguments;
    const args = argsStr ? JSON.parse(argsStr) : undefined;
    const cost = typeof json?.usage?.cost === "number" ? json.usage.cost : undefined;
    return { ok: resp.ok, status, content: txt, toolArgs: args, cost, error: resp.ok ? undefined : json?.error?.message || String(status) };
  } catch {
    return { ok: resp.ok, status, content: txt, error: resp.ok ? undefined : String(status) };
  }
}

export async function openRouterJSONSchema(
  system: string,
  user: string,
  schema: any,
  name: string,
  modelOverride?: string,
): Promise<OR> {
  const key =
    process.env.OPENROUTER_API_KEY || process.env.NEXT_PUBLIC_OPENROUTER_KEY;
  if (!key) return { ok: false, error: "Missing OPENROUTER_API_KEY" };
  const model = modelOverride || OPENROUTER_MODEL;
  const body = {
    model,
    messages: [
      { role: "system", content: system },
      { role: "user", content: (user || "").slice(0, 6000) },
    ],
    response_format: { type: "json_schema", json_schema: { name, schema, strict: true } } as any,
    structured_outputs: true,
    usage: { include: true },
  };
  const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://trackings.ai",
      "X-Title": "Sentiment Orchestrator",
    },
    body: JSON.stringify(body),
  });
  const status = resp.status;
  let txt = "";
  try { txt = await resp.text(); } catch {}
  try {
    const json: any = JSON.parse(txt);
    const content = json?.choices?.[0]?.message?.content;
    const usageTokens = json?.usage?.total_tokens ?? json?.usage?.output_tokens ?? undefined;
    const id = json?.id;
    const cost = typeof json?.usage?.cost === "number" ? json.usage.cost : undefined;
    return { ok: resp.ok, status, content, usageTokens, id, cost, error: resp.ok ? undefined : json?.error?.message || String(status) };
  } catch {
    return { ok: resp.ok, status, content: txt, error: resp.ok ? undefined : String(status) };
  }
}

export async function openRouterClassifyReviews(
  texts: string[],
): Promise<{ results: { label: "positive" | "neutral" | "negative"; confidence?: number }[] | null; cost?: number }> {
  if (!texts || texts.length === 0) return { results: [], cost: 0 };
  const system =
    'You are a strict sentiment classifier.\nFor each review in the provided array, assign label one of {positive, neutral, negative} and an optional confidence 0..1.\nReturn ONLY minified JSON: [{"label":"positive|neutral|negative","confidence":0..1}] with the same length/order as input.';
  const user = JSON.stringify({ reviews: texts.slice(0, 10) });
  const res = await openRouterJSON(system, user);
  const arr = extractFirstJsonArray(res.content || "") || safeParseJSON(res.content);
  if (Array.isArray(arr)) return { results: arr as any, cost: res.cost };
  return { results: null, cost: res.cost };
}

export function estimateORCostUSD(tokens?: number): number | undefined {
  if (typeof tokens !== "number") return undefined;
  const rate = parseFloat(process.env.OPENROUTER_USD_PER_1K_TOKENS || "0");
  if (!rate || isNaN(rate)) return undefined;
  return (tokens / 1000) * rate;
}

// Lightweight JSON helpers used internally
export function safeParseJSON(txt: any): any {
  try { return JSON.parse(typeof txt === "string" ? txt : ""); } catch { return null; }
}

export function extractFirstJsonArray(text?: string): any[] | null {
  if (!text || typeof text !== "string") return null;
  const cleaned = text.trim().replace(/^```(json)?/i, "").replace(/```$/i, "").trim();
  try {
    const direct = JSON.parse(cleaned);
    if (Array.isArray(direct)) return direct;
    if (typeof direct === "object" && Array.isArray((direct as any).items)) return (direct as any).items;
  } catch {}
  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");
  if (start >= 0 && end > start) {
    const slice = cleaned.slice(start, end + 1);
    try { const arr = JSON.parse(slice); if (Array.isArray(arr)) return arr; } catch {}
  }
  return null;
}
